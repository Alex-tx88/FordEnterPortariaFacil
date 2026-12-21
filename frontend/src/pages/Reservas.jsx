
import { useEffect, useMemo, useState } from 'react'
import {
  Search, Plus, CalendarDays, Clock, Users, CheckCircle2,
  XCircle, RefreshCw, X, Building2, UserRound, Trash2,
} from 'lucide-react'
import { apiRequest } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useConfirmDialog } from '../components/ConfirmDialog'

function formatarData(data) {
  if (!data) return '—'
  const [ano, mes, dia] = String(data).slice(0, 10).split('-')
  return `${dia}/${mes}/${ano}`
}

function formatarDataHora(data) {
  if (!data) return '—'
  return new Date(data).toLocaleString('pt-BR')
}

function nomeTurno(turno) {
  return { Manha: 'Manhã', Tarde: 'Tarde', Noite: 'Noite' }[turno] || turno
}

function statusInfo(status) {
  const mapa = {
    PendenteAprovacao: ['Pendente', 'pending'],
    Confirmada: ['Confirmada', 'confirmed'],
    Rejeitada: ['Rejeitada', 'rejected'],
    Cancelada: ['Cancelada', 'cancelled'],
  }
  return mapa[status] || [status || 'Indefinido', 'pending']
}

const espacoInicial = {
  nome: '',
  descricao: '',
  capacidade: '1',
  requerAprovacao: false,
  limiteReservasMes: '1',
  ativo: true,
}

