import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import AppLayout from './components/AppLayout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import './App.css'
import './Authenticated.css'
import Unidades from './pages/Unidades'
import Visitantes from './pages/Visitantes'
import Moradores from './pages/Moradores'
import Avisos from './pages/Avisos'
import Encomendas from './pages/Encomendas'
import Reservas from './pages/Reservas'
import Auditoria from './pages/Auditoria'
import Privacidade from './pages/Privacidade'
import Funcionarios from './pages/Funcionarios'


function Inicio() {
  const { usuario } = useAuth()

  return (
    <Navigate
      to={usuario?.perfil === 'PortariaSindico' ? '/sindico' : ['Portaria', 'Funcionario'].includes(usuario?.perfil) ? '/portaria' : '/morador'}
      replace
    />
  )
}

function RedirecionarRotaLegadaPortaria() {
  const location = useLocation()
  const destino = location.pathname.replace(/^\/funcionario(?=\/|$)/, '/portaria')

  return <Navigate to={`${destino}${location.search}${location.hash}`} replace />
}

function ModuloEmConstrucao() {
  const location = useLocation()
  const nome = location.pathname.split('/').filter(Boolean).pop()

  const nomes = {
    unidades: 'Unidades',
    moradores: 'Moradores',
    avisos: 'Avisos',
    encomendas: 'Encomendas',
    visitantes: 'Visitantes',
    reservas: 'Reservas',
    auditoria: 'Auditoria',
  }

  return (
    <section className="module-placeholder">
      <div className="module-placeholder-icon">↗</div>
      <span>MÓDULO DO SISTEMA</span>
      <h2>{nomes[nome] || 'Módulo'}</h2>
      <p>
        Esta tela será conectada à API para carregar e gerenciar os dados reais
        do condomínio.
      </p>
    </section>
  )
}

function RotasProtegidas() {
  return (
    <Routes>
       <Route path="/privacidade" element={<Privacidade />} />
      <Route path="/login" element={<Login />} />
      <Route path="/redefinir-senha" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/inicio" element={<Inicio />} />
      </Route>

      <Route element={<ProtectedRoute perfil="PortariaSindico" />}>
        <Route path="/sindico" element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="unidades" element={<Unidades />} />
          <Route path="moradores" element={<Moradores />} />
          <Route path="funcionarios" element={<Funcionarios />} />
          <Route path="avisos" element={<Avisos />} />
          <Route path="encomendas" element={<Encomendas />} />
          <Route path="visitantes" element={<Visitantes />} />
          <Route path="reservas" element={<Reservas />} />
          <Route path="auditoria" element={<Auditoria />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute perfil="Morador" />}>
        <Route path="/morador" element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="avisos" element={<Avisos />} />
          <Route path="encomendas" element={<Encomendas />} />
          <Route path="visitantes" element={<Visitantes />} />
          <Route path="reservas" element={<Reservas />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute perfil={['Portaria', 'Funcionario']} />}>
        <Route path="/portaria" element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="avisos" element={<Avisos />} />
          <Route path="encomendas" element={<Encomendas />} />
          <Route path="visitantes" element={<Visitantes />} />
        </Route>
        <Route path="/funcionario/*" element={<RedirecionarRotaLegadaPortaria />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <RotasProtegidas />
      </AuthProvider>
    </BrowserRouter>
  )
}
