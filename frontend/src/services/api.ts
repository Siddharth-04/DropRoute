import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

// Authenticated API for the DropRoute application.
api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem('authToken') ||
      sessionStorage.getItem('authToken')

    if (token) {
      config.headers.set('Authorization', token)
    }

    return config
  },
  (error) => Promise.reject(error)
)

// Public API for shared-file previews and downloads.
// No JWT or login dependency.
export const publicApi = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

export default api
