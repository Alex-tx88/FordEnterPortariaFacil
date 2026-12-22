import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Building2,
  Users,
  Megaphone,
  Package,
  CalendarDays,
  UserRound,
  ClipboardList,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Bell,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const menus = {
  PortariaSindico: [
    { label: 'Visão geral', path: '/sindico', icon: LayoutDashboard },
    { label: 'Unidades', path: '/sindico/unidades', icon: Building2 },
    { label: 'Moradores', path: '/sindico/moradores', icon: Users },
    { label: 'Funcionários', path: '/sindico/funcionarios', icon: UserRound },
    { label: 'Avisos', path: '/sindico/avisos', icon: Megaphone },
    { label: 'Encomendas', path: '/sindico/encomendas', icon: Package },
    { label: 'Visitantes', path: '/sindico/visitantes', icon: UserRound },
    { label: 'Reservas', path: '/sindico/reservas', icon: CalendarDays },
    { label: 'Auditoria', path: '/sindico/auditoria', icon: ClipboardList },
  ],
  Portaria: [
    { label: 'Visão geral', path: '/portaria', icon: LayoutDashboard },
    { label: 'Avisos', path: '/portaria/avisos', icon: Megaphone },
    { label: 'Encomendas', path: '/portaria/encomendas', icon: Package },
    { label: 'Visitantes', path: '/portaria/visitantes', icon: UserRound },
  ],
  Morador: [
    { label: 'Visão geral', path: '/morador', icon: LayoutDashboard },
    { label: 'Avisos', path: '/morador/avisos', icon: Megaphone },
    { label: 'Encomendas', path: '/morador/encomendas', icon: Package },
    { label: 'Visitantes', path: '/morador/visitantes', icon: UserRound },
    { label: 'Reservas', path: '/morador/reservas', icon: CalendarDays },
  ],
}

const titulos = {
  '/sindico': 'Visão geral',
  '/morador': 'Visão geral',
  '/portaria': 'Visão geral',
}

export default function AppLayout() {
  const { usuario, logout } = useAuth()
  const [menuAberto, setMenuAberto] = useState(false)
  const [menuAnimado, setMenuAnimado] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    setMenuAberto(false)
    setMenuAnimado(false)
  }, [location.pathname])

  useEffect(() => {
    if (!menuAberto) return undefined

    const fecharComEscape = (event) => {
      if (event.key === 'Escape') {
        setMenuAnimado(true)
        setMenuAberto(false)
      }
    }

    document.addEventListener('keydown', fecharComEscape)
    return () => document.removeEventListener('keydown', fecharComEscape)
  }, [menuAberto])

  useEffect(() => {
    const mediaDesktop = window.matchMedia('(min-width: 901px)')
    const fecharMenuNoDesktop = (event) => {
      if (event.matches) {
        setMenuAnimado(false)
        setMenuAberto(false)
      }
    }

    mediaDesktop.addEventListener('change', fecharMenuNoDesktop)
    return () => mediaDesktop.removeEventListener('change', fecharMenuNoDesktop)
  }, [])

  function abrirMenu() {
    setMenuAnimado(true)
    setMenuAberto(true)
  }

  function fecharMenu() {
    setMenuAnimado(true)
    setMenuAberto(false)
  }

  useEffect(() => {
    if (!menuAberto) return undefined

    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = anterior
    }
  }, [menuAberto])

  const perfil = usuario?.perfil
  const menu = menus[perfil === 'Funcionario' ? 'Portaria' : perfil] || []
  const nomePerfil = perfil === 'Portaria' || perfil === 'Funcionario'
    ? 'Portaria'
    : perfil === 'PortariaSindico'
      ? 'Síndico'
      : 'Morador'
  const titulo =
    titulos[location.pathname] ||
    menu.find((item) => item.path === location.pathname)?.label ||
    'PortariaFácil'

  function sair() {
    logout()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      {menuAberto && (
        <button
          className="sidebar-overlay"
          aria-label="Fechar menu"
          onClick={fecharMenu}
        />
      )}

      <aside
        id="app-sidebar"
        className={`app-sidebar ${menuAberto ? 'sidebar-open' : ''} ${menuAnimado ? 'sidebar-animated' : ''}`}
      >
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">
            <ShieldCheck size={24} />
          </div>
          <div className="sidebar-brand-text">
            <strong>PortariaFácil</strong>
            <span>Gestão condominial</span>
          </div>
          <button
            className="sidebar-close"
            onClick={fecharMenu}
            aria-label="Fechar menu"
          >
            <X size={21} />
          </button>
        </div>

        <div className="sidebar-section-label">MENU PRINCIPAL</div>

        <nav className="sidebar-nav">
          {menu.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end
              onClick={fecharMenu}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
              }
            >
              <Icon size={19} strokeWidth={1.9} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">
              {usuario?.nome?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="sidebar-user-info">
              <strong>{usuario?.nome || 'Usuário'}</strong>
              <span>{nomePerfil}</span>
            </div>
          </div>

          <button className="sidebar-logout" onClick={sair}>
            <LogOut size={18} />
            <span>Sair da conta</span>
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-header">
          <button
            className="mobile-menu-button"
            onClick={abrirMenu}
            aria-label="Abrir menu"
            aria-expanded={menuAberto}
            aria-controls="app-sidebar"
          >
            <Menu size={23} />
          </button>

          <div className="header-title">
            <span>PORTARIAFÁCIL</span>
            <h1>{titulo}</h1>
          </div>

          <div className="header-user">
            <div className="header-user-text">
              <strong>{usuario?.nome}</strong>
              <span>{nomePerfil}</span>
            </div>
            <div className="header-avatar">
              {usuario?.nome?.charAt(0)?.toUpperCase() || 'U'}
            </div>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
