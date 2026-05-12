import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { login, register } from '../api/authApi'
import { setAuthToken } from '../api/reservationsApi'

/**
 * Página de Login / Cadastro.
 *
 * - Alterna entre os formulários via abas.
 * - Após login bem-sucedido: armazena o JWT e redireciona para /reservations.
 * - Após cadastro bem-sucedido: volta automaticamente para o login.
 */
export function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const { login: authLogin } = useAuth()
  const navigate = useNavigate()

  const resetForm = () => {
    setEmail('')
    setPassword('')
    setError('')
    setSuccess('')
  }

  const switchMode = (next: 'login' | 'register') => {
    resetForm()
    setMode(next)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      if (mode === 'login') {
        const tokens = await login(email, password)
        authLogin(tokens)
        // Configura o token nas chamadas ao Reservations Service
        setAuthToken(tokens.accessToken)
        navigate('/reservations', { replace: true })
      } else {
        await register(email, password)
        setSuccess('Conta criada com sucesso! Faça login.')
        switchMode('login')
      }
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string } } }
      setError(axiosError.response?.data?.message ?? 'Ocorreu um erro. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-yellow-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg overflow-hidden">
        {/* Header */}
        <div className="bg-yellow-400 px-8 py-6 text-center">
          <div className="text-4xl mb-1">🍌</div>
          <h1 className="text-2xl font-bold text-yellow-900">Banana Ltda.</h1>
          <p className="text-yellow-800 text-sm mt-1">Sistema de Reservas de Salas</p>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          {(['login', 'register'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => switchMode(tab)}
              className={`flex-1 py-3 text-sm font-medium transition-colors ${
                mode === tab
                  ? 'border-b-2 border-yellow-500 text-yellow-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab === 'login' ? 'Entrar' : 'Criar Conta'}
            </button>
          ))}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-8 py-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded text-sm">
              {success}
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@banana.com"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              Senha
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 text-yellow-900 font-semibold py-2.5 rounded-lg transition-colors text-sm"
          >
            {loading ? 'Aguarde...' : mode === 'login' ? 'Entrar' : 'Criar Conta'}
          </button>
        </form>
      </div>
    </div>
  )
}
