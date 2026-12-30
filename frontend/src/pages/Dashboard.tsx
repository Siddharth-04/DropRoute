import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import MyFiles from './MyFiles'
import Routes from './Routes'
import ActivityPage from './ActivityPage'
import SettingsPage from './SettingsPage'
import DashboardActionModal from './DashboardActionModal'
import {
  Activity,
  ArrowDownToLine,
  ArrowUpRight,
  Bell,
  ChevronDown,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Link2,
  LockKeyhole,
  LogOut,
  Menu,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Upload,
  UserRound,
  X,
} from 'lucide-react'

import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import './Dashboard.css'
import './DashboardMenus.css'

interface DashboardFile {
  id: string
  originalName: string
  size: number
  contentType: string
  checksum: string
  createdAt: string
}

interface DashboardRoute {
  id: string
  fileId: string
  secureToken: string
  secureLink: string
  status: string
  createdAt: string
  expiresAt: string | null
  revokedAt: string | null
  downloadCount: number
}

interface DashboardActivity {
  id: string
  eventType: string
  fileName: string
  timestamp: string
}

interface DashboardActivityPage {
  content: DashboardActivity[]
  totalElements: number
}

interface DashboardSummary {
  totalFiles: number
  totalRoutes: number
  activeRoutes: number
  totalDownloads: number
  recentFiles: DashboardFile[]
  activeRoutesList: DashboardRoute[]
  recentActivity: DashboardActivity[]
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes'

  const units = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const unitIndex = Math.floor(Math.log(bytes) / Math.log(1024))
  const value = bytes / Math.pow(1024, unitIndex)

  return `${value.toFixed(1)} ${units[unitIndex]}`
}

function formatDate(date: string): string {
  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return '—'
  }

  return parsedDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatRelativeTime(date: string): string {
  const timestamp = new Date(date).getTime()

  if (Number.isNaN(timestamp)) {
    return 'Unknown time'
  }

  const diffSeconds = Math.floor((timestamp - Date.now()) / 1000)
  const absoluteDiff = Math.abs(diffSeconds)

  const formatter = new Intl.RelativeTimeFormat('en', {
    numeric: 'auto',
  })

  if (absoluteDiff < 60) {
    return formatter.format(diffSeconds, 'second')
  }

  if (absoluteDiff < 3600) {
    return formatter.format(Math.round(diffSeconds / 60), 'minute')
  }

  if (absoluteDiff < 86400) {
    return formatter.format(Math.round(diffSeconds / 3600), 'hour')
  }

  if (absoluteDiff < 604800) {
    return formatter.format(Math.round(diffSeconds / 86400), 'day')
  }

  return formatDate(date)
}

function getFileType(file: DashboardFile) {
  const extension = file.originalName.split('.').pop()?.toLowerCase() ?? ''

  let icon = 'doc'

  if (extension === 'pdf') {
    icon = 'pdf'
  } else if (extension === 'zip' || extension === 'rar' || extension === '7z') {
    icon = 'zip'
  }

  return {
    icon,
    label: extension ? extension.toUpperCase().slice(0, 5) : 'FILE',
  }
}

function getActivityDetails(eventType: string) {
  switch (eventType) {
    case 'DOWNLOAD_SUCCESS':
      return {
        title: 'File downloaded successfully',
        icon: 'download',
      }

    case 'DOWNLOAD_FAILED':
      return {
        title: 'Download failed',
        icon: 'download',
      }

    case 'DOWNLOAD_STARTED':
      return {
        title: 'Download started',
        icon: 'download',
      }

    case 'ROUTE_CREATED':
      return {
        title: 'New route created',
        icon: 'link',
      }

    case 'ROUTE_REVOKED':
      return {
        title: 'Route revoked',
        icon: 'link',
      }

    case 'ROUTE_EXPIRED':
      return {
        title: 'Route expired',
        icon: 'link',
      }

    default:
      return {
        title: 'Activity recorded',
        icon: 'link',
      }
  }
}

function Dashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [activeNav, setActiveNav] = useState('Overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [actionMode, setActionMode] = useState<'upload' | 'create-route' | null>(null)
  const [summaryRefreshKey, setSummaryRefreshKey] = useState(0)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [profileMenuSource, setProfileMenuSource] = useState<'header' | 'sidebar'>('header')
  const [notificationItems, setNotificationItems] = useState<DashboardActivity[]>([])
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const [notificationsError, setNotificationsError] = useState('')
  const [notificationTotal, setNotificationTotal] = useState(0)

  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const fetchDashboardSummary = async () => {
      setIsLoading(true)
      try {
        const response = await api.get<DashboardSummary>(
          '/api/v1/dashboard/summary'
        )

        if (isMounted) {
          setSummary(response.data)
          setError('')
        }
      } catch {
        if (isMounted) {
          setError(
            'Unable to load your dashboard. Please refresh the page and try again.'
          )
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void fetchDashboardSummary()

    return () => {
      isMounted = false
    }
  }, [summaryRefreshKey])


  const handleNotificationsToggle = async () => {
    const shouldOpen = !notificationsOpen
    setNotificationsOpen(shouldOpen)
    setProfileMenuOpen(false)

    if (!shouldOpen) return

    setNotificationsLoading(true)
    setNotificationsError('')

    try {
      const response = await api.get<DashboardActivityPage>(
        '/api/v1/dashboard/activity',
        { params: { page: 0, size: 5 } }
      )
      setNotificationItems(response.data.content ?? [])
      setNotificationTotal(response.data.totalElements ?? 0)
    } catch {
      setNotificationsError('Unable to load recent activity.')
    } finally {
      setNotificationsLoading(false)
    }
  }

  const handleProfileToggle = (source: 'header' | 'sidebar') => {
    const isSameMenu = profileMenuOpen && profileMenuSource === source
    setNotificationsOpen(false)
    setProfileMenuSource(source)
    setProfileMenuOpen(!isSameMenu)
  }

  const handleOpenSettings = () => {
    setActiveNav('Settings')
    setProfileMenuOpen(false)
    setNotificationsOpen(false)
    setSidebarOpen(false)
  }

  const handleSignOut = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const navigation = [
    { name: 'Overview', icon: LayoutDashboard },
    { name: 'My Files', icon: FolderOpen },
    { name: 'Routes', icon: Link2 },
    { name: 'Activity', icon: Activity },
  ]

  const recentFiles = summary?.recentFiles ?? []
  const recentActivity = summary?.recentActivity ?? []
  const activeRoutesList = summary?.activeRoutesList ?? []

  const filteredFiles = recentFiles.filter((file) =>
    file.originalName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const firstName = user?.fullName?.trim().split(/\s+/)[0] || 'there'
  const userInitials = user?.fullName
    ?.trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'U'

  const hour = new Date().getHours()

  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="dashboard-layout">
      {actionMode && (
        <DashboardActionModal
          mode={actionMode}
          onClose={() => setActionMode(null)}
          onSuccess={() => setSummaryRefreshKey((current) => current + 1)}
        />
      )}
      {(notificationsOpen || profileMenuOpen) && (
        <button
          className="dashboard-menu-backdrop"
          type="button"
          aria-label="Close open menu"
          onClick={() => {
            setNotificationsOpen(false)
            setProfileMenuOpen(false)
          }}
        />
      )}
      {sidebarOpen && (
        <button
          className="sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`dashboard-sidebar ${
          sidebarOpen ? 'sidebar-open' : ''
        }`}
      >
        <div className="dashboard-logo-row">
          <Link to="/" className="dashboard-brand">
            <span className="brand-icon">
              <Link2 size={20} />
            </span>
            <span>
              Drop<span>Route</span>
            </span>
          </Link>

          <button
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-workspace">
          <div className="workspace-avatar">{userInitials}</div>
          <div className="workspace-info">
            <strong>Personal workspace</strong>
            <small>Free plan</small>
          </div>
          <ChevronDown size={15} />
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>

        <nav className="dashboard-nav">
          {navigation.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`dashboard-nav-item ${
                activeNav === name ? 'active' : ''
              }`}
              onClick={() => {
                setActiveNav(name)
                setSidebarOpen(false)
                setNotificationsOpen(false)
                setProfileMenuOpen(false)
              }}
            >
              <Icon size={18} />
              <span>{name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-section-label settings-label">
          PREFERENCES
        </div>

        <nav className="dashboard-nav">
          <button
            className={`dashboard-nav-item ${
              activeNav === 'Settings' ? 'active' : ''
            }`}
            onClick={() => {
              setActiveNav('Settings')
              setSidebarOpen(false)
              setNotificationsOpen(false)
              setProfileMenuOpen(false)
            }}
          >
            <Settings size={18} />
            <span>Settings</span>
          </button>
        </nav>

        <div className="sidebar-storage">
          <div className="storage-heading">
            <ShieldCheck size={17} />
            <span>Secure delivery</span>
          </div>
          <p>
            Share files with controlled access, expiration dates and download
            limits.
          </p>
        </div>

        <div className="sidebar-profile dashboard-menu-anchor">
          <div className="profile-avatar">{userInitials}</div>
          <div className="profile-info">
            <strong>{user?.fullName || 'Your account'}</strong>
            <small>{user?.email || ''}</small>
          </div>
          <button
            className="profile-menu"
            aria-label="Profile menu"
            aria-expanded={profileMenuOpen && profileMenuSource === 'sidebar'}
            type="button"
            onClick={() => handleProfileToggle('sidebar')}
          >
            <MoreHorizontal size={20} />
          </button>
          {profileMenuOpen && profileMenuSource === 'sidebar' && (
            <div className="dashboard-popover profile-popover sidebar-profile-popover" role="menu">
              <div className="dashboard-popover-user">
                <strong>{user?.fullName || 'Your account'}</strong>
                <span>{user?.email || ''}</span>
              </div>
              <button className="dashboard-popover-action" type="button" role="menuitem" onClick={handleOpenSettings}>
                <UserRound size={16} /> Account settings
              </button>
              <button className="dashboard-popover-action dashboard-popover-danger" type="button" role="menuitem" onClick={handleSignOut}>
                <LogOut size={16} /> Sign out
              </button>
            </div>
          )}
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>

            <div>
              <span className="topbar-breadcrumb">
                WORKSPACE / {activeNav.toUpperCase()}
              </span>
              <h1>{activeNav === 'Overview' ? 'Dashboard' : activeNav}</h1>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="dashboard-search">
              <Search size={17} />
              <input
                type="search"
                placeholder="Search files..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
              <kbd>⌘ K</kbd>
            </div>

            <div className="dashboard-menu-anchor notification-anchor">
              <button
                className="notification-button"
                aria-label="Recent activity notifications"
                aria-expanded={notificationsOpen}
                aria-haspopup="dialog"
                type="button"
                onClick={handleNotificationsToggle}
              >
                <Bell size={19} />
              </button>

              {notificationsOpen && (
                <div className="dashboard-popover notifications-popover" role="dialog" aria-label="Recent activity">
                  <div className="dashboard-popover-heading">
                    <div>
                      <strong>Recent activity</strong>
                      <small>Latest updates from your routes</small>
                    </div>
                    <button
                      className="dashboard-popover-close"
                      type="button"
                      aria-label="Close notifications"
                      onClick={() => setNotificationsOpen(false)}
                    >
                      <X size={17} />
                    </button>
                  </div>

                  {notificationsLoading && (
                    <p className="dashboard-popover-message">Loading recent activity...</p>
                  )}
                  {notificationsError && (
                    <p className="dashboard-popover-message dashboard-popover-error">{notificationsError}</p>
                  )}
                  {!notificationsLoading && !notificationsError && notificationItems.length === 0 && (
                    <p className="dashboard-popover-message">No recent activity yet.</p>
                  )}
                  {!notificationsLoading && !notificationsError && notificationItems.map((item) => {
                    const details = getActivityDetails(item.eventType)
                    return (
                      <div className="notification-item" key={item.id}>
                        <span className={`notification-item-icon activity-${details.icon}`}>
                          {details.icon === 'download' ? <ArrowDownToLine size={15} /> : <Link2 size={15} />}
                        </span>
                        <span className="notification-item-copy">
                          <strong>{details.title}</strong>
                          <small>{item.fileName}</small>
                          <small>{formatRelativeTime(item.timestamp)}</small>
                        </span>
                      </div>
                    )
                  })}

                  <button
                    className="dashboard-popover-footer"
                    type="button"
                    onClick={() => {
                      setActiveNav('Activity')
                      setNotificationsOpen(false)
                    }}
                  >
                    View all activity{notificationTotal > 0 ? ` (${notificationTotal})` : ''}
                    <ArrowUpRight size={15} />
                  </button>
                </div>
              )}
            </div>

            <div className="dashboard-menu-anchor header-profile-anchor">
              <button
                className="topbar-avatar"
                type="button"
                aria-label="Open account menu"
                aria-expanded={profileMenuOpen && profileMenuSource === 'header'}
                aria-haspopup="menu"
                onClick={() => handleProfileToggle('header')}
              >
                {userInitials}
              </button>
              {profileMenuOpen && profileMenuSource === 'header' && (
                <div className="dashboard-popover profile-popover header-profile-popover" role="menu">
                  <div className="dashboard-popover-user">
                    <strong>{user?.fullName || 'Your account'}</strong>
                    <span>{user?.email || ''}</span>
                  </div>
                  <button className="dashboard-popover-action" type="button" role="menuitem" onClick={handleOpenSettings}>
                    <UserRound size={16} /> Account settings
                  </button>
                  <button className="dashboard-popover-action dashboard-popover-danger" type="button" role="menuitem" onClick={handleSignOut}>
                    <LogOut size={16} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="dashboard-content">
          {activeNav === 'My Files' ? (
            <MyFiles />
          ) : activeNav === 'Routes' ? (
            <>
              <section className="dashboard-panel" style={{
                marginBottom: 20, padding: '18px 22px', display: 'flex',
                alignItems: 'center', justifyContent: 'space-between', gap: 16,
                flexWrap: 'wrap',
              }}>
                <div>
                  <h3 style={{ margin: 0 }}>Manage your delivery routes</h3>
                  <p style={{ margin: '6px 0 0' }}>
                    Create secure links and control how recipients access your files.
                  </p>
                </div>
                <button className="dashboard-upload-button" type="button"
                  onClick={() => setActionMode('create-route')}>
                  <Plus size={18} />
                  Create route
                </button>
              </section>
              <Routes key={summaryRefreshKey} />
            </>
          ) : activeNav === 'Activity' ? (
            <ActivityPage />
          ) : activeNav === 'Settings' ? (
            <SettingsPage />
          ) : activeNav !== 'Overview' ? (
            <section className="dashboard-panel" style={{ padding: 28 }}>
              <h2>{activeNav}</h2>
              <p>This section is coming next. Your dashboard data is safe.</p>
            </section>
          ) : (
            <>
              <section className="dashboard-welcome">
            <div>
              <h2>
                {greeting}, {firstName} <span>✦</span>
              </h2>
              <p>Here's what's happening with your files today.</p>
            </div>

            <button className="dashboard-upload-button" type="button" onClick={() => setActionMode('upload')}>
              <Plus size={18} />
              Upload file
            </button>
          </section>

          {error && (
            <div className="dashboard-error" role="alert">
              {error}
            </div>
          )}

          <section className="dashboard-stats">
            <div className="dashboard-stat-card">
              <div className="stat-card-top">
                <span>Total files</span>
                <div className="stat-icon purple">
                  <FileText size={19} />
                </div>
              </div>
              <strong>
                {isLoading ? '—' : (summary?.totalFiles ?? 0).toLocaleString()}
              </strong>
              <small>Files in your workspace</small>
            </div>

            <div className="dashboard-stat-card">
              <div className="stat-card-top">
                <span>Total routes</span>
                <div className="stat-icon blue">
                  <FolderOpen size={19} />
                </div>
              </div>
              <strong>
                {isLoading ? '—' : (summary?.totalRoutes ?? 0).toLocaleString()}
              </strong>
              <small>All delivery routes</small>
            </div>

            <div className="dashboard-stat-card">
              <div className="stat-card-top">
                <span>Active routes</span>
                <div className="stat-icon green">
                  <Link2 size={19} />
                </div>
              </div>
              <strong>
                {isLoading
                  ? '—'
                  : (summary?.activeRoutes ?? 0).toLocaleString()}
              </strong>
              <small>Currently available routes</small>
            </div>

            <div className="dashboard-stat-card">
              <div className="stat-card-top">
                <span>Successful downloads</span>
                <div className="stat-icon orange">
                  <ArrowDownToLine size={19} />
                </div>
              </div>
              <strong>
                {isLoading
                  ? '—'
                  : (summary?.totalDownloads ?? 0).toLocaleString()}
              </strong>
              <small>Completed downloads</small>
            </div>
          </section>

          <section className="dashboard-primary-grid">
            <div className="dashboard-panel files-panel">
              <div className="panel-heading">
                <div>
                  <h3>Recent files</h3>
                  <p>Your recently uploaded files</p>
                </div>
                <button
                  className="panel-link"
                  onClick={() => setActiveNav('My Files')}
                  type="button"
                >
                  View all <ArrowUpRight size={15} />
                </button>
              </div>

              <div className="files-table-wrapper">
                <table className="files-table">
                  <thead>
                    <tr>
                      <th>FILE NAME</th>
                      <th>SIZE</th>
                      <th>UPLOADED</th>
                      <th>TYPE</th>
                      <th />
                    </tr>
                  </thead>

                  <tbody>
                    {isLoading && (
                      <tr>
                        <td colSpan={5} className="empty-files">
                          Loading your files...
                        </td>
                      </tr>
                    )}

                    {!isLoading &&
                      filteredFiles.map((file) => {
                        const fileType = getFileType(file)

                        return (
                          <tr key={file.id}>
                            <td>
                              <div className="file-cell">
                                <div
                                  className={`file-type-icon ${fileType.icon}`}
                                >
                                  {fileType.label}
                                </div>
                                <strong>{file.originalName}</strong>
                              </div>
                            </td>

                            <td>{formatBytes(file.size)}</td>
                            <td>{formatDate(file.createdAt)}</td>

                            <td>
                              <span className="file-status active">
                                {fileType.label}
                              </span>
                            </td>

                            <td>
                              <button
                                className="table-more"
                                aria-label={`More options for ${file.originalName}`}
                                type="button"
                              >
                                <MoreHorizontal size={19} />
                              </button>
                            </td>
                          </tr>
                        )
                      })}

                    {!isLoading &&
                      filteredFiles.length === 0 &&
                      !error && (
                        <tr>
                          <td colSpan={5} className="empty-files">
                            {searchQuery
                              ? 'No files match your search.'
                              : 'No files uploaded yet.'}
                          </td>
                        </tr>
                      )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="dashboard-panel activity-panel">
              <div className="panel-heading">
                <div>
                  <h3>Recent activity</h3>
                  <p>Your latest file events</p>
                </div>
                <button
                  className="activity-more"
                  aria-label="More activity options"
                  type="button"
                >
                  <MoreHorizontal size={20} />
                </button>
              </div>

              <div className="activity-list">
                {isLoading && (
                  <p className="empty-files">Loading recent activity...</p>
                )}

                {!isLoading &&
                  recentActivity.map((activity, index) => {
                    const details = getActivityDetails(activity.eventType)

                    return (
                      <div className="activity-item" key={activity.id}>
                        <div
                          className={`activity-icon-box activity-${details.icon}`}
                        >
                          {details.icon === 'download' && (
                            <ArrowDownToLine size={17} />
                          )}
                          {details.icon === 'link' && <Link2 size={17} />}
                        </div>

                        <div className="activity-description">
                          <strong>{details.title}</strong>
                          <span>{activity.fileName}</span>
                          <small>
                            {formatRelativeTime(activity.timestamp)}
                          </small>
                        </div>

                        {index === 0 && (
                          <span className="activity-new-dot" />
                        )}
                      </div>
                    )
                  })}

                {!isLoading && recentActivity.length === 0 && (
                  <p className="empty-files">No activity recorded yet.</p>
                )}
              </div>

              <button
                className="activity-view-all"
                onClick={() => setActiveNav('Activity')}
                type="button"
              >
                View all activity <ArrowRightIcon />
              </button>
            </div>
          </section>

          <section className="dashboard-bottom-grid">
            <div className="dashboard-panel routes-panel">
              <div className="panel-heading">
                <div>
                  <h3>Active routes</h3>
                  <p>Keep track of your shared links</p>
                </div>
                <button
                  className="panel-link"
                  onClick={() => setActiveNav('Routes')}
                  type="button"
                >
                  View all <ArrowUpRight size={15} />
                </button>
              </div>

              <div className="route-summary">
                <div className="route-summary-icon">
                  <Link2 size={20} />
                </div>
                <div>
                  <strong>
                    {isLoading
                      ? 'Loading routes...'
                      : `${summary?.activeRoutes ?? 0} active routes`}
                  </strong>
                  <span>
                    Your files are ready for delivery.
                  </span>
                </div>
                <ShieldCheck size={21} className="route-secure-icon" />
              </div>

              <div className="route-summary-footer">
                <span>
                  <span className="route-dot active-dot" />
                  {isLoading ? '—' : `${summary?.activeRoutes ?? 0} Active`}
                </span>

                <span>
                  <span className="route-dot expired-dot" />
                  {isLoading
                    ? '—'
                    : `${Math.max(
                        (summary?.totalRoutes ?? 0) -
                          (summary?.activeRoutes ?? 0),
                        0
                      )} Inactive`}
                </span>

                <span>
                  {isLoading
                    ? '—'
                    : `${activeRoutesList.length} shown`}
                </span>
              </div>
            </div>

            <div className="dashboard-panel quick-actions-panel">
              <div className="panel-heading">
                <div>
                  <h3>Quick actions</h3>
                  <p>Get things done faster</p>
                </div>
              </div>

              <button className="quick-action" type="button" onClick={() => setActionMode('upload')}>
                <span className="quick-action-icon">
                  <Upload size={18} />
                </span>
                <span>
                  <strong>Upload a file</strong>
                  <small>Add a new file to your workspace</small>
                </span>
                <ArrowUpRight size={17} />
              </button>

              <button className="quick-action" type="button" onClick={() => setActionMode('create-route')}>
                <span className="quick-action-icon">
                  <Link2 size={18} />
                </span>
                <span>
                  <strong>Create a route</strong>
                  <small>Share a file with delivery rules</small>
                </span>
                <ArrowUpRight size={17} />
              </button>
            </div>
          </section>
            </>
          )}

          <footer className="dashboard-footer">
            <span>© 2026 DropRoute</span>
            <span>
              <LockKeyhole size={13} /> Your files, your rules.
            </span>
          </footer>
        </div>
      </main>
    </div>
  )
}

function ArrowRightIcon() {
  return <ArrowUpRight size={15} />
}

export default Dashboard