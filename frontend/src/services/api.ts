import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

// Attach JWT automatically to outgoing requests.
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

export default api
