import { useEffect, useState, type FormEvent, type ChangeEvent, type DragEvent } from 'react'
import axios from 'axios'
import { Check, Copy, FileUp, Link2, LoaderCircle, Upload, X } from 'lucide-react'
import api from '../services/api'
import './DashboardActionModal.css'

type ActionMode = 'upload' | 'create-route'

interface FileRecord {
  id: string
  originalName: string
  size: number
  contentType: string
  checksum: string
  createdAt: string
}

interface RouteResponse {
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

interface DashboardActionModalProps {
  mode: ActionMode
  onClose: () => void
  onSuccess: () => void
}

const MAX_FILE_SIZE = 500 * 1024 * 1024

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; error?: string } | undefined
    return data?.message || data?.error || fallback
  }

  return error instanceof Error ? error.message : fallback
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const units = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / Math.pow(1024, index)).toFixed(1)} ${units[index]}`
}

function DashboardActionModal({ mode, onClose, onSuccess }: DashboardActionModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [files, setFiles] = useState<FileRecord[]>([])
  const [selectedFileId, setSelectedFileId] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [password, setPassword] = useState('')
  const [email, setEmail] = useState('')
  const [downloadLimit, setDownloadLimit] = useState('')
  const [isLoadingFiles, setIsLoadingFiles] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [createdRouteLink, setCreatedRouteLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    if (mode !== 'create-route') return

    let isMounted = true

    const loadFiles = async () => {
      setIsLoadingFiles(true)
      setError('')

      try {
        const response = await api.get<FileRecord[]>('/api/v1/files')
        if (isMounted) {
          setFiles(response.data)
          setSelectedFileId(response.data[0]?.id ?? '')
        }
      } catch (requestError: unknown) {
        if (isMounted) {
          setError(getErrorMessage(requestError, 'Unable to load your files. Please try again.'))
        }
      } finally {
        if (isMounted) setIsLoadingFiles(false)
      }
    }

    void loadFiles()

    return () => {
      isMounted = false
    }
  }, [mode])

  const handleFileSelection = (file: File | null) => {
    setError('')
    setSuccessMessage('')

    if (!file) {
      setSelectedFile(null)
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('The selected file exceeds the 500 MB upload limit.')
      setSelectedFile(null)
      return
    }

    setSelectedFile(file)
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFileSelection(event.target.files?.[0] ?? null)
  }

  const handleDragOver = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()

    if (!isSubmitting) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()

    // Avoid removing the highlight when moving between children.
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false)
    }
  }

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setIsDragging(false)

    if (isSubmitting) return

    const file = event.dataTransfer.files?.[0] ?? null
    handleFileSelection(file)
  }

  const handleUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedFile) {
      setError('Choose a file to upload.')
      return
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError('The selected file exceeds the 500 MB upload limit.')
      return
    }

    const formData = new FormData()
    formData.append('file', selectedFile)

    setIsSubmitting(true)
    setError('')
    setUploadProgress(0)

    try {
      await api.post('/api/v1/files', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        // Large uploads may take longer than the shared Axios 15-second timeout.
        timeout: 0,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total))
          }
        },
      })

      setSuccessMessage(`${selectedFile.name} was uploaded successfully.`)
      setSelectedFile(null)
      setUploadProgress(100)
      onSuccess()
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError, 'File upload failed. Please try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCreateRoute = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!selectedFileId) {
      setError('Select a file before creating a route.')
      return
    }

    if (expiresAt && new Date(expiresAt).getTime() <= Date.now()) {
      setError('The expiry date and time must be in the future.')
      return
    }

    if (password && password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }

    if (email && !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email.trim())) {
      setError('Please enter a valid email address.')
      return
    }

    if (downloadLimit && (!/^\d+$/.test(downloadLimit) || Number(downloadLimit) < 1)) {
      setError('Download limit must be a positive whole number.')
      return
    }

    setIsSubmitting(true)
    setError('')

    try {
      const response = await api.post<RouteResponse>('/api/v1/routes', {
        fileId: selectedFileId,
        expiresAt: expiresAt ? `${expiresAt}:00` : null,
        password: password || null,
        email: email.trim() || null,
        downloadLimit: downloadLimit ? Number(downloadLimit) : null,
      })

      setCreatedRouteLink(`${window.location.origin}/d/${response.data.secureToken}`)
      setSuccessMessage('Your secure delivery route was created successfully.')
      onSuccess()
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError, 'Unable to create the route. Please try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const copyCreatedLink = async () => {
    if (!createdRouteLink) return

    try {
      await navigator.clipboard.writeText(createdRouteLink)
      setCopied(true)
    } catch {
      setError('Unable to copy the link. You can select and copy it manually.')
    }
  }

  const isUpload = mode === 'upload'

  return (
    <div className="dashboard-action-overlay" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !isSubmitting) onClose()
    }}>
      <section
        className="dashboard-action-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dashboard-action-title"
      >
        <div className="dashboard-action-header">
          <div className="dashboard-action-heading-icon">
            {isUpload ? <FileUp size={20} /> : <Link2 size={20} />}
          </div>
          <div>
            <h2 id="dashboard-action-title">{isUpload ? 'Upload a file' : 'Create a route'}</h2>
            <p>{isUpload ? 'Add a file to your DropRoute workspace.' : 'Create a secure delivery link for one of your files.'}</p>
          </div>
          <button
            className="dashboard-action-close"
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            disabled={isSubmitting}
          >
            <X size={19} />
          </button>
        </div>

        {successMessage ? (
          <div className="dashboard-action-success">
            <span className="dashboard-action-success-icon"><Check size={22} /></span>
            <h3>{isUpload ? 'Upload complete' : 'Route created'}</h3>
            <p>{successMessage}</p>

            {createdRouteLink && (
              <div className="dashboard-created-link">
                <input aria-label="Created secure route link" readOnly value={createdRouteLink} />
                <button type="button" onClick={() => void copyCreatedLink()}>
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}

            <button className="dashboard-action-primary" type="button" onClick={onClose}>
              Done
            </button>
          </div>
        ) : isUpload ? (
          <form onSubmit={(event) => void handleUpload(event)} className="dashboard-action-form">
            <label className="dashboard-action-field-label" htmlFor="droproute-file-input">Choose file</label>
            <label
              className={`dashboard-upload-dropzone ${selectedFile ? 'has-file' : ''} ${isDragging ? 'is-dragging' : ''}`}
              htmlFor="droproute-file-input"
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <input
                id="droproute-file-input"
                type="file"
                onChange={handleFileChange}
                disabled={isSubmitting}
              />

              <span className="dashboard-upload-icon">
                <Upload size={23} />
              </span>

              {selectedFile ? (
                <>
                  <strong>{selectedFile.name}</strong>
                  <small>
                    {formatBytes(selectedFile.size)} · Click or drop another file to replace
                  </small>
                </>
              ) : (
                <>
                  <strong>
                    {isDragging ? 'Drop your file here' : 'Drag and drop your file here'}
                  </strong>
                  <small>Or click to browse files · Maximum size 500 MB</small>
                </>
              )}
            </label>

            {isSubmitting && (
              <div className="dashboard-upload-progress">
                <div className="dashboard-upload-progress-label">
                  <span>Uploading...</span><strong>{uploadProgress}%</strong>
                </div>
                <div className="dashboard-upload-progress-track">
                  <span style={{ width: `${uploadProgress}%` }} />
                </div>
              </div>
            )}

            {error && <p className="dashboard-action-error" role="alert">{error}</p>}

            <div className="dashboard-action-footer">
              <button className="dashboard-action-secondary" type="button" onClick={onClose} disabled={isSubmitting}>Cancel</button>
              <button className="dashboard-action-primary" type="submit" disabled={!selectedFile || isSubmitting}>
                {isSubmitting ? <><LoaderCircle size={16} className="dashboard-action-spin" /> Uploading</> : <><Upload size={16} /> Upload file</>}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={(event) => void handleCreateRoute(event)} className="dashboard-action-form">
            <div className="dashboard-action-field">
              <label className="dashboard-action-field-label" htmlFor="route-file-select">File to share</label>
              <select
                id="route-file-select"
                value={selectedFileId}
                onChange={(event) => setSelectedFileId(event.target.value)}
                disabled={isLoadingFiles || isSubmitting || files.length === 0}
              >
                <option value="">{isLoadingFiles ? 'Loading your files...' : files.length === 0 ? 'No files available' : 'Select a file'}</option>
                {files.map((file) => (
                  <option key={file.id} value={file.id}>{file.originalName} ({formatBytes(file.size)})</option>
                ))}
              </select>
              {files.length === 0 && !isLoadingFiles && !error && (
                <small className="dashboard-action-hint">Upload a file first, then create a delivery route.</small>
              )}
            </div>

            <div className="dashboard-action-field">
              <label className="dashboard-action-field-label" htmlFor="route-expiry">Expiry date and time <span>Optional</span></label>
              <input
                id="route-expiry"
                type="datetime-local"
                value={expiresAt}
                onChange={(event) => setExpiresAt(event.target.value)}
                disabled={isSubmitting}
                min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)}
              />
              <small className="dashboard-action-hint">Leave empty if the link should not expire automatically.</small>
            </div>

            <div className="dashboard-action-field">
              <label className="dashboard-action-field-label" htmlFor="route-password">
                Password protection <span>Optional</span>
              </label>
              <input id="route-password" type="password" value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter a password (minimum 8 characters)" minLength={8}
                autoComplete="new-password" disabled={isSubmitting} />
              <small className="dashboard-action-hint">
                Recipients must enter this password before downloading.
              </small>
            </div>

            <div className="dashboard-action-field">
              <label className="dashboard-action-field-label" htmlFor="route-email">
                Email restriction <span>Optional</span>
              </label>
              <input id="route-email" type="email" value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com" autoComplete="off" disabled={isSubmitting} />
              <small className="dashboard-action-hint">
                Only the specified email address will be allowed to download.
              </small>
            </div>

            <div className="dashboard-action-field">
              <label className="dashboard-action-field-label" htmlFor="route-download-limit">
                Download limit <span>Optional</span>
              </label>
              <input id="route-download-limit" type="number" min="1" step="1"
                value={downloadLimit} onChange={(event) => setDownloadLimit(event.target.value)}
                placeholder="e.g. 5" disabled={isSubmitting} />
              <small className="dashboard-action-hint">
                Set the maximum number of permitted downloads.
              </small>
            </div>

            {error && <p className="dashboard-action-error" role="alert">{error}</p>}

            <div className="dashboard-action-footer">
              <button className="dashboard-action-secondary" type="button" onClick={onClose} disabled={isSubmitting}>Cancel</button>
              <button className="dashboard-action-primary" type="submit" disabled={!selectedFileId || isLoadingFiles || isSubmitting}>
                {isSubmitting ? <><LoaderCircle size={16} className="dashboard-action-spin" /> Creating</> : <><Link2 size={16} /> Create route</>}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}

export default DashboardActionModal
