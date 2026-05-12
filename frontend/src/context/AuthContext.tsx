import { createContext, useContext, useState, type ReactNode } from 'react'
import { type AuthTokens } from '../types'

interface AuthContextType {
  tokens: AuthTokens | null
  login: (tokens: AuthTokens) => void
  logout: () => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

const STORAGE_KEY = 'banana_auth_tokens'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [tokens, setTokens] = useState<AuthTokens | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      return stored ? (JSON.parse(stored) as AuthTokens) : null
    } catch {
      return null
    }
  })

  const login = (newTokens: AuthTokens) => {
    setTokens(newTokens)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newTokens))
  }

  const logout = () => {
    setTokens(null)
    localStorage.removeItem(STORAGE_KEY)
  }

  return (
    <AuthContext.Provider
      value={{ tokens, login, logout, isAuthenticated: !!tokens }}
    >
      {children}
    </AuthContext.Provider>
  )
}

/** Hook tipado para consumir o contexto de autenticação. */
export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>')
  return ctx
}