export default function Reservas() {
  const { confirmar, dialog } = useConfirmDialog()
  const { usuario } = useAuth()
  const ehSindico = usuario?.perfil === 'PortariaSindico'

  const [reservas, setReservas] = useState([])
  const [espacos, setEspacos] = useState([])
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('Todos')
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [modalAberto, setModalAberto] = useState(false)
  const [modalEspacoAberto, setModalEspacoAberto] = useState(false)
  const [espacoEditando, setEspacoEditando] = useState(null)
  const [formEspaco, setFormEspaco] = useState(espacoInicial)
  const [turnosOcupados, setTurnosOcupados] = useState([])
  const [consultandoDisponibilidade, setConsultandoDisponibilidade] = useState(false)
  const [reservaSelecionada, setReservaSelecionada] = useState(null)
  const [decisao, setDecisao] = useState('')
  const [observacaoDecisao, setObservacaoDecisao] = useState('')
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  const [formulario, setFormulario] = useState({
    espacoId: '',
    dataReserva: '',
    turno: 'Manha',
    regrasAceitas: false,
    observacao: '',
    convidados: [],
  })

  async function carregarDados() {
    setCarregando(true)
    setErro('')

    try {
      const [listaReservas, listaEspacos] = await Promise.all([
        apiRequest('/Reservas'),
        apiRequest(ehSindico ? '/Reservas/espacos/administracao' : '/Reservas/espacos'),
      ])

      setReservas(Array.isArray(listaReservas) ? listaReservas : [])
      setEspacos(Array.isArray(listaEspacos) ? listaEspacos : [])
    } catch (error) {
      setErro(error.message || 'Não foi possível carregar as reservas.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarDados()
  }, [])

  useEffect(() => {
    if (!modalAberto || !formulario.espacoId || !formulario.dataReserva) {
      setTurnosOcupados([])
      setConsultandoDisponibilidade(false)
      return undefined
    }

    let ativo = true
    const parametros = new URLSearchParams({
      espacoId: formulario.espacoId,
      dataReserva: formulario.dataReserva,
    })
    setConsultandoDisponibilidade(true)
    setErro('')
    apiRequest(`/Reservas/disponibilidade?${parametros.toString()}`)
      .then((turnos) => {
        if (ativo) setTurnosOcupados(Array.isArray(turnos) ? turnos : [])
      })
      .catch((error) => {
        if (ativo) {
          setTurnosOcupados([])
          setErro(error.message || 'Não foi possível consultar os horários disponíveis.')
        }
      })
      .finally(() => {
        if (ativo) setConsultandoDisponibilidade(false)
      })

    return () => { ativo = false }
  }, [modalAberto, formulario.espacoId, formulario.dataReserva])

  const reservasFiltradas = useMemo(() => {
    return reservas.filter((item) => {
      const termo = busca.toLowerCase()
      const correspondeBusca =
        item.espaco?.toLowerCase().includes(termo) ||
        item.solicitante?.toLowerCase().includes(termo) ||
        item.unidade?.toLowerCase().includes(termo)

      const correspondeFiltro =
        filtro === 'Todos' || item.status === filtro

      return correspondeBusca && correspondeFiltro
    })
  }, [reservas, busca, filtro])

  const pendentes = reservas.filter(
    (item) => item.status === 'PendenteAprovacao',
  ).length

  const confirmadas = reservas.filter(
    (item) => item.status === 'Confirmada',
  ).length

  const rejeitadas = reservas.filter(
    (item) => item.status === 'Rejeitada',
  ).length

  function abrirModal() {
    setFormulario({
      espacoId: '',
      dataReserva: '',
      turno: 'Manha',
      regrasAceitas: false,
      observacao: '',
      convidados: [],
    })
    setErro('')
    setTurnosOcupados([])
    setModalAberto(true)
  }

  function abrirCadastroEspaco(espaco = null) {
    setEspacoEditando(espaco)
    setFormEspaco(espaco ? {
      nome: espaco.nome || '',
      descricao: espaco.descricao || '',
      capacidade: String(espaco.capacidade || 1),
      requerAprovacao: Boolean(espaco.requerAprovacao),
      limiteReservasMes: String(espaco.limiteReservasMes || 1),
      ativo: Boolean(espaco.ativo),
    } : espacoInicial)
    setErro('')
    setModalEspacoAberto(true)
  }

  async function salvarEspaco(event) {
    event.preventDefault()
    setErro('')
    setSalvando(true)

    const dados = {
      nome: formEspaco.nome.trim(),
      descricao: formEspaco.descricao.trim() || null,
      capacidade: Number(formEspaco.capacidade),
      requerAprovacao: formEspaco.requerAprovacao,
      limiteReservasMes: Number(formEspaco.limiteReservasMes),
      ativo: formEspaco.ativo,
    }

    try {
      await apiRequest(espacoEditando
        ? `/Reservas/espacos/${espacoEditando.id}`
        : '/Reservas/espacos', {
        method: espacoEditando ? 'PUT' : 'POST',
        body: JSON.stringify(dados),
      })
      setModalEspacoAberto(false)
      setEspacoEditando(null)
      setSucesso(espacoEditando ? 'Espaço atualizado com sucesso.' : 'Espaço cadastrado com sucesso.')
      await carregarDados()
    } catch (error) {
      setErro(error.message || 'Não foi possível salvar o espaço.')
    } finally {
      setSalvando(false)
    }
  }

  function atualizarFormulario(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  function adicionarConvidado() {
    setFormulario((atual) => ({
      ...atual,
      convidados: [...atual.convidados, ''],
    }))
  }

  function atualizarConvidado(indice, nome) {
    setFormulario((atual) => ({
      ...atual,
      convidados: atual.convidados.map((item, i) =>
        i === indice ? nome : item,
      ),
    }))
  }

  function removerConvidado(indice) {
    setFormulario((atual) => ({
      ...atual,
      convidados: atual.convidados.filter((_, i) => i !== indice),
    }))
  }

  const espacoSelecionado = espacos.find(
    (item) => String(item.id) === String(formulario.espacoId),
  )

  async function criarReserva(event) {
    event.preventDefault()
    setErro('')
    setSucesso('')

    if (!formulario.espacoId) {
      setErro('Selecione um espaço.')
      return
    }

    if (!formulario.dataReserva) {
      setErro('Informe a data da reserva.')
      return
    }

    if (!formulario.regrasAceitas) {
      setErro('É necessário aceitar as regras do espaço.')
      return
    }

    if (consultandoDisponibilidade) {
      setErro('Aguarde a consulta de disponibilidade terminar.')
      return
    }

    if (turnosOcupados.includes(formulario.turno)) {
      setErro('Este período já está reservado. Selecione outro horário.')
      return
    }

    const convidados = formulario.convidados.map((nome) => ({
      nome: nome.trim(),
    }))

    if (convidados.some((item) => item.nome.length < 3)) {
      setErro('Informe um nome válido para cada convidado.')
      return
    }

    if (
      espacoSelecionado &&
      convidados.length + 1 > espacoSelecionado.capacidade
    ) {
      setErro(
        `A capacidade máxima é de ${espacoSelecionado.capacidade} pessoas, incluindo você.`,
      )
      return
    }

    setSalvando(true)

    try {
      await apiRequest('/Reservas', {
        method: 'POST',
        body: JSON.stringify({
          espacoId: Number(formulario.espacoId),
          dataReserva: formulario.dataReserva,
          turno: formulario.turno,
          regrasAceitas: formulario.regrasAceitas,
          observacao: formulario.observacao.trim() || null,
          convidados,
        }),
      })

      setModalAberto(false)
      setSucesso('Solicitação de reserva registrada com sucesso.')
      await carregarDados()
    } catch (error) {
      setErro(error.message || 'Não foi possível solicitar a reserva.')
    } finally {
      setSalvando(false)
    }
  }

  function abrirDecisao(reserva, status) {
    setReservaSelecionada(reserva)
    setDecisao(status)
    setObservacaoDecisao('')
    setErro('')
  }

  async function confirmarDecisao(event) {
    event.preventDefault()
    if (!reservaSelecionada) return

    setSalvando(true)
    setErro('')

    try {
      await apiRequest(`/Reservas/${reservaSelecionada.id}/decisao`, {
        method: 'PUT',
        body: JSON.stringify({
          status: decisao,
          observacao: observacaoDecisao.trim() || null,
        }),
      })

      setReservaSelecionada(null)
      setSucesso(
        decisao === 'Confirmada'
          ? 'Reserva aprovada com sucesso.'
          : 'Reserva rejeitada.',
      )
      await carregarDados()
    } catch (error) {
      setErro(error.message || 'Não foi possível registrar a decisão.')
    } finally {
      setSalvando(false)
    }
  }

  async function cancelarReserva(id) {
    const confirmado = await confirmar(
      'Deseja realmente cancelar esta reserva?',
    )
    if (!confirmado) return

    setErro('')
    setSucesso('')

    try {
      await apiRequest(`/Reservas/${id}/cancelar`, { method: 'PUT' })
      setSucesso('Reserva cancelada com sucesso.')
      await carregarDados()
    } catch (error) {
      setErro(error.message || 'Não foi possível cancelar a reserva.')
    }
  }

  return (
    <section className="reservations-page">
      {dialog}
      <div className="reservations-header">
        <div>
          <span className="reservations-eyebrow">ÁREAS E ESPAÇOS COMUNS</span>
          <h1>Reservas</h1>
          <p>
            {ehSindico
              ? 'Acompanhe e gerencie as solicitações de reserva.'
              : 'Consulte espaços disponíveis e solicite suas reservas.'}
          </p>
        </div>

        <div className="reservations-header-actions">
          <button
            className="reservations-refresh"
            onClick={carregarDados}
            disabled={carregando}
            title="Atualizar"
          >
            <RefreshCw size={17} />
          </button>

          {!ehSindico && (
            <button className="reservations-primary" onClick={abrirModal}>
              <Plus size={18} /> Nova reserva
            </button>
          )}
        </div>
      </div>

      {erro && (
        <div className="reservations-alert error">
          {erro}
          <button onClick={() => setErro('')}><X size={16} /></button>
        </div>
      )}

      {sucesso && (
        <div className="reservations-alert success">
          {sucesso}
          <button onClick={() => setSucesso('')}><X size={16} /></button>
        </div>
      )}

      <div className="reservations-stats">
        <article className="reservation-stat">
          <span className="reservation-stat-icon blue"><CalendarDays size={21} /></span>
          <div><small>Total de reservas</small><strong>{reservas.length}</strong></div>
        </article>
        <article className="reservation-stat">
          <span className="reservation-stat-icon orange"><Clock size={21} /></span>
          <div><small>Pendentes</small><strong>{pendentes}</strong></div>
        </article>
        <article className="reservation-stat">
          <span className="reservation-stat-icon green"><CheckCircle2 size={21} /></span>
          <div><small>Confirmadas</small><strong>{confirmadas}</strong></div>
        </article>
        <article className="reservation-stat">
          <span className="reservation-stat-icon red"><XCircle size={21} /></span>
          <div><small>Rejeitadas</small><strong>{rejeitadas}</strong></div>
        </article>
      </div>

      {ehSindico ? (
        <div className="reservation-spaces-section">
          <div className="reservation-section-heading reservation-admin-spaces-heading">
            <div>
              <h2>Espaços do condomínio</h2>
              <p>Cadastre espaços reais para disponibilizá-los aos moradores.</p>
            </div>
            <button className="reservations-primary" onClick={() => abrirCadastroEspaco()}>
              <Plus size={17} /> Novo espaço
            </button>
          </div>

          <div className="reservation-spaces-grid">
            {espacos.map((espaco) => (
              <article className="reservation-space-card" key={espaco.id}>
                <div className="reservation-space-icon"><Building2 size={22} /></div>
                <h3>{espaco.nome}</h3>
                <p>{espaco.descricao || 'Descrição não informada.'}</p>
                <div className="reservation-space-details">
                  <span><Users size={15} /> Até {espaco.capacidade} pessoas</span>
                  <span><CalendarDays size={15} /> {espaco.limiteReservasMes} reserva(s)/mês</span>
                </div>
                <span className={`reservation-approval ${espaco.ativo ? 'approval-auto' : 'approval-required'}`}>
                  {espaco.ativo ? 'Ativo' : 'Inativo'}
                </span>
                <button
                  type="button"
                  className="reservation-space-edit"
                  onClick={() => abrirCadastroEspaco(espaco)}
                >
                  Editar espaço
                </button>
              </article>
            ))}
            {espacos.length === 0 && (
              <p className="reservation-no-spaces">Nenhum espaço cadastrado. Cadastre os espaços reais do condomínio.</p>
            )}
          </div>
        </div>
      ) : (
        <div className="reservation-spaces-section">
          <div className="reservation-section-heading">
            <div>
              <h2>Espaços disponíveis</h2>
              <p>Confira as condições antes de solicitar uma reserva.</p>
            </div>
          </div>

          <div className="reservation-spaces-grid">
            {espacos.filter((item) => item.ativo).map((espaco) => (
              <article className="reservation-space-card" key={espaco.id}>
                <div className="reservation-space-icon"><Building2 size={22} /></div>
                <h3>{espaco.nome}</h3>
                <p>{espaco.descricao || 'Descrição não informada.'}</p>
                <div className="reservation-space-details">
                  <span><Users size={15} /> Até {espaco.capacidade} pessoas</span>
                  <span><CalendarDays size={15} /> {espaco.limiteReservasMes} reserva(s)/mês</span>
                </div>
                <span className={`reservation-approval ${espaco.requerAprovacao ? 'approval-required' : 'approval-auto'}`}>
                  {espaco.requerAprovacao ? 'Sujeito à aprovação' : 'Confirmação automática'}
                </span>
              </article>
            ))}
            {espacos.filter((item) => item.ativo).length === 0 && (
              <p className="reservation-no-spaces">Nenhum espaço disponível no momento.</p>
            )}
          </div>
        </div>
      )}

      <div className="reservations-content">
        <div className="reservations-list-heading">
          <div>
            <h2>{ehSindico ? 'Solicitações de reserva' : 'Minhas reservas'}</h2>
            <p>Consulte os detalhes e acompanhe o status.</p>
          </div>
        </div>

        <div className="reservations-toolbar">
          <div className="reservations-search">
            <Search size={18} />
            <input
              placeholder="Buscar por espaço, solicitante ou unidade..."
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
            />
          </div>

          <select value={filtro} onChange={(event) => setFiltro(event.target.value)}>
            <option value="Todos">Todos os status</option>
            <option value="PendenteAprovacao">Pendente</option>
            <option value="Confirmada">Confirmada</option>
            <option value="Rejeitada">Rejeitada</option>
            <option value="Cancelada">Cancelada</option>
          </select>
        </div>

        {carregando ? (
          <div className="reservations-empty">
            <RefreshCw className="reservations-spinner" size={25} />
            <p>Carregando reservas...</p>
          </div>
        ) : reservasFiltradas.length === 0 ? (
          <div className="reservations-empty">
            <CalendarDays size={35} />
            <strong>Nenhuma reserva encontrada</strong>
            <p>Não há reservas correspondentes à pesquisa.</p>
          </div>
        ) : (
          <div className="reservations-table-wrapper">
            <table className="reservations-table">
              <thead>
                <tr>
                  <th>Espaço e data</th>
                  {ehSindico && <th>Solicitante</th>}
                  <th>Turno</th>
                  <th>Convidados</th>
                  <th>Status</th>
                  <th>Solicitação</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {reservasFiltradas.map((item) => {
                  const [rotulo, classe] = statusInfo(item.status)
                  return (
                    <tr key={item.id}>
                      <td data-label="Espaço e data">
                        <div className="reservation-main-cell">
                          <strong>{item.espaco}</strong>
                          <span>{formatarData(item.dataReserva)}</span>
                        </div>
                      </td>

                      {ehSindico && (
                        <td data-label="Solicitante">
                          <div className="reservation-person-cell">
                            <UserRound size={16} />
                            <div>
                              <strong>{item.solicitante}</strong>
                              <span>{item.unidade}</span>
                            </div>
                          </div>
                        </td>
                      )}

                      <td data-label="Turno">{nomeTurno(item.turno)}</td>
                      <td data-label="Convidados">{item.quantidadeConvidados}</td>
                      <td data-label="Status"><span className={`reservation-status ${classe}`}>{rotulo}</span></td>
                      <td data-label="Solicitação">{formatarDataHora(item.criadaEm)}</td>
                      <td data-label="Ações">
                        <div className="reservation-row-actions">
                          {ehSindico && item.status === 'PendenteAprovacao' && (
                            <>
                              <button
                                className="reservation-action approve"
                                title="Aprovar"
                                onClick={() => abrirDecisao(item, 'Confirmada')}
                              >
                                <CheckCircle2 size={16} />
                              </button>
                              <button
                                className="reservation-action reject"
                                title="Rejeitar"
                                onClick={() => abrirDecisao(item, 'Rejeitada')}
                              >
                                <XCircle size={16} />
                              </button>
                            </>
                          )}

                          {!ehSindico &&
                            ['PendenteAprovacao', 'Confirmada'].includes(item.status) && (
                              <button
                                className="reservation-action cancel"
                                title="Cancelar reserva"
                                onClick={() => cancelarReserva(item.id)}
                              >
                                <Trash2 size={16} />
                              </button>
                            )}

                          {((ehSindico && item.status !== 'PendenteAprovacao') ||
                            (!ehSindico && !['PendenteAprovacao', 'Confirmada'].includes(item.status))) && (
                            <span className="reservation-no-action">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalAberto && (
        <div className="reservation-modal-overlay" onClick={() => setModalAberto(false)}>
          <div className="reservation-modal" onClick={(event) => event.stopPropagation()}>
            <div className="reservation-modal-heading">
              <div>
                <span className="reservations-eyebrow">NOVA SOLICITAÇÃO</span>
                <h2>Solicitar reserva</h2>
                <p>Escolha o espaço, a data e informe os convidados.</p>
              </div>
              <button className="reservation-close" onClick={() => setModalAberto(false)} type="button">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={criarReserva}>
              <label>
                Espaço *
                <select
                  required
                  value={formulario.espacoId}
                  onChange={(event) => atualizarFormulario('espacoId', event.target.value)}
                >
                  <option value="">Selecione um espaço</option>
                  {espacos.filter((item) => item.ativo).map((item) => (
                    <option key={item.id} value={item.id}>{item.nome}</option>
                  ))}
                </select>
              </label>

              {espacoSelecionado && (
                <div className="reservation-selected-space">
                  <strong>{espacoSelecionado.nome}</strong>
                  <span>Capacidade: {espacoSelecionado.capacidade} pessoas, incluindo você.</span>
                  <span>Limite: {espacoSelecionado.limiteReservasMes} reserva(s) por mês para sua unidade.</span>
                  <span>{espacoSelecionado.requerAprovacao ? 'A reserva dependerá de aprovação.' : 'A reserva será confirmada automaticamente, se disponível.'}</span>
                </div>
              )}

              <div className="reservation-form-row">
                <label>
                  Data *
                  <input
                    type="date"
                    required
                    min={new Date().toLocaleDateString('en-CA')}
                    value={formulario.dataReserva}
                    onChange={(event) => atualizarFormulario('dataReserva', event.target.value)}
                  />
                </label>

                <label>
                  Turno *
                  <select
                    value={formulario.turno}
                    onChange={(event) => atualizarFormulario('turno', event.target.value)}
                  >
                    <option value="Manha" disabled={turnosOcupados.includes('Manha')}>Manhã{turnosOcupados.includes('Manha') ? ' — indisponível' : ''}</option>
                    <option value="Tarde" disabled={turnosOcupados.includes('Tarde')}>Tarde{turnosOcupados.includes('Tarde') ? ' — indisponível' : ''}</option>
                    <option value="Noite" disabled={turnosOcupados.includes('Noite')}>Noite{turnosOcupados.includes('Noite') ? ' — indisponível' : ''}</option>
                  </select>
                  {consultandoDisponibilidade && <small>Consultando disponibilidade...</small>}
                </label>
              </div>

              <div className="reservation-guests-heading">
                <div>
                  <strong>Convidados</strong>
                  <span>O morador solicitante também conta na capacidade.</span>
                </div>
                <button type="button" onClick={adicionarConvidado}>
                  <Plus size={15} /> Adicionar
                </button>
              </div>

              {formulario.convidados.map((nome, indice) => (
                <div className="reservation-guest-row" key={indice}>
                  <input
                    required
                    minLength={3}
                    maxLength={120}
                    placeholder={`Nome do convidado ${indice + 1}`}
                    value={nome}
                    onChange={(event) => atualizarConvidado(indice, event.target.value)}
                  />
                  <button type="button" onClick={() => removerConvidado(indice)} title="Remover convidado">
                    <X size={17} />
                  </button>
                </div>
              ))}

              <label>
                Observações
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={formulario.observacao}
                  onChange={(event) => atualizarFormulario('observacao', event.target.value)}
                  placeholder="Informações adicionais (opcional)"
                />
              </label>

              <label className="reservation-rules-check">
                <input
                  type="checkbox"
                  checked={formulario.regrasAceitas}
                  onChange={(event) => atualizarFormulario('regrasAceitas', event.target.checked)}
                />
                <span>Li e aceito as regras de utilização do espaço.</span>
              </label>

              {erro && <div className="reservations-alert error">{erro}</div>}

              <div className="reservation-modal-actions">
                <button type="button" className="reservation-secondary" onClick={() => setModalAberto(false)}>
                  Cancelar
                </button>
                <button type="submit" className="reservations-primary" disabled={salvando}>
                  {salvando ? 'Enviando...' : 'Enviar solicitação'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalEspacoAberto && (
        <div className="reservation-modal-overlay" onClick={() => setModalEspacoAberto(false)}>
          <div className="reservation-modal" onClick={(event) => event.stopPropagation()}>
            <div className="reservation-modal-heading">
              <div>
                <span className="reservations-eyebrow">ADMINISTRAÇÃO</span>
                <h2>{espacoEditando ? 'Editar espaço' : 'Novo espaço'}</h2>
                <p>Os dados serão salvos no cadastro de espaços do condomínio.</p>
              </div>
              <button className="reservation-close" onClick={() => setModalEspacoAberto(false)} type="button"><X size={20} /></button>
            </div>
            <form onSubmit={salvarEspaco}>
              <label>Nome do espaço *<input required minLength={2} maxLength={100} value={formEspaco.nome} onChange={(event) => setFormEspaco({ ...formEspaco, nome: event.target.value })} /></label>
              <label>Descrição<textarea rows={3} maxLength={1000} value={formEspaco.descricao} onChange={(event) => setFormEspaco({ ...formEspaco, descricao: event.target.value })} /></label>
              <div className="reservation-form-row">
                <label>Capacidade *<input type="number" required min="1" value={formEspaco.capacidade} onChange={(event) => setFormEspaco({ ...formEspaco, capacidade: event.target.value })} /></label>
                <label>Limite mensal por unidade *<input type="number" required min="1" value={formEspaco.limiteReservasMes} onChange={(event) => setFormEspaco({ ...formEspaco, limiteReservasMes: event.target.value })} /></label>
              </div>
              <label className="reservation-rules-check"><input type="checkbox" checked={formEspaco.requerAprovacao} onChange={(event) => setFormEspaco({ ...formEspaco, requerAprovacao: event.target.checked })} /><span>Exigir aprovação do Síndico para cada reserva</span></label>
              {espacoEditando && <label className="reservation-rules-check"><input type="checkbox" checked={formEspaco.ativo} onChange={(event) => setFormEspaco({ ...formEspaco, ativo: event.target.checked })} /><span>Espaço disponível para novas reservas</span></label>}
              {erro && <div className="reservations-alert error">{erro}</div>}
              <div className="reservation-modal-actions">
                <button type="button" className="reservation-secondary" onClick={() => setModalEspacoAberto(false)}>Cancelar</button>
                <button type="submit" className="reservations-primary" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar espaço'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {reservaSelecionada && (
        <div className="reservation-modal-overlay" onClick={() => setReservaSelecionada(null)}>
          <div className="reservation-modal decision-modal" onClick={(event) => event.stopPropagation()}>
            <div className="reservation-modal-heading">
              <div>
                <span className="reservations-eyebrow">ANÁLISE DA SOLICITAÇÃO</span>
                <h2>{decisao === 'Confirmada' ? 'Aprovar reserva' : 'Rejeitar reserva'}</h2>
                <p>{reservaSelecionada.espaco} — {formatarData(reservaSelecionada.dataReserva)}</p>
              </div>
              <button className="reservation-close" onClick={() => setReservaSelecionada(null)} type="button">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={confirmarDecisao}>
              <label>
                Observação {decisao === 'Rejeitada' ? '(recomendado)' : '(opcional)'}
                <textarea
                  rows={4}
                  maxLength={500}
                  value={observacaoDecisao}
                  onChange={(event) => setObservacaoDecisao(event.target.value)}
                  placeholder="Informe uma observação para o morador..."
                />
              </label>

              {erro && <div className="reservations-alert error">{erro}</div>}

              <div className="reservation-modal-actions">
                <button type="button" className="reservation-secondary" onClick={() => setReservaSelecionada(null)}>
                  Voltar
                </button>
                <button
                  type="submit"
                  className={decisao === 'Confirmada' ? 'reservations-primary' : 'reservation-danger'}
                  disabled={salvando}
                >
                  {salvando ? 'Salvando...' : decisao === 'Confirmada' ? 'Confirmar aprovação' : 'Confirmar rejeição'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}
