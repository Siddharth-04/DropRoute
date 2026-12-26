import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowDownToLine,
  ArrowUpRight,
  Bell,
  Check,
  ChevronDown,
  FileText,
  FolderOpen,
  HardDrive,
  LayoutDashboard,
  Link2,
  LockKeyhole,
  Menu,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react'
import './Dashboard.css'

const files = [
  {
    name: 'Project Proposal.pdf',
    type: 'PDF',
    size: '2.4 MB',
    date: 'Dec 25, 2026',
    status: 'Active',
    icon: 'pdf',
  },
  {
    name: 'Design Assets.zip',
    type: 'ZIP',
    size: '18.6 MB',
    date: 'Dec 24, 2026',
    status: 'Active',
    icon: 'zip',
  },
  {
    name: 'Contract Draft.docx',
    type: 'DOC',
    size: '840 KB',
    date: 'Dec 22, 2026',
    status: 'Expired',
    icon: 'doc',
  },
  {
    name: 'Brand Guidelines.pdf',
    type: 'PDF',
    size: '5.2 MB',
    date: 'Dec 20, 2026',
    status: 'Active',
    icon: 'pdf',
  },
]

const activities = [
  {
    title: 'File downloaded',
    detail: 'Project Proposal.pdf',
    time: '12 minutes ago',
    icon: 'download',
  },
  {
    title: 'New route created',
    detail: 'Design Assets.zip',
    time: '1 hour ago',
    icon: 'link',
  },
  {
    title: 'File uploaded',
    detail: 'Contract Draft.docx',
    time: 'Yesterday',
    icon: 'upload',
  },
]

