import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  ArrowRight,
  Eye,
  EyeOff,
  Link2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import api from '../services/api'
import './Auth.css'

function Signup() {
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')

  const [errors, setErrors] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    terms: '',
  })

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const newErrors = {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      terms: '',
    }

    if (!fullName.trim()) {
      newErrors.fullName = 'Full name is required.'
    } else if (fullName.trim().length > 100) {
      newErrors.fullName = 'Full name cannot exceed 100 characters.'
    }

    if (!email.trim()) {
      newErrors.email = 'Email is required.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Please enter a valid email address.'
    } else if (email.length > 255) {
      newErrors.email = 'Email cannot exceed 255 characters.'
    }

    if (!password) {
      newErrors.password = 'Password is required.'
    } else if (password.length < 8 || password.length > 72) {
      newErrors.password = 'Password must contain 8 to 72 characters.'
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password.'
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match.'
    }

    if (!acceptedTerms) {
      newErrors.terms = 'Please accept the terms to continue.'
    }

    setErrors(newErrors)
    setServerError('')

    if (Object.values(newErrors).some(Boolean)) return

    try {
      setIsSubmitting(true)

      await api.post('/api/v1/auth/register', {
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      })

      navigate('/login', {
        state: {
          message: 'Account created successfully. Please sign in.',
        },
      })
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const responseData = error.response?.data as
          | {
              detail?: string
              message?: string
              error?: string
            }
          | undefined

        const message =
          responseData?.detail ||
          responseData?.message ||
          responseData?.error

        setServerError(
          typeof message === 'string'
            ? message
            : error.response?.status === 409
              ? 'An account with this email already exists.'
              : 'Unable to create your account. Please try again.'
        )
      } else {
        setServerError('Something went wrong. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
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
                <ShieldCheck size={30} />
              </div>

              <div className="illustration-file-lines">
                <span />
                <span />
                <span />
              </div>

              <div className="illustration-secure">
                <ShieldCheck size={17} />
                Your workspace awaits
              </div>
            </div>

            <div className="illustration-node node-left">
              <UserRound size={18} />
            </div>

            <div className="illustration-node node-right">
              <LockKeyhole size={18} />
            </div>
          </div>

          <h1>Take control of<br />every delivery.</h1>

          <p>
            Create your account and start sharing files with
            confidence, security and complete control.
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

        <div className="auth-form-container signup-form-container">
          <div className="auth-heading">
            <span className="auth-eyebrow">GET STARTED</span>
            <h2>Create your account</h2>
            <p>Set up your workspace in just a few steps.</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-field">
              <label htmlFor="fullName">Full name</label>

              <div className={`auth-input-wrapper ${errors.fullName ? 'has-error' : ''}`}>
                <UserRound size={18} />

                <input
                  id="fullName"
                  type="text"
                  placeholder="John Doe"
                  value={fullName}
                  onChange={(event) => {
                    setFullName(event.target.value)
                    setErrors((previous) => ({ ...previous, fullName: '' }))
                  }}
                  autoComplete="name"
                />
              </div>

              {errors.fullName && (
                <span className="auth-error">{errors.fullName}</span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="signupEmail">Email address</label>

              <div className={`auth-input-wrapper ${errors.email ? 'has-error' : ''}`}>
                <Mail size={18} />

                <input
                  id="signupEmail"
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

              {errors.email && (
                <span className="auth-error">{errors.email}</span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="signupPassword">Password</label>

              <div className={`auth-input-wrapper ${errors.password ? 'has-error' : ''}`}>
                <LockKeyhole size={18} />

                <input
                  id="signupPassword"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setErrors((previous) => ({ ...previous, password: '' }))
                  }}
                  autoComplete="new-password"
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

              <span className="auth-helper">
                Use at least 8 characters.
              </span>
            </div>

            <div className="auth-field">
              <label htmlFor="confirmPassword">Confirm password</label>

              <div className={`auth-input-wrapper ${errors.confirmPassword ? 'has-error' : ''}`}>
                <LockKeyhole size={18} />

                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value)
                    setErrors((previous) => ({ ...previous, confirmPassword: '' }))
                  }}
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {errors.confirmPassword && (
                <span className="auth-error">{errors.confirmPassword}</span>
              )}
            </div>

            <div className="signup-terms">
              <label className="remember-option">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(event) => {
                    setAcceptedTerms(event.target.checked)
                    setErrors((previous) => ({ ...previous, terms: '' }))
                  }}
                />

                <span>
                  I agree to the <a href="#terms">Terms of Service</a> and{' '}
                  <a href="#privacy">Privacy Policy</a>.
                </span>
              </label>

              {errors.terms && (
                <span className="auth-error">{errors.terms}</span>
              )}
            </div>

            {serverError && (
              <span className="auth-error">{serverError}</span>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating account...' : 'Create account'}
              {!isSubmitting && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="auth-divider">
            <span>OR</span>
          </div>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>

        <div className="auth-bottom-note">
          © 2026 DropRoute. All rights reserved.
        </div>
      </section>
    </main>
  )
}

export default Signup
