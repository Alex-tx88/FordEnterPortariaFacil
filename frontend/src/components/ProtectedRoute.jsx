
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ perfil }) {
  const { autenticado, usuario } = useAuth()

  if (!autenticado) {
    return <Navigate to="/login" replace />
  }

  const perfisPermitidos = Array.isArray(perfil) ? perfil : [perfil]

  if (perfil && !perfisPermitidos.includes(usuario.perfil)) {
    return <Navigate to="/inicio" replace />
  }

  return <Outlet />
}
