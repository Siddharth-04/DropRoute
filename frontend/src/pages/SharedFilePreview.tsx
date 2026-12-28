import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'
import { publicApi } from '../services/api'
import './SharedFilePreview.css'

interface PreviewResponse {
  fileId: string
  fileName: string
  fileSize: number
  contentType: string
  expiresAt: string
  passwordRequired: boolean
  emailRequired: boolean
  downloadCount: number
  downloadLimit: number | null
}

function SharedFilePreview() {
  const { token } = useParams<{ token: string }>()

  const [file, setFile] = useState<PreviewResponse | null>(null)
  const [password, setPassword] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchPreview = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await publicApi.get<PreviewResponse>(
          `/d/${token}`
        )

        setFile(response.data)
      } catch (err) {
        setError(
          getErrorMessage(err, 'Unable to load this shared file.')
        )
      } finally {
        setLoading(false)
      }
    }

    if (token) {
      fetchPreview()
    } else {
      setError('Invalid or missing sharing link.')
      setLoading(false)
    }
  }, [token])

  const downloadsRemaining =
    file?.downloadLimit === null || !file
      ? null
      : Math.max(0, file.downloadLimit - file.downloadCount)

  const limitReached =
    file !== null &&
    file.downloadLimit !== null &&
    file.downloadCount >= file.downloadLimit

  const usagePercentage =
    !file || file.downloadLimit === null || file.downloadLimit <= 0
      ? 0
      : Math.min(
          100,
          (file.downloadCount / file.downloadLimit) * 100
        )

  const handleDownload = async () => {
    if (!token || !file || limitReached) return

    setError('')

    if (file.passwordRequired && !password.trim()) {
      setError('Please enter the download password.')
      return
    }

    if (file.emailRequired && !email.trim()) {
      setError('Please enter your email address.')
      return
    }

    try {
      setDownloading(true)

      const response = await publicApi.post(
        `/d/${token}/download`,
        {
          password: file.passwordRequired ? password : null,
          email: file.emailRequired ? email : null,
        },
        {
          responseType: 'blob',
        }
      )

      const disposition =
        response.headers['content-disposition']

      const headerFileName = disposition?.match(
        /filename\*?=(?:UTF-8''|")?([^";]+)/i
      )?.[1]

      const fileName = headerFileName
        ? decodeURIComponent(headerFileName.replace(/"/g, ''))
        : file.fileName

      const blob = new Blob([response.data], {
        type: file.contentType || 'application/octet-stream',
      })

      const downloadUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = downloadUrl
      link.download = fileName

      document.body.appendChild(link)
      link.click()
      link.remove()

      // Revoke after the browser has had time to start the download.
      window.setTimeout(() => {
        window.URL.revokeObjectURL(downloadUrl)
      }, 1000)

      // Update the displayed count immediately.
      setFile((current) =>
        current
          ? {
              ...current,
              downloadCount: current.downloadCount + 1,
            }
          : current
      )

      // Synchronize with the actual backend counter.
      try {
        const previewResponse =
          await publicApi.get<PreviewResponse>(`/d/${token}`)

        setFile(previewResponse.data)
      } catch {
        // Retain the locally updated count if refresh fails.
      }
    } catch (err) {
      setError(await getDownloadError(err))

      // Refresh the preview in case the backend state changed.
      try {
        const previewResponse =
          await publicApi.get<PreviewResponse>(`/d/${token}`)

        setFile(previewResponse.data)
      } catch {
        // Preserve the original download error.
      }
    } finally {
      setDownloading(false)
    }
  }

  if (loading) {
    return (
      <main className="transfer-page">
        <header className="transfer-header">
          <div className="transfer-logo">
            <span className="logo-mark">D</span>
            <span>DropRoute</span>
          </div>
          <span className="secure-label">
            <span className="secure-dot" />
            Secure file transfer
          </span>
        </header>

        <section className="transfer-layout">
          <div className="transfer-intro">
            <div className="intro-eyebrow">
              SECURE FILE SHARING
            </div>
            <h1>
              Files, shared
              <br />
              <span>with purpose.</span>
            </h1>
            <p>
              Your shared file is being prepared.
              Please wait a moment.
            </p>
          </div>

          <div className="transfer-card">
            <p>Loading shared file...</p>
          </div>
        </section>
      </main>
    )
  }

  if (error && !file) {
    return (
      <main className="transfer-page">
        <header className="transfer-header">
          <div className="transfer-logo">
            <span className="logo-mark">D</span>
            <span>DropRoute</span>
          </div>
          <span className="secure-label">
            <span className="secure-dot" />
            Secure file transfer
          </span>
        </header>

        <section className="transfer-layout">
          <div className="transfer-intro">
            <div className="intro-eyebrow">
              SECURE FILE SHARING
            </div>
            <h1>
              Files, shared
              <br />
              <span>with purpose.</span>
            </h1>
            <p>
              Access to shared files is controlled by
              their owners.
            </p>
          </div>

          <div className="transfer-card">
            <div className="card-heading">
              <div>
                <span className="card-eyebrow">
                  FILE UNAVAILABLE
                </span>
                <h2>Unable to access file</h2>
              </div>
            </div>

            <div className="transfer-error">
              <span>!</span>
              {error}
            </div>
          </div>
        </section>
      </main>
    )
  }

  if (!file) return null

  return (
    <main className="transfer-page">
      <header className="transfer-header">
        <div className="transfer-logo">
          <span className="logo-mark">D</span>
          <span>DropRoute</span>
        </div>

        <span className="secure-label">
          <span className="secure-dot" />
          Secure file transfer
        </span>
      </header>

      <section className="transfer-layout">
        <div className="transfer-intro">
          <div className="intro-eyebrow">
            YOU'VE RECEIVED A FILE
          </div>

          <h1>
            Files, shared
            <br />
            <span>with purpose.</span>
          </h1>

          <p>
            Someone has securely shared a file with you.
            Everything you need to access it is right here.
          </p>

          <div className="intro-decoration">
            <div className="decoration-circle circle-one" />
            <div className="decoration-circle circle-two" />

            <div className="decoration-file">
              <svg
                viewBox="0 0 48 48"
                width="48"
                height="48"
                fill="none"
              >
                <path
                  d="M13 5h15l10 10v27H13V5Z"
                  fill="#C7C4FF"
                />
                <path
                  d="M28 5v11h10"
                  stroke="#7770E8"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M19 24h13M19 29h13M19 34h9"
                  stroke="#6259D9"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          <div className="intro-bottom">
            <span>PRIVATE BY DESIGN</span>
            <span>•</span>
            <span>POWERED BY DROPROUTE</span>
          </div>
        </div>

        <div className="transfer-card">
          <div className="card-heading">
            <div>
              <span className="card-eyebrow">
                SHARED FILE
              </span>
              <h2>Ready when you are.</h2>
            </div>

            <span className="file-type-badge">
              {file.contentType?.split('/')[1]?.toUpperCase() || 'FILE'}
            </span>
          </div>

          <div className="file-preview">
            <div className="file-preview-icon">
              <svg
                viewBox="0 0 48 48"
                width="34"
                height="34"
                fill="none"
              >
                <path
                  d="M12 5h16l9 9v29H12V5Z"
                  fill="#E9E8FF"
                />
                <path
                  d="M28 5v10h9"
                  stroke="#7168DC"
                  strokeWidth="2"
                />
                <path
                  d="M18 23h13M18 28h13M18 33h9"
                  stroke="#7168DC"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div className="file-preview-info">
              <strong title={file.fileName}>
                {file.fileName}
              </strong>
              <span>
                {formatFileSize(file.fileSize)} · {file.contentType}
              </span>
            </div>
          </div>

          <div className="transfer-metadata">
            <div className="metadata-item">
              <span>EXPIRES</span>
              <strong>
                {new Date(file.expiresAt).toLocaleString()}
              </strong>
            </div>

            <div className="metadata-item">
              <span>FILE SIZE</span>
              <strong>{formatFileSize(file.fileSize)}</strong>
            </div>
          </div>

          {file.downloadLimit !== null && (
            <div className="quota-section">
              <div className="quota-heading">
                <span>Download allowance</span>
                <strong>
                  {downloadsRemaining} remaining
                </strong>
              </div>

              <div className="quota-track">
                <div
                  className="quota-fill"
                  style={{ width: `${usagePercentage}%` }}
                />
              </div>

              <p>
                {file.downloadCount} used out of{' '}
                {file.downloadLimit} allowed downloads
              </p>
            </div>
          )}

          {(file.passwordRequired || file.emailRequired) && (
            <div className="transfer-access">
              <div className="access-heading">
                <strong>Additional verification</strong>
                <span>
                  Required to access this file
                </span>
              </div>

              {file.passwordRequired && (
                <div className="shared-input-group">
                  <label htmlFor="download-password">
                    PASSWORD
                  </label>
                  <input
                    id="download-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter the shared password"
                  />
                </div>
              )}

              {file.emailRequired && (
                <div className="shared-input-group">
                  <label htmlFor="download-email">
                    EMAIL ADDRESS
                  </label>
                  <input
                    id="download-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your authorized email"
                  />
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="transfer-error">
              <span>!</span>
              {error}
            </div>
          )}

          <button
            className="transfer-download-button"
            onClick={handleDownload}
            disabled={downloading || limitReached}
          >
            {downloading
              ? 'Preparing your download...'
              : limitReached
                ? 'Download limit reached'
                : 'Download your file'}

            {!downloading && !limitReached && (
              <span className="download-arrow">↗</span>
            )}
          </button>

          <div className="transfer-card-footer">
            <span>Protected by DropRoute</span>
            <span>Secure sharing, simplified.</span>
          </div>
        </div>
      </section>

      <footer className="transfer-footer">
        <span>© 2026 DropRoute</span>
        <span>Share files. Stay in control.</span>
      </footer>
    </main>
  )
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(2)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function getErrorMessage(
  err: unknown,
  fallback: string
): string {
  if (axios.isAxiosError(err)) {
    return (
      err.response?.data?.error ||
      err.response?.data?.message ||
      fallback
    )
  }

  return fallback
}

async function getDownloadError(err: unknown): Promise<string> {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data

    if (data instanceof Blob) {
      try {
        const text = await data.text()
        const parsed = JSON.parse(text)

        return (
          parsed.error ||
          parsed.message ||
          'Download failed.'
        )
      } catch {
        return 'Download failed. Please try again.'
      }
    }

    return (
      data?.error ||
      data?.message ||
      'Download failed.'
    )
  }

  return 'An unexpected error occurred.'
}

export default SharedFilePreview
