import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Navbar } from './components/Navbar'
import { LoginPage } from './pages/LoginPage'
import { ReservationsPage } from './pages/ReservationsPage'
import { ReservationFormPage } from './pages/ReservationFormPage'

/**
 * Componente raiz — define o roteamento da aplicação.
 *
 * Rotas públicas:  /login
 * Rotas protegidas (requerem JWT): /reservations, /reservations/new, /reservations/:id/edit
 */
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Rota pública */}
          <Route path="/login" element={<LoginPage />} />

          {/* Rotas protegidas — envolvidas com Navbar */}
          <Route
            path="/reservations"
            element={
              <ProtectedRoute>
                <Navbar />
                <ReservationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reservations/new"
            element={
              <ProtectedRoute>
                <Navbar />
                <ReservationFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reservations/:id/edit"
            element={
              <ProtectedRoute>
                <Navbar />
                <ReservationFormPage />
              </ProtectedRoute>
            }
          />

          {/* Redireciona a raiz para /reservations */}
          <Route path="/" element={<Navigate to="/reservations" replace />} />

          {/* 404 — redireciona para /reservations */}
          <Route path="*" element={<Navigate to="/reservations" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
