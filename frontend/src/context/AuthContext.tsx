import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import axios from 'axios'
import api from '../services/api'

interface User {
  id: string
  fullName: string
  email: string
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  refreshUser: () => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const logout = useCallback(() => {
    localStorage.removeItem('authToken')
    sessionStorage.removeItem('authToken')
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    const token =
      localStorage.getItem('authToken') ||
      sessionStorage.getItem('authToken')

    if (!token) {
      setUser(null)
      return
    }

    try {
      const response = await api.get<User>('/api/v1/auth/me')
      setUser(response.data)
    } catch (error: unknown) {
      setUser(null)

      if (axios.isAxiosError(error) && error.response?.status === 401) {
        logout()
      }

      throw error
    }
  }, [logout])

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        await refreshUser()
      } catch {
        // Authentication could not be verified.
      } finally {
        setIsLoading(false)
      }
    }

    void initializeAuth()
  }, [refreshUser])

  const value: AuthContextType = {
    user,
    isAuthenticated: user !== null,
    isLoading,
    refreshUser,
    logout,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }

  return context
}
