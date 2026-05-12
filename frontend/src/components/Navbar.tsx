import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/**
 * Barra de navegação superior.
 * Exibe o e-mail do usuário logado e um botão de logout.
 */
export function Navbar() {
  const { tokens, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <nav className="bg-yellow-400 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        {/* Logo / título */}
        <span className="text-xl font-bold text-yellow-900 tracking-wide">
          🍌 Banana Ltda. — Reservas
        </span>

        {/* Informações do usuário */}
        <div className="flex items-center gap-4">
          {tokens && (
            <span className="text-sm text-yellow-900 font-medium hidden sm:block">
              {tokens.email}
            </span>
          )}
          <button
            onClick={handleLogout}
            className="bg-yellow-700 hover:bg-yellow-800 text-white text-sm px-3 py-1.5 rounded transition-colors"
          >
            Sair
          </button>
        </div>
      </div>
    </nav>
  )
}
