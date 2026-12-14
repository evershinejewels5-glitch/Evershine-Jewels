import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { adminApi } from '../services/jewelleryService'

const AuthContext = createContext({
  admin: null,
  loading: true,
  isAuthenticated: false,
  login: async () => {},
  logout: async () => {},
  checkSession: async () => {},
  updateAdmin: () => {},
})

export function AuthProvider({ children }) {
  const { pathname } = useLocation()
  const isAdminRoute = pathname.startsWith('/admin') || pathname === '/login'
  const [admin, setAdmin] = useState(null)
  const [checked, setChecked] = useState(false)
  const [loading, setLoading] = useState(isAdminRoute)

  const checkSession = useCallback(async () => {
    setLoading(true)
    try {
      const profile = await adminApi.getMe()
      setAdmin(profile)
      return profile
    } catch {
      setAdmin(null)
      return null
    } finally {
      setChecked(true)
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isAdminRoute && !checked) {
      checkSession()
    } else if (!isAdminRoute && !checked) {
      setLoading(false)
    }
  }, [isAdminRoute, checked, checkSession])

  const login = useCallback(async (email, password) => {
    const result = await adminApi.login({ email, password })
    setAdmin(result.admin)
    setChecked(true)
    return result.admin
  }, [])

  const logout = useCallback(async () => {
    try {
      await adminApi.logout()
    } finally {
      setAdmin(null)
      setChecked(true)
    }
  }, [])

  const updateAdmin = useCallback((nextAdmin) => {
    setAdmin(nextAdmin)
    setChecked(true)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        admin,
        loading: isAdminRoute && !checked ? true : loading,
        isAuthenticated: Boolean(admin),
        login,
        logout,
        checkSession,
        updateAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
