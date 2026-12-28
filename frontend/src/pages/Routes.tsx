import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Copy, Link2, RefreshCw, Search, ShieldCheck, XCircle } from 'lucide-react'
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

type RouteFilter = 'ALL' | 'ACTIVE' | 'EXPIRED' | 'REVOKED'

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
      const publicLink = `${window.location.origin}/d/${route.secureToken}`

      await navigator.clipboard.writeText(publicLink)

      setCopiedRouteId(route.id)
      setNotice('Secure link copied to clipboard.')

      window.setTimeout(() => {
        setCopiedRouteId((current) => current === route.id ? null : current)
      }, 2000)
    } catch {
      setNotice('Could not copy the link. Please copy it from the browser address field.')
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
    </section>
  )
}

export default Routes
