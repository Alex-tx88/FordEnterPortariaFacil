
import { createContext, useContext, useState } from 'react'
import { apiRequest } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('portaria_usuario')) || null
    } catch {
      return null
    }
  })

  const [token, setToken] = useState(
    () => localStorage.getItem('portaria_token'),
  )

  async function login(email, senha) {
    const resultado = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, senha }),
    })

    localStorage.setItem('portaria_token', resultado.token)
    localStorage.setItem('portaria_usuario', JSON.stringify(resultado.usuario))

    setToken(resultado.token)
    setUsuario(resultado.usuario)

    return resultado.usuario
  }

  async function cadastrar(dados) {
    return await apiRequest('/auth/cadastro', {
      method: 'POST',
      body: JSON.stringify(dados),
    })
  }

  function logout() {
    localStorage.removeItem('portaria_token')
    localStorage.removeItem('portaria_usuario')
    setToken(null)
    setUsuario(null)
  }

  return (
    <AuthContext.Provider
      value={{
        usuario,
        token,
        autenticado: Boolean(token && usuario),
        login,
        cadastrar,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider.')
  }

  return context
}
