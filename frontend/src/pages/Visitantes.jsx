
import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  Plus,
  Users,
  Clock,
  CheckCircle2,
  LogIn,
  LogOut,
  X,
  UserRound,
  Building2,
  CalendarDays,
  RefreshCw,
} from 'lucide-react'
import { apiRequest } from '../services/api'
import { useAuth } from '../context/AuthContext'

function formatarData(data) {
  if (!data) return '—'

  return new Date(data).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

export default function Visitantes() {
  const { usuario } = useAuth()
  const ehOperador = ['PortariaSindico', 'Portaria', 'Funcionario'].includes(usuario?.perfil)

  const [visitantes, setVisitantes] = useState([])
  const [unidades, setUnidades] = useState([])
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('Todos')
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [modalAberto, setModalAberto] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  const [formulario, setFormulario] = useState({
    unidadeId: '',
    nome: '',
    documento: '',
    tipo: 'Visitante',
    observacao: '',
  })

  async function carregarDados() {
    setCarregando(true)
    setErro('')

    try {
      const requisicoes = [apiRequest('/Visitantes')]

      if (ehOperador) {
        requisicoes.push(apiRequest('/Unidades'))
      }

      const resultados = await Promise.all(requisicoes)

      setVisitantes(Array.isArray(resultados[0]) ? resultados[0] : [])
      if (ehOperador) {
        setUnidades(Array.isArray(resultados[1]) ? resultados[1] : [])
      }
    } catch (error) {
      setErro(error.message || 'Não foi possível carregar os visitantes.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarDados()
  }, [])

  const visitantesFiltrados = useMemo(() => {
    return visitantes.filter((item) => {
      const termo = busca.toLowerCase()

      const correspondeBusca =
        item.nome?.toLowerCase().includes(termo) ||
        item.unidade?.toLowerCase().includes(termo) ||
        item.documento?.toLowerCase().includes(termo) ||
        item.cadastradoPorNome?.toLowerCase().includes(termo)

      const correspondeFiltro =
        filtro === 'Todos' || item.status === filtro

      return correspondeBusca && correspondeFiltro
    })
  }, [visitantes, busca, filtro])

  const aguardando = visitantes.filter(
    (item) => item.status === 'Aguardando',
  ).length

  const dentro = visitantes.filter(
    (item) => item.status === 'Dentro',
  ).length

  const finalizados = visitantes.filter(
    (item) => item.status === 'Finalizado',
  ).length

  function abrirModal() {
    setFormulario({
      unidadeId: '',
      nome: '',
      documento: '',
      tipo: 'Visitante',
      observacao: '',
    })
    setErro('')
    setSucesso('')
    setModalAberto(true)
  }

  async function cadastrarVisitante(event) {
    event.preventDefault()
    setErro('')
    setSucesso('')

    if (ehOperador && !formulario.unidadeId) {
      setErro('Selecione a unidade do visitante.')
      return
    }

    setSalvando(true)

    try {
      const dados = {
        nome: formulario.nome.trim(),
        documento: formulario.documento.trim() || null,
        tipo: formulario.tipo,
        observacao: formulario.observacao.trim() || null,
      }

      if (ehOperador) {
        dados.unidadeId = Number(formulario.unidadeId)
      }

      await apiRequest('/Visitantes', {
        method: 'POST',
        body: JSON.stringify(dados),
      })

      setModalAberto(false)
      setSucesso('Visitante cadastrado com sucesso.')
      await carregarDados()
    } catch (error) {
      setErro(error.message || 'Não foi possível cadastrar o visitante.')
    } finally {
      setSalvando(false)
    }
  }

  async function executarAcao(id, acao, mensagem) {
    setErro('')
    setSucesso('')

    try {
      await apiRequest(`/Visitantes/${id}/${acao}`, {
        method: 'PUT',
      })

      setSucesso(mensagem)
      await carregarDados()
    } catch (error) {
      setErro(error.message || 'Não foi possível realizar a operação.')
    }
  }

  function statusClass(status) {
    const classes = {
      Aguardando: 'visitor-status waiting',
      Dentro: 'visitor-status inside',
      Finalizado: 'visitor-status finished',
      Cancelado: 'visitor-status cancelled',
    }

    return classes[status] || 'visitor-status'
  }

  return (
    <section className="visitors-page">
      <div className="visitors-header">
        <div>
          <span className="visitors-eyebrow">CONTROLE DE ACESSO</span>
          <h1>Visitantes</h1>
          <p>
            {ehOperador
              ? 'Gerencie os visitantes e acompanhe a movimentação do condomínio.'
              : 'Consulte os visitantes associados à sua unidade.'}
          </p>
        </div>

        <div className="visitors-header-actions">
          <button
            className="visitors-refresh"
            onClick={carregarDados}
            disabled={carregando}
            title="Atualizar lista"
          >
            <RefreshCw size={17} />
          </button>

          {ehOperador && (
            <button className="visitors-primary-button" onClick={abrirModal}>
              <Plus size={18} /> Novo cadastro
            </button>
          )}
        </div>
      </div>

      {erro && (
        <div className="visitors-alert error">
          {erro}
          <button onClick={() => setErro('')}><X size={16} /></button>
        </div>
      )}

      {sucesso && (
        <div className="visitors-alert success">
          {sucesso}
          <button onClick={() => setSucesso('')}><X size={16} /></button>
        </div>
      )}

      <div className="visitors-stats">
        <article className="visitor-stat-card">
          <div className="visitor-stat-icon blue"><Users size={21} /></div>
          <div>
            <span>Total de cadastros</span>
            <strong>{visitantes.length}</strong>
          </div>
        </article>

        <article className="visitor-stat-card">
          <div className="visitor-stat-icon orange"><Clock size={21} /></div>
          <div>
            <span>Aguardando entrada</span>
            <strong>{aguardando}</strong>
          </div>
        </article>

        <article className="visitor-stat-card">
          <div className="visitor-stat-icon green"><LogIn size={21} /></div>
          <div>
            <span>No condomínio</span>
            <strong>{dentro}</strong>
          </div>
        </article>

        <article className="visitor-stat-card">
          <div className="visitor-stat-icon purple"><CheckCircle2 size={21} /></div>
          <div>
            <span>Finalizados</span>
            <strong>{finalizados}</strong>
          </div>
        </article>
      </div>

      <div className="visitors-content">
        <div className="visitors-toolbar">
          <div className="visitors-search">
            <Search size={18} />
            <input
              type="search"
              placeholder="Buscar por nome, unidade ou documento..."
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
            />
          </div>

          <select
            value={filtro}
            onChange={(event) => setFiltro(event.target.value)}
            aria-label="Filtrar por status"
          >
            <option value="Todos">Todos os status</option>
            <option value="Aguardando">Aguardando</option>
            <option value="Dentro">Dentro</option>
            <option value="Finalizado">Finalizado</option>
            <option value="Cancelado">Cancelado</option>
          </select>
        </div>

        {carregando ? (
          <div className="visitors-empty">
            <RefreshCw className="visitors-loading-icon" size={26} />
            <p>Carregando visitantes...</p>
          </div>
        ) : visitantesFiltrados.length === 0 ? (
          <div className="visitors-empty">
            <Users size={36} />
            <strong>Nenhum visitante encontrado</strong>
            <p>Não há cadastros correspondentes à sua pesquisa.</p>
          </div>
        ) : (
          <div className="visitors-table-wrapper">
            <table className="visitors-table">
              <thead>
                <tr>
                  <th>Visitante</th>
                  <th>Unidade</th>
                  <th>Tipo</th>
                  <th>Cadastro</th>
                  <th>Status</th>
                  <th>Movimentação</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>
                {visitantesFiltrados.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Visitante">
                      <div className="visitor-person">
                        <div className="visitor-avatar">
                          <UserRound size={18} />
                        </div>
                        <div>
                          <strong>{item.nome}</strong>
                          <span>{item.documento || 'Documento não informado'}</span>
                        </div>
                      </div>
                    </td>

                    <td data-label="Unidade">
                      <span className="visitor-unit">
                        <Building2 size={15} />
                        {item.unidade || '—'}
                      </span>
                    </td>

                    <td data-label="Tipo">{item.tipo}</td>

                    <td data-label="Cadastro">
                      <span className="visitor-date">
                        <CalendarDays size={14} />
                        {formatarData(item.criadoEm)}
                      </span>
                    </td>

                    <td data-label="Status">
                      <span className={statusClass(item.status)}>
                        {item.status}
                      </span>
                    </td>

                    <td data-label="Movimentação">
                      <div className="visitor-movement">
                        <span>Entrada: {formatarData(item.entradaEm)}</span>
                        <span>Saída: {formatarData(item.saidaEm)}</span>
                      </div>
                    </td>

                    <td data-label="Ações">
                      <div className="visitor-actions">
                        {ehOperador && item.status === 'Aguardando' && (
                          <button
                            className="visitor-action-button entry"
                            title="Registrar entrada"
                            onClick={() =>
                              executarAcao(
                                item.id,
                                'entrada',
                                'Entrada registrada com sucesso.',
                              )
                            }
                          >
                            <LogIn size={16} />
                          </button>
                        )}

                        {ehOperador && item.status === 'Dentro' && (
                          <button
                            className="visitor-action-button exit"
                            title="Registrar saída"
                            onClick={() =>
                              executarAcao(
                                item.id,
                                'saida',
                                'Saída registrada com sucesso.',
                              )
                            }
                          >
                            <LogOut size={16} />
                          </button>
                        )}

                        {(!ehOperador || (item.status !== 'Aguardando' && item.status !== 'Dentro')) && (
                          <span className="visitor-no-action">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalAberto && (
        <div className="visitors-modal-overlay" onClick={() => setModalAberto(false)}>
          <div className="visitors-modal" onClick={(event) => event.stopPropagation()}>
            <div className="visitors-modal-header">
              <div>
                <span className="visitors-eyebrow">NOVO REGISTRO</span>
                <h2>Cadastrar visitante</h2>
                <p>Preencha os dados para liberar o cadastro de acesso.</p>
              </div>

              <button
                className="visitors-close"
                onClick={() => setModalAberto(false)}
                type="button"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={cadastrarVisitante}>
              {ehOperador && (
                <label>
                  Unidade de destino *
                  <select
                    required
                    value={formulario.unidadeId}
                    onChange={(event) =>
                      setFormulario({ ...formulario, unidadeId: event.target.value })
                    }
                  >
                    <option value="">Selecione uma unidade</option>
                    {unidades.filter((unidade) => unidade.ativa).map((unidade) => (
                      <option key={unidade.id} value={unidade.id}>
                        {unidade.identificacao}
                        {unidade.bloco ? ` - ${unidade.bloco}` : ''}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label>
                Nome completo *
                <input
                  required
                  minLength={3}
                  maxLength={120}
                  value={formulario.nome}
                  onChange={(event) =>
                    setFormulario({ ...formulario, nome: event.target.value })
                  }
                  placeholder="Nome do visitante"
                />
              </label>

              <label>
                Documento
                <input
                  maxLength={30}
                  value={formulario.documento}
                  onChange={(event) =>
                    setFormulario({ ...formulario, documento: event.target.value })
                  }
                  placeholder="CPF ou outro documento"
                />
              </label>

              <label>
                Tipo de acesso *
                <select
                  required
                  value={formulario.tipo}
                  onChange={(event) =>
                    setFormulario({ ...formulario, tipo: event.target.value })
                  }
                >
                  <option value="Visitante">Visitante</option>
                  <option value="Prestador">Prestador de serviço</option>
                </select>
              </label>

              <label>
                Observações
                <textarea
                  rows={3}
                  value={formulario.observacao}
                  onChange={(event) =>
                    setFormulario({ ...formulario, observacao: event.target.value })
                  }
                  placeholder="Informações adicionais (opcional)"
                />
              </label>

              {erro && <div className="visitors-alert error">{erro}</div>}

              <div className="visitors-modal-actions">
                <button
                  type="button"
                  className="visitors-secondary-button"
                  onClick={() => setModalAberto(false)}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="visitors-primary-button"
                  disabled={salvando}
                >
                  {salvando ? 'Salvando...' : 'Cadastrar visitante'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}