function Dashboard() {
  const [activeNav, setActiveNav] = useState('Overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const navigation = [
    { name: 'Overview', icon: LayoutDashboard },
    { name: 'My Files', icon: FolderOpen },
    { name: 'Routes', icon: Link2 },
    { name: 'Activity', icon: Activity },
  ]

  const filteredFiles = files.filter((file) =>
    file.name.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  return (
    <div className="dashboard-layout">
      {sidebarOpen && (
        <button
          className="sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`dashboard-sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="dashboard-logo-row">
          <Link to="/" className="dashboard-brand">
            <span className="brand-icon">
              <Link2 size={20} />
            </span>
            <span>Drop<span>Route</span></span>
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
          <div className="workspace-avatar">JD</div>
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
              className={`dashboard-nav-item ${activeNav === name ? 'active' : ''}`}
              onClick={() => {
                setActiveNav(name)
                setSidebarOpen(false)
              }}
            >
              <Icon size={18} />
              <span>{name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-section-label settings-label">PREFERENCES</div>

        <nav className="dashboard-nav">
          <button
            className={`dashboard-nav-item ${activeNav === 'Settings' ? 'active' : ''}`}
            onClick={() => {
              setActiveNav('Settings')
              setSidebarOpen(false)
            }}
          >
            <Settings size={18} />
            <span>Settings</span>
          </button>
        </nav>

        <div className="sidebar-storage">
          <div className="storage-heading">
            <HardDrive size={17} />
            <span>Storage</span>
          </div>
          <div className="storage-progress">
            <span />
          </div>
          <div className="storage-details">
            <strong>2.4 GB</strong>
            <span>of 10 GB used</span>
          </div>
          <p>You're using 24% of your storage.</p>
        </div>

        <div className="sidebar-profile">
          <div className="profile-avatar">JD</div>
          <div className="profile-info">
            <strong>John Doe</strong>
            <small>john@example.com</small>
          </div>
          <button className="profile-menu" aria-label="Profile menu">
            <MoreHorizontal size={20} />
          </button>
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
              <span className="topbar-breadcrumb">WORKSPACE / OVERVIEW</span>
              <h1>Dashboard</h1>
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

            <button className="notification-button" aria-label="Notifications">
              <Bell size={19} />
              <span />
            </button>

            <div className="topbar-avatar">JD</div>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="dashboard-welcome">
            <div>
              <h2>Good evening, John <span>✦</span></h2>
              <p>Here's what's happening with your files today.</p>
            </div>

            <button className="dashboard-upload-button">
              <Plus size={18} />
              Upload file
            </button>
          </section>

          <section className="dashboard-stats">
            <div className="dashboard-stat-card">
              <div className="stat-card-top">
                <span>Total files</span>
                <div className="stat-icon purple"><FileText size={19} /></div>
              </div>
              <strong>24</strong>
              <small><span className="stat-positive">+4</span> this month</small>
            </div>

            <div className="dashboard-stat-card">
              <div className="stat-card-top">
                <span>Active routes</span>
                <div className="stat-icon blue"><Link2 size={19} /></div>
              </div>
              <strong>08</strong>
              <small><span className="stat-positive">+2</span> this month</small>
            </div>

            <div className="dashboard-stat-card">
              <div className="stat-card-top">
                <span>Total downloads</span>
                <div className="stat-icon green"><ArrowDownToLine size={19} /></div>
              </div>
              <strong>156</strong>
              <small><span className="stat-positive">+18%</span> vs last month</small>
            </div>

            <div className="dashboard-stat-card">
              <div className="stat-card-top">
                <span>Storage used</span>
                <div className="stat-icon orange"><HardDrive size={19} /></div>
              </div>
              <strong>2.4 <span className="stat-unit">GB</span></strong>
              <small>24% of 10 GB available</small>
            </div>
          </section>

          <section className="dashboard-primary-grid">
            <div className="dashboard-panel files-panel">
              <div className="panel-heading">
                <div>
                  <h3>Recent files</h3>
                  <p>Your recently uploaded files</p>
                </div>
                <button className="panel-link" onClick={() => setActiveNav('My Files')}>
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
                      <th>STATUS</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFiles.map((file) => (
                      <tr key={file.name}>
                        <td>
                          <div className="file-cell">
                            <div className={`file-type-icon ${file.icon}`}>
                              {file.type}
                            </div>
                            <strong>{file.name}</strong>
                          </div>
                        </td>
                        <td>{file.size}</td>
                        <td>{file.date}</td>
                        <td>
                          <span className={`file-status ${file.status.toLowerCase()}`}>
                            {file.status === 'Active' && <Check size={12} />}
                            {file.status}
                          </span>
                        </td>
                        <td>
                          <button className="table-more" aria-label={`More options for ${file.name}`}>
                            <MoreHorizontal size={19} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredFiles.length === 0 && (
                      <tr>
                        <td colSpan={5} className="empty-files">
                          No files match your search.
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
                <button className="activity-more" aria-label="More activity options">
                  <MoreHorizontal size={20} />
                </button>
              </div>

              <div className="activity-list">
                {activities.map((activity, index) => (
                  <div className="activity-item" key={activity.title}>
                    <div className={`activity-icon-box activity-${activity.icon}`}>
                      {activity.icon === 'download' && <ArrowDownToLine size={17} />}
                      {activity.icon === 'link' && <Link2 size={17} />}
                      {activity.icon === 'upload' && <Upload size={17} />}
                    </div>

                    <div className="activity-description">
                      <strong>{activity.title}</strong>
                      <span>{activity.detail}</span>
                      <small>{activity.time}</small>
                    </div>

                    {index === 0 && <span className="activity-new-dot" />}
                  </div>
                ))}
              </div>

              <button
                className="activity-view-all"
                onClick={() => setActiveNav('Activity')}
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
                <button className="panel-link" onClick={() => setActiveNav('Routes')}>
                  View all <ArrowUpRight size={15} />
                </button>
              </div>

              <div className="route-summary">
                <div className="route-summary-icon">
                  <Link2 size={20} />
                </div>
                <div>
                  <strong>8 active routes</strong>
                  <span>Your files are ready for delivery.</span>
                </div>
                <ShieldCheck size={21} className="route-secure-icon" />
              </div>

              <div className="route-summary-footer">
                <span><span className="route-dot active-dot" /> 8 Active</span>
                <span><span className="route-dot expired-dot" /> 3 Expired</span>
                <span><span className="route-dot revoked-dot" /> 1 Revoked</span>
              </div>
            </div>

            <div className="dashboard-panel quick-actions-panel">
              <div className="panel-heading">
                <div>
                  <h3>Quick actions</h3>
                  <p>Get things done faster</p>
                </div>
              </div>

              <button className="quick-action">
                <span className="quick-action-icon"><Upload size={18} /></span>
                <span><strong>Upload a file</strong><small>Add a new file to your workspace</small></span>
                <ArrowUpRight size={17} />
              </button>

              <button className="quick-action">
                <span className="quick-action-icon"><Link2 size={18} /></span>
                <span><strong>Create a route</strong><small>Share a file with delivery rules</small></span>
                <ArrowUpRight size={17} />
              </button>
            </div>
          </section>

          <footer className="dashboard-footer">
            <span>© 2026 DropRoute</span>
            <span><LockKeyhole size={13} /> Your files, your rules.</span>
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
