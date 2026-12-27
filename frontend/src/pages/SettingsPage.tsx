import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Info,
  KeyRound,
  LogOut,
  Mail,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import './SettingsPage.css'

function SettingsPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const initials =
    user?.fullName
      ?.trim()
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'U'

  const handleSignOut = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <section className="settings-page">
      <div className="settings-page-heading">
        <div>
          <h2>Account settings</h2>
          <p>Manage your DropRoute account and security.</p>
        </div>
      </div>

      <div className="settings-layout">
        <section className="settings-card settings-account-card">
          <div className="settings-card-heading">
            <div className="settings-heading-icon settings-heading-purple">
              <UserRound size={19} />
            </div>
            <div>
              <h3>Personal information</h3>
              <p>Your account details</p>
            </div>
          </div>

          <div className="settings-profile-summary">
            <div className="settings-profile-avatar">{initials}</div>
            <div className="settings-profile-copy">
              <strong>{user?.fullName || 'DropRoute user'}</strong>
              <span>{user?.email || 'No email available'}</span>
            </div>
            <span className="settings-account-status">
              <CheckCircle2 size={13} /> Active
            </span>
          </div>

          <div className="settings-information-grid">
            <div className="settings-information-item">
              <span>Full name</span>
              <div>
                <UserRound size={16} />
                <strong>{user?.fullName || 'Not available'}</strong>
              </div>
            </div>

            <div className="settings-information-item">
              <span>Email address</span>
              <div>
                <Mail size={16} />
                <strong>{user?.email || 'Not available'}</strong>
              </div>
            </div>
          </div>

          <div className="settings-info-note">
            <Info size={16} />
            <p>
              Profile details are currently read-only. Profile editing will be
              available after the account update API is added to the backend.
            </p>
          </div>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-heading-icon settings-heading-green">
              <ShieldCheck size={19} />
            </div>
            <div>
              <h3>Security and access</h3>
              <p>How your account is protected</p>
            </div>
          </div>

          <div className="settings-security-row">
            <div className="settings-security-icon">
              <KeyRound size={17} />
            </div>
            <div className="settings-security-copy">
              <strong>Authentication</strong>
              <span>Your account uses secure token-based authentication.</span>
            </div>
            <span className="settings-security-label">Enabled</span>
          </div>

          <div className="settings-security-row">
            <div className="settings-security-icon">
              <Mail size={17} />
            </div>
            <div className="settings-security-copy">
              <strong>Account email</strong>
              <span>{user?.email || 'No email available'}</span>
            </div>
            <span className="settings-security-label">On file</span>
          </div>

          <div className="settings-info-note">
            <Info size={16} />
            <p>
              Password changes are not available yet. They require a dedicated
              password-update endpoint and current-password verification.
            </p>
          </div>
        </section>

        <section className="settings-card settings-session-card">
          <div className="settings-card-heading">
            <div className="settings-heading-icon settings-heading-orange">
              <LogOut size={19} />
            </div>
            <div>
              <h3>Current session</h3>
              <p>Sign out of this browser</p>
            </div>
          </div>

          <div className="settings-session-details">
            <div>
              <strong>Signed in as</strong>
              <span>{user?.email || 'Your account'}</span>
            </div>
            <span className="settings-session-indicator">
              <span /> Current session
            </span>
          </div>

          <div className="settings-session-footer">
            <p>
              Signing out removes the saved authentication token from this
              browser and returns you to the login page.
            </p>
            <button
              className="settings-signout-button"
              type="button"
              onClick={handleSignOut}
            >
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        </section>
      </div>
    </section>
  )
}

export default SettingsPage
