import { Link } from 'react-router-dom'
import {
  Building2,
  Users,
  Megaphone,
  Package,
  CalendarDays,
  UserRound,
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const atalhosSindico = [
  {
    titulo: 'Unidades',
    descricao: 'Gerencie as unidades do condomínio.',
    caminho: '/sindico/unidades',
    icon: Building2,
  },
  {
    titulo: 'Moradores',
    descricao: 'Consulte e cadastre moradores.',
    caminho: '/sindico/moradores',
    icon: Users,
  },
  {
    titulo: 'Avisos',
    descricao: 'Publique comunicados importantes.',
    caminho: '/sindico/avisos',
    icon: Megaphone,
  },
  {
    titulo: 'Encomendas',
    descricao: 'Acompanhe entregas recebidas.',
    caminho: '/sindico/encomendas',
    icon: Package,
  },
  {
    titulo: 'Visitantes',
    descricao: 'Controle entradas e saídas.',
    caminho: '/sindico/visitantes',
    icon: UserRound,
  },
  {
    titulo: 'Reservas',
    descricao: 'Gerencie solicitações de espaços.',
    caminho: '/sindico/reservas',
    icon: CalendarDays,
  },
]

const atalhosMorador = [
  {
    titulo: 'Avisos',
    descricao: 'Veja os comunicados do condomínio.',
    caminho: '/morador/avisos',
    icon: Megaphone,
  },
  {
    titulo: 'Encomendas',
    descricao: 'Consulte suas encomendas recebidas.',
    caminho: '/morador/encomendas',
    icon: Package,
  },
  {
    titulo: 'Visitantes',
    descricao: 'Consulte visitantes associados à sua unidade.',
    caminho: '/morador/visitantes',
    icon: UserRound,
  },
  {
    titulo: 'Reservas',
    descricao: 'Solicite a reserva de espaços.',
    caminho: '/morador/reservas',
    icon: CalendarDays,
  },
]

const atalhosPortaria = [
  {
    titulo: 'Avisos',
    descricao: 'Publique comunicados para os moradores.',
    caminho: '/portaria/avisos',
    icon: Megaphone,
  },
  {
    titulo: 'Encomendas',
    descricao: 'Registre entregas e acompanhe retiradas.',
    caminho: '/portaria/encomendas',
    icon: Package,
  },
  {
    titulo: 'Visitantes',
    descricao: 'Cadastre visitantes e registre entradas e saídas.',
    caminho: '/portaria/visitantes',
    icon: UserRound,
  },
]

export default function Dashboard() {
  const { usuario } = useAuth()
  const isSindico = usuario?.perfil === 'PortariaSindico'
  const isPortaria = ['Portaria', 'Funcionario'].includes(usuario?.perfil)
  const atalhos = isSindico
    ? atalhosSindico
    : isPortaria
      ? atalhosPortaria
      : atalhosMorador

  return (
    <div className="dashboard">
      <section className="welcome-banner">
        <div className="welcome-content">
          <span className="welcome-label">
            <ShieldCheck size={15} />
            AMBIENTE DO CONDOMÍNIO
          </span>
          <h2>Olá, {usuario?.nome?.split(' ')[0]}!</h2>
          <p>
            {isSindico
              ? 'Acesse as ferramentas para administrar seu condomínio.'
              : isPortaria
                ? 'Acesse os recursos operacionais da portaria.'
                : 'Acompanhe as informações e serviços do seu condomínio.'}
          </p>
        </div>
        <div className="welcome-decoration">
          <Building2 size={90} strokeWidth={1} />
        </div>
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h2>Acesso rápido</h2>
            <p>Selecione o módulo que deseja acessar.</p>
          </div>
        </div>

        <div className="shortcut-grid">
          {atalhos.map(({ titulo, descricao, caminho, icon: Icon }) => (
            <Link to={caminho} className="shortcut-card" key={caminho}>
              <div className="shortcut-icon">
                <Icon size={22} />
              </div>
              <div className="shortcut-text">
                <h3>{titulo}</h3>
                <p>{descricao}</p>
              </div>
              <ArrowUpRight className="shortcut-arrow" size={19} />
            </Link>
          ))}
        </div>
      </section>

      <section className="dashboard-note">
        <div className="dashboard-note-icon">
          <ShieldCheck size={21} />
        </div>
        <div>
          <strong>Bem-vindo ao PortariaFácil</strong>
          <p>
            Utilize o menu lateral para navegar. As informações dos módulos
            serão carregadas diretamente do sistema.
          </p>
        </div>
      </section>
    </div>
  )
}
