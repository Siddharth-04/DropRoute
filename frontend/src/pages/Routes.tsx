import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Check,
  Copy,
  Link2,
  Pencil,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react'
import api from '../services/api'
import './Routes.css'

interface RouteRecord {
  id: string
  fileId: string
  secureToken: string
  secureLink: string
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED' | string
  createdAt: string
  expiresAt: string | null
  revokedAt: string | null
  downloadCount: number
}

interface FileRecord {
  id: string
  originalName: string
}

type PolicyType = 'EXPIRY_DATE' | 'PASSWORD' | 'EMAIL_RESTRICTION' | 'DOWNLOAD_LIMIT'

interface PolicyRecord {
  id: string
  routeId: string
  policyType: PolicyType
  policyValue: string | null
  createdAt: string
}

interface PolicyForm {
  expiresAt: string
  password: string
  email: string
  downloadLimit: string
}

type RouteFilter = 'ALL' | 'ACTIVE' | 'EXPIRED' | 'REVOKED'

const emptyPolicyForm: PolicyForm = {
  expiresAt: '',
  password: '',
  email: '',
  downloadLimit: '',
}

function formatDate(value: string | null): string {
  if (!value) return 'No expiry'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function toDateTimeLocal(value: string | null): string {
  if (!value) return ''

  // Backend LocalDateTime values are timezone-free. Keep their wall-clock value.
  return value.slice(0, 16)
}

function Routes() {
  const [routes, setRoutes] = useState<RouteRecord[]>([])
  const [filesById, setFilesById] = useState<Record<string, string>>({})
  const [searchQuery, setSearchQuery] = useState('')
  const [filter, setFilter] = useState<RouteFilter>('ALL')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyRouteId, setBusyRouteId] = useState<string | null>(null)
  const [copiedRouteId, setCopiedRouteId] = useState<string | null>(null)

  const [editingRoute, setEditingRoute] = useState<RouteRecord | null>(null)
  const [policyForm, setPolicyForm] = useState<PolicyForm>(emptyPolicyForm)
  const [isLoadingPolicies, setIsLoadingPolicies] = useState(false)
  const [isSavingPolicies, setIsSavingPolicies] = useState(false)
  const [policyError, setPolicyError] = useState('')

  const fetchRoutes = useCallback(async () => {
    setIsLoading(true)
    setError('')

    try {
      const [routesResponse, filesResponse] = await Promise.all([
        api.get<RouteRecord[]>('/api/v1/routes'),
        api.get<FileRecord[]>('/api/v1/files'),
      ])

      const names: Record<string, string> = {}
      filesResponse.data.forEach((file) => {
        names[file.id] = file.originalName
      })

      setRoutes(routesResponse.data)
      setFilesById(names)
    } catch {
      setError('Unable to load your routes. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchRoutes()
  }, [fetchRoutes])

  const filteredRoutes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return routes.filter((route) => {
      const matchesFilter = filter === 'ALL' || route.status === filter
      const fileName = filesById[route.fileId] ?? 'Unknown file'
      const matchesSearch =
        !query ||
        fileName.toLowerCase().includes(query) ||
        route.secureToken.toLowerCase().includes(query)

      return matchesFilter && matchesSearch
    })
  }, [routes, filesById, filter, searchQuery])

  const counts = {
    ALL: routes.length,
    ACTIVE: routes.filter((route) => route.status === 'ACTIVE').length,
    EXPIRED: routes.filter((route) => route.status === 'EXPIRED').length,
    REVOKED: routes.filter((route) => route.status === 'REVOKED').length,
  }

  const copyLink = async (route: RouteRecord) => {
    try {
      const secureUrl = `${window.location.origin}/d/${route.secureToken}`

      await navigator.clipboard.writeText(secureUrl)

      setCopiedRouteId(route.id)
      setNotice('Secure link copied to clipboard.')

      window.setTimeout(() => {
        setCopiedRouteId((current) =>
          current === route.id ? null : current
        )
      }, 2000)
    } catch {
      setNotice('Could not copy the link. Please try again.')
    }
  }

  const openEditSettings = async (route: RouteRecord) => {
    setEditingRoute(route)
    setPolicyForm({
      ...emptyPolicyForm,
      expiresAt: toDateTimeLocal(route.expiresAt),
    })
    setPolicyError('')
    setNotice('')
    setIsLoadingPolicies(true)

    try {
      const response = await api.get<PolicyRecord[]>(
        `/api/v1/routes/${route.id}/policies`
      )

      const values = response.data.reduce<Partial<PolicyForm>>((result, policy) => {
        switch (policy.policyType) {
          case 'EXPIRY_DATE':
            result.expiresAt = toDateTimeLocal(policy.policyValue)
            break
          case 'EMAIL_RESTRICTION':
            result.email = policy.policyValue ?? ''
            break
          case 'DOWNLOAD_LIMIT':
            result.downloadLimit = policy.policyValue ?? ''
            break
          // Password hashes are intentionally never returned by the backend.
          // Leave this blank so a new password can be entered if desired.
          case 'PASSWORD':
            result.password = ''
            break
        }
        return result
      }, {})

      setPolicyForm((current) => ({ ...current, ...values }))
    } catch {
      setPolicyError('Unable to load the current route settings. Please try again.')
    } finally {
      setIsLoadingPolicies(false)
    }
  }

  const savePolicySettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!editingRoute) return

    const { expiresAt, password, email, downloadLimit } = policyForm

    if (expiresAt && new Date(expiresAt).getTime() <= Date.now()) {
      setPolicyError('The expiry date and time must be in the future.')
      return
    }

    if (password && password.length < 8) {
      setPolicyError('Password must be at least 8 characters long.')
      return
    }

    if (email && !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email.trim())) {
      setPolicyError('Please enter a valid email address.')
      return
    }

    if (downloadLimit && (!/^\d+$/.test(downloadLimit) || Number(downloadLimit) < 1)) {
      setPolicyError('Download limit must be a positive whole number.')
      return
    }

    setIsSavingPolicies(true)
    setPolicyError('')

    try {
      const policiesResponse = await api.get<PolicyRecord[]>(
        `/api/v1/routes/${editingRoute.id}/policies`
      )
      const existingPolicies = new Map(
        policiesResponse.data.map((policy) => [policy.policyType, policy])
      )

      const updates: Array<{ type: PolicyType; value: string }> = []

      if (expiresAt) updates.push({ type: 'EXPIRY_DATE', value: `${expiresAt}:00` })
      if (password) updates.push({ type: 'PASSWORD', value: password })
      if (email.trim()) updates.push({ type: 'EMAIL_RESTRICTION', value: email.trim() })
      if (downloadLimit) updates.push({ type: 'DOWNLOAD_LIMIT', value: downloadLimit })

      for (const update of updates) {
        const existing = existingPolicies.get(update.type)
        const body = {
          policyType: update.type,
          policyValue: update.value,
        }

        if (existing) {
          await api.put(
            `/api/v1/routes/${editingRoute.id}/policies/${existing.id}`,
            body
          )
        } else {
          await api.post(
            `/api/v1/routes/${editingRoute.id}/policies`,
            body
          )
        }
      }

      setNotice('Route settings updated successfully.')
      setEditingRoute(null)
      setPolicyForm(emptyPolicyForm)
      await fetchRoutes()
    } catch (requestError: unknown) {
      const message =
        typeof requestError === 'object' &&
        requestError !== null &&
        'response' in requestError
          ? (requestError as { response?: { data?: { message?: string; error?: string } } })
              .response?.data?.message ??
            (requestError as { response?: { data?: { error?: string } } })
              .response?.data?.error
          : undefined

      setPolicyError(message || 'Unable to update route settings. Please try again.')
    } finally {
      setIsSavingPolicies(false)
    }
  }

  const revokeRoute = async (route: RouteRecord) => {
    const fileName = filesById[route.fileId] ?? 'this file'
    const confirmed = window.confirm(
      `Revoke the delivery link for "${fileName}"? Anyone using this link will no longer be able to download the file.`
    )

    if (!confirmed) return

    setBusyRouteId(route.id)
    setNotice('')
    setError('')

    try {
      await api.delete(`/api/v1/routes/${route.id}`)
      setRoutes((current) =>
        current.map((item) =>
          item.id === route.id
            ? { ...item, status: 'REVOKED', revokedAt: new Date().toISOString() }
            : item
        )
      )
      setNotice('Route revoked successfully.')
    } catch {
      setError('Unable to revoke this route. Please try again.')
    } finally {
      setBusyRouteId(null)
    }
  }

  return (
    <section className="routes-page">
      <div className="routes-page-heading">
        <div>
          <h2>Your routes</h2>
          <p>Manage the secure delivery links you have created.</p>
        </div>
        <button className="routes-refresh-button" onClick={() => void fetchRoutes()} type="button" disabled={isLoading}>
          <RefreshCw size={16} className={isLoading ? 'routes-spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="routes-stats">
        <div className="routes-stat-card"><span>Total routes</span><strong>{isLoading ? '—' : counts.ALL}</strong></div>
        <div className="routes-stat-card"><span>Active</span><strong>{isLoading ? '—' : counts.ACTIVE}</strong></div>
        <div className="routes-stat-card"><span>Expired</span><strong>{isLoading ? '—' : counts.EXPIRED}</strong></div>
        <div className="routes-stat-card"><span>Revoked</span><strong>{isLoading ? '—' : counts.REVOKED}</strong></div>
      </div>

      <div className="routes-toolbar">
        <div className="routes-search">
          <Search size={17} />
          <input
            type="search"
            placeholder="Search by file name or link token..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>
        <div className="routes-filters" aria-label="Filter routes">
          {(['ALL', 'ACTIVE', 'EXPIRED', 'REVOKED'] as RouteFilter[]).map((value) => (
            <button
              key={value}
              type="button"
              className={filter === value ? 'selected' : ''}
              onClick={() => setFilter(value)}
            >
              {value === 'ALL' ? 'All' : value.charAt(0) + value.slice(1).toLowerCase()}
              <span>{counts[value]}</span>
            </button>
          ))}
        </div>
      </div>

      {notice && <div className="routes-notice" role="status">{notice}</div>}
      {error && <div className="routes-error" role="alert">{error}</div>}

      <div className="dashboard-panel routes-table-panel">
        <div className="panel-heading">
          <div>
            <h3>Delivery links</h3>
            <p>Your secure routes and access details</p>
          </div>
          <div className="routes-total-label">{isLoading ? 'Loading...' : `${filteredRoutes.length} shown`}</div>
        </div>

        <div className="files-table-wrapper">
          <table className="files-table routes-table">
            <thead>
              <tr>
                <th>FILE</th>
                <th>STATUS</th>
                <th>CREATED</th>
                <th>EXPIRES</th>
                <th>AUTHORIZED DOWNLOADS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && <tr><td colSpan={6} className="empty-files">Loading your routes...</td></tr>}

              {!isLoading && filteredRoutes.map((route) => {
                const statusClass = route.status.toLowerCase()
                const isActive = route.status === 'ACTIVE'

                return (
                  <tr key={route.id}>
                    <td>
                      <div className="route-file-cell">
                        <span className="route-file-icon"><Link2 size={17} /></span>
                        <div>
                          <strong>{filesById[route.fileId] ?? 'Unknown file'}</strong>
                          <small title={route.secureLink}>{route.secureToken.slice(0, 12)}...</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`route-status-badge ${statusClass}`}>
                        {isActive && <Check size={12} />}
                        {route.status}
                      </span>
                    </td>
                    <td>{formatDate(route.createdAt)}</td>
                    <td>{formatDate(route.expiresAt)}</td>
                    <td>{route.downloadCount}</td>
                    <td>
                      <div className="route-actions">
                        <button
                          type="button"
                          className="route-action-button"
                          onClick={() => void copyLink(route)}
                          title="Copy secure link"
                          aria-label="Copy secure link"
                          disabled={!isActive}
                        >
                          {copiedRouteId === route.id ? <Check size={16} /> : <Copy size={16} />}
                        </button>
                        <button
                          type="button"
                          className="route-action-button"
                          onClick={() => void openEditSettings(route)}
                          title="Edit route settings"
                          aria-label="Edit route settings"
                          disabled={!isActive || busyRouteId === route.id}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="route-action-button revoke"
                          onClick={() => void revokeRoute(route)}
                          title="Revoke route"
                          aria-label="Revoke route"
                          disabled={!isActive || busyRouteId === route.id}
                        >
                          {busyRouteId === route.id ? <RefreshCw size={16} className="routes-spin" /> : <XCircle size={16} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}

              {!isLoading && filteredRoutes.length === 0 && (
                <tr><td colSpan={6} className="empty-files">No routes found for this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="routes-footnote">
        <ShieldCheck size={15} />
        <span>Authorized downloads are counted when access is approved, before file streaming completes.</span>
      </div>

      {editingRoute && (
        <div className="routes-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !isSavingPolicies) setEditingRoute(null)
        }}>
          <section
            className="routes-edit-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="routes-edit-title"
          >
            <div className="routes-edit-header">
              <div>
                <h3 id="routes-edit-title">Update route settings</h3>
                <p>{filesById[editingRoute.fileId] ?? 'Selected file'}</p>
              </div>
              <button
                type="button"
                className="routes-modal-close"
                onClick={() => setEditingRoute(null)}
                disabled={isSavingPolicies}
                aria-label="Close edit settings"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={savePolicySettings} className="routes-edit-form">
              {isLoadingPolicies ? (
                <div className="routes-policy-loading">
                  <RefreshCw size={18} className="routes-spin" />
                  Loading current settings...
                </div>
              ) : (
                <>
                  <p className="routes-edit-help">
                    Leave a field unchanged to keep its current setting. Enter a new password only when you want to replace the existing one.
                  </p>

                  <label className="routes-edit-field">
                    <span>Expiry date and time <small>Optional</small></span>
                    <input
                      type="datetime-local"
                      value={policyForm.expiresAt}
                      onChange={(event) => setPolicyForm((current) => ({ ...current, expiresAt: event.target.value }))}
                      disabled={isSavingPolicies}
                    />
                  </label>

                  <label className="routes-edit-field">
                    <span>New password <small>Leave blank to keep current password</small></span>
                    <input
                      type="password"
                      value={policyForm.password}
                      onChange={(event) => setPolicyForm((current) => ({ ...current, password: event.target.value }))}
                      placeholder="Minimum 8 characters"
                      autoComplete="new-password"
                      disabled={isSavingPolicies}
                    />
                  </label>

                  <label className="routes-edit-field">
                    <span>Email restriction <small>Optional</small></span>
                    <input
                      type="email"
                      value={policyForm.email}
                      onChange={(event) => setPolicyForm((current) => ({ ...current, email: event.target.value }))}
                      placeholder="name@example.com"
                      disabled={isSavingPolicies}
                    />
                  </label>

                  <label className="routes-edit-field">
                    <span>Download limit <small>Optional</small></span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={policyForm.downloadLimit}
                      onChange={(event) => setPolicyForm((current) => ({ ...current, downloadLimit: event.target.value }))}
                      placeholder="e.g. 5"
                      disabled={isSavingPolicies}
                    />
                  </label>

                  {policyError && <p className="routes-edit-error" role="alert">{policyError}</p>}

                  <div className="routes-edit-footer">
                    <button
                      type="button"
                      className="routes-edit-cancel"
                      onClick={() => setEditingRoute(null)}
                      disabled={isSavingPolicies}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="routes-edit-save"
                      disabled={isSavingPolicies}
                    >
                      {isSavingPolicies ? <RefreshCw size={16} className="routes-spin" /> : <Save size={16} />}
                      Save changes
                    </button>
                  </div>
                </>
              )}
              {isLoadingPolicies && policyError && <p className="routes-edit-error" role="alert">{policyError}</p>}
            </form>
          </section>
        </div>
      )}
    </section>
  )
}

export default Routes
