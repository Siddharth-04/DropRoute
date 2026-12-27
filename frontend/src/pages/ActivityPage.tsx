import { useEffect, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Link2,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import api from '../services/api'
import './ActivityPage.css'

type EventType =
  | 'DOWNLOAD_SUCCESS'
  | 'DOWNLOAD_FAILED'
  | 'DOWNLOAD_STARTED'
  | 'ROUTE_CREATED'
  | 'ROUTE_REVOKED'
  | 'ROUTE_EXPIRED'

type ActivityFilter = 'ALL' | EventType

interface ActivityRecord {
  id: string
  eventType: EventType
  fileName: string
  timestamp: string
}

interface ActivityPageResponse {
  content: ActivityRecord[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

const PAGE_SIZE = 10

const filters: { label: string; value: ActivityFilter }[] = [
  { label: 'All activity', value: 'ALL' },
  { label: 'Download successful', value: 'DOWNLOAD_SUCCESS' },
  { label: 'Download failed', value: 'DOWNLOAD_FAILED' },
  { label: 'Download started', value: 'DOWNLOAD_STARTED' },
  { label: 'Route created', value: 'ROUTE_CREATED' },
  { label: 'Route revoked', value: 'ROUTE_REVOKED' },
  { label: 'Route expired', value: 'ROUTE_EXPIRED' },
]

function formatDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown date'

  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function getEventPresentation(eventType: EventType) {
  switch (eventType) {
    case 'DOWNLOAD_SUCCESS':
      return {
        title: 'Download completed',
        description: 'The recipient successfully downloaded this file.',
        label: 'Successful',
        className: 'success',
        icon: CheckCircle2,
      }
    case 'DOWNLOAD_FAILED':
      return {
        title: 'Download failed',
        description: 'A download attempt did not complete.',
        label: 'Failed',
        className: 'failed',
        icon: XCircle,
      }
    case 'DOWNLOAD_STARTED':
      return {
        title: 'Download started',
        description: 'A recipient started downloading this file.',
        label: 'Started',
        className: 'started',
        icon: Download,
      }
    case 'ROUTE_CREATED':
      return {
        title: 'Delivery route created',
        description: 'A new secure delivery link was created.',
        label: 'Created',
        className: 'created',
        icon: Link2,
      }
    case 'ROUTE_REVOKED':
      return {
        title: 'Delivery route revoked',
        description: 'The secure delivery link was revoked.',
        label: 'Revoked',
        className: 'revoked',
        icon: ShieldAlert,
      }
    case 'ROUTE_EXPIRED':
      return {
        title: 'Delivery route expired',
        description: 'The secure delivery link reached its expiry date.',
        label: 'Expired',
        className: 'expired',
        icon: Clock3,
      }
    default:
      return {
        title: 'Activity recorded',
        description: 'A delivery event was recorded.',
        label: 'Activity',
        className: 'started',
        icon: AlertCircle,
      }
  }
}

function ActivityPage() {
  const [activity, setActivity] = useState<ActivityRecord[]>([])
  const [filter, setFilter] = useState<ActivityFilter>('ALL')
  const [page, setPage] = useState(0)
  const [pageData, setPageData] = useState<ActivityPageResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    const fetchActivity = async () => {
      setIsLoading(true)
      setError('')

      try {
        const params: { page: number; size: number; eventType?: EventType } = {
          page,
          size: PAGE_SIZE,
        }

        if (filter !== 'ALL') {
          params.eventType = filter
        }

        const response = await api.get<ActivityPageResponse>(
          '/api/v1/dashboard/activity',
          { params, signal: controller.signal }
        )

        setActivity(response.data.content)
        setPageData(response.data)
      } catch {
        if (!controller.signal.aborted) {
          setError('Unable to load activity history. Please try again.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void fetchActivity()

    return () => controller.abort()
  }, [page, filter, refreshKey])

  const handleFilterChange = (value: ActivityFilter) => {
    setFilter(value)
    setPage(0)
  }

  const totalElements = pageData?.totalElements ?? 0
  const totalPages = pageData?.totalPages ?? 0
  const startItem = totalElements === 0 ? 0 : page * PAGE_SIZE + 1
  const endItem = Math.min((page + 1) * PAGE_SIZE, totalElements)

  return (
    <section className="activity-page">
      <div className="activity-page-heading">
        <div>
          <h2>Activity history</h2>
          <p>Track downloads and changes to your secure delivery routes.</p>
        </div>

        <button
          className="activity-refresh-button"
          type="button"
          onClick={() => setRefreshKey((current) => current + 1)}
          disabled={isLoading}
        >
          <RefreshCw size={16} className={isLoading ? 'activity-spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="activity-summary-cards">
        <div className="activity-summary-card">
          <span>Total events</span>
          <strong>{isLoading && !pageData ? '—' : totalElements.toLocaleString()}</strong>
        </div>
        <div className="activity-summary-card">
          <span>Current page</span>
          <strong>{totalPages === 0 ? '0' : `${page + 1} / ${totalPages}`}</strong>
        </div>
        <div className="activity-summary-card">
          <span>Events per page</span>
          <strong>{PAGE_SIZE}</strong>
        </div>
      </div>

      <div className="activity-toolbar">
        <label htmlFor="activity-event-filter">Filter activity</label>
        <select
          id="activity-event-filter"
          value={filter}
          onChange={(event) => handleFilterChange(event.target.value as ActivityFilter)}
        >
          {filters.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="activity-error" role="alert">
          <AlertCircle size={17} />
          {error}
          <button type="button" onClick={() => setRefreshKey((current) => current + 1)}>
            Try again
          </button>
        </div>
      )}

      <div className="dashboard-panel activity-history-panel">
        <div className="panel-heading">
          <div>
            <h3>All events</h3>
            <p>Your account's delivery activity, newest first</p>
          </div>
          <span className="activity-total-label">
            {isLoading && !pageData ? 'Loading...' : `${totalElements.toLocaleString()} events`}
          </span>
        </div>

        <div className="activity-history-list" aria-live="polite">
          {isLoading && (
            <div className="activity-empty-state">Loading activity history...</div>
          )}

          {!isLoading && !error && activity.map((item) => {
            const presentation = getEventPresentation(item.eventType)
            const EventIcon = presentation.icon

            return (
              <article className="activity-history-item" key={item.id}>
                <div className={`activity-history-icon ${presentation.className}`}>
                  <EventIcon size={18} />
                </div>

                <div className="activity-history-main">
                  <div className="activity-history-title-row">
                    <strong>{presentation.title}</strong>
                    <span className={`activity-event-badge ${presentation.className}`}>
                      {presentation.label}
                    </span>
                  </div>
                  <span className="activity-history-file">{item.fileName}</span>
                  <p>{presentation.description}</p>
                </div>

                <time className="activity-history-time" dateTime={item.timestamp}>
                  {formatDateTime(item.timestamp)}
                </time>
              </article>
            )
          })}

          {!isLoading && !error && activity.length === 0 && (
            <div className="activity-empty-state">
              No activity found for this filter.
            </div>
          )}
        </div>

        <div className="activity-pagination">
          <span>
            Showing {startItem}–{endItem} of {totalElements.toLocaleString()} events
          </span>

          <div className="activity-pagination-actions">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              disabled={isLoading || pageData?.first !== false}
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={isLoading || pageData?.last !== false}
              aria-label="Next page"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default ActivityPage
