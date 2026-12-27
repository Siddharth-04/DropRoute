import { useEffect, useState } from 'react'
import { FileText, Search } from 'lucide-react'
import api from '../services/api'
import './MyFiles.css'

interface FileRecord {
  id: string
  originalName: string
  size: number
  contentType: string
  checksum: string
  createdAt: string
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes'

  const units = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const index = Math.floor(Math.log(bytes) / Math.log(1024))

  return `${(bytes / Math.pow(1024, index)).toFixed(1)} ${units[index]}`
}

function formatDate(date: string): string {
  const parsed = new Date(date)

  if (Number.isNaN(parsed.getTime())) return '—'

  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function getExtension(name: string): string {
  const extension = name.split('.').pop()
  return extension ? extension.toUpperCase().slice(0, 5) : 'FILE'
}

function MyFiles() {
  const [files, setFiles] = useState<FileRecord[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const fetchFiles = async () => {
      try {
        const response = await api.get<FileRecord[]>('/api/v1/files')

        if (isMounted) {
          setFiles(response.data)
          setError('')
        }
      } catch {
        if (isMounted) {
          setError('Unable to load your files. Please try again.')
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void fetchFiles()

    return () => {
      isMounted = false
    }
  }, [])

  const filteredFiles = files.filter((file) =>
    file.originalName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <section className="my-files-page">
      <div className="my-files-heading">
        <div>
          <h2>Your files</h2>
          <p>Manage all the files uploaded to your workspace.</p>
        </div>

        <div className="my-files-count">
          <FileText size={17} />
          <span>{isLoading ? 'Loading...' : `${files.length} files`}</span>
        </div>
      </div>

      <div className="my-files-search">
        <Search size={17} />
        <input
          type="search"
          placeholder="Search your files..."
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
        />
      </div>

      {error && (
        <div className="my-files-error" role="alert">
          {error}
        </div>
      )}

      <div className="dashboard-panel files-panel my-files-panel">
        <div className="panel-heading">
          <div>
            <h3>All files</h3>
            <p>Your uploaded files and their details</p>
          </div>
        </div>

        <div className="files-table-wrapper">
          <table className="files-table">
            <thead>
              <tr>
                <th>FILE NAME</th>
                <th>SIZE</th>
                <th>UPLOADED</th>
                <th>TYPE</th>
              </tr>
            </thead>

            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={4} className="empty-files">
                    Loading your files...
                  </td>
                </tr>
              )}

              {!isLoading &&
                !error &&
                filteredFiles.map((file) => {
                  const extension = getExtension(file.originalName)

                  return (
                    <tr key={file.id}>
                      <td>
                        <div className="file-cell">
                          <div className="file-type-icon doc">
                            {extension}
                          </div>
                          <strong>{file.originalName}</strong>
                        </div>
                      </td>

                      <td>{formatBytes(file.size)}</td>
                      <td>{formatDate(file.createdAt)}</td>

                      <td>
                        <span className="file-status active">
                          {extension}
                        </span>
                      </td>
                    </tr>
                  )
                })}

              {!isLoading && !error && filteredFiles.length === 0 && (
                <tr>
                  <td colSpan={4} className="empty-files">
                    {searchQuery
                      ? 'No files match your search.'
                      : 'You have not uploaded any files yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

export default MyFiles
