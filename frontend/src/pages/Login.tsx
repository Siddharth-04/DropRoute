import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Eye,
  EyeOff,
  Link2,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import './Auth.css'

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [errors, setErrors] = useState({
    email: '',
    password: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const newErrors = {
      email: '',
      password: '',
    }

    if (!email.trim()) {
      newErrors.email = 'Email is required.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Please enter a valid email address.'
    }

    if (!password) {
      newErrors.password = 'Password is required.'
    }

    setErrors(newErrors)

    if (newErrors.email || newErrors.password) return

    // Temporary UI-only submission.
    setIsSubmitting(true)
    window.setTimeout(() => setIsSubmitting(false), 800)

    console.log({ email, password, rememberMe })
  }

  return (
    <main className="auth-page">
      <section className="auth-brand-panel">
        <Link to="/" className="auth-brand">
          <span className="brand-icon">
            <Link2 size={21} />
          </span>
          <span>Drop<span>Route</span></span>
        </Link>

        <div className="auth-brand-content">
          <div className="auth-illustration">
            <div className="illustration-orbit orbit-one" />
            <div className="illustration-orbit orbit-two" />

            <div className="illustration-file">
              <div className="illustration-file-icon">
                <LockKeyhole size={30} />
              </div>
              <div className="illustration-file-lines">
                <span />
                <span />
                <span />
              </div>
              <div className="illustration-secure">
                <ShieldCheck size={17} />
                Secure link created
              </div>
            </div>

            <div className="illustration-node node-left">
              <Mail size={18} />
            </div>
            <div className="illustration-node node-right">
              <ShieldCheck size={18} />
            </div>
          </div>

          <h1>Your files deserve<br />better control.</h1>
          <p>
            Deliver files securely, control access, and stay informed
            every step of the way.
          </p>
        </div>

        <div className="auth-panel-footer">
          <ShieldCheck size={16} />
          Secure file delivery, made simple.
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-mobile-brand">
          <Link to="/" className="auth-brand">
            <span className="brand-icon">
              <Link2 size={21} />
            </span>
            <span>Drop<span>Route</span></span>
          </Link>
        </div>

        <div className="auth-form-container">
          <div className="auth-heading">
            <span className="auth-eyebrow">WELCOME BACK</span>
            <h2>Sign in to your account</h2>
            <p>Enter your details to access your workspace.</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-field">
              <label htmlFor="email">Email address</label>
              <div className={`auth-input-wrapper ${errors.email ? 'has-error' : ''}`}>
                <Mail size={18} />
                <input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setErrors((previous) => ({ ...previous, email: '' }))
                  }}
                  autoComplete="email"
                />
              </div>
              {errors.email && <span className="auth-error">{errors.email}</span>}
            </div>

            <div className="auth-field">
              <div className="auth-label-row">
                <label htmlFor="password">Password</label>
                <a href="mailto:support@droproute.com?subject=Password%20reset">
                  Forgot password?
                </a>
              </div>

              <div className={`auth-input-wrapper ${errors.password ? 'has-error' : ''}`}>
                <LockKeyhole size={18} />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setErrors((previous) => ({ ...previous, password: '' }))
                  }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <span className="auth-error">{errors.password}</span>
              )}
            </div>

            <label className="remember-option">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
              />
              <span>Remember me</span>
            </label>

            <button
              type="submit"
              className="auth-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Signing in...' : 'Sign in'}
              {!isSubmitting && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="auth-divider">
            <span>OR</span>
          </div>

          <p className="auth-switch">
            Don't have an account? <Link to="/signup">Create account</Link>
          </p>
        </div>

        <div className="auth-bottom-note">
          © 2026 DropRoute. All rights reserved.
        </div>
      </section>
    </main>
  )
}

export default Login
