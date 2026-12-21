
import { useCallback, useEffect, useState } from 'react'
import { Activity, Search, RefreshCw, Filter, History } from 'lucide-react'
import { apiRequest } from '../services/api'

function formatarData(data) {
  if (!data) return '—'

  const dataValida = new Date(data)

  if (Number.isNaN(dataValida.getTime())) return '—'

  return dataValida.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function Auditoria() {
  const [registros, setRegistros] = useState([])
  const [usuarioId, setUsuarioId] = useState('')
  const [modulo, setModulo] = useState('')
  const [limite, setLimite] = useState('100')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [filtrosAplicados, setFiltrosAplicados] = useState({
    usuarioId: '',
    modulo: '',
    limite: '100',
  })

  const carregarAuditoria = useCallback(async (filtros = filtrosAplicados) => {
    try {
      setCarregando(true)
      setErro('')

      const params = new URLSearchParams()
      if (filtros.usuarioId) params.set('usuarioId', filtros.usuarioId)
      if (filtros.modulo) params.set('modulo', filtros.modulo)
      params.set('limite', filtros.limite)

      const resultado = await apiRequest(`/Auditoria?${params.toString()}`)
      setRegistros(Array.isArray(resultado) ? resultado : [])
    } catch (error) {
      setErro(error.message || 'Não foi possível carregar o histórico.')
      setRegistros([])
    } finally {
      setCarregando(false)
    }
  }, [filtrosAplicados])

  useEffect(() => {
    carregarAuditoria()
  }, [carregarAuditoria])

  function aplicarFiltros(event) {
    event.preventDefault()

    if (usuarioId && (!Number.isInteger(Number(usuarioId)) || Number(usuarioId) <= 0)) {
      setErro('Informe um ID de usuário válido.')
      return
    }

    const novosFiltros = {
      usuarioId: usuarioId.trim(),
      modulo: modulo.trim(),
      limite,
    }

    setFiltrosAplicados(novosFiltros)
    carregarAuditoria(novosFiltros)
  }

  function limparFiltros() {
    setUsuarioId('')
    setModulo('')
    setLimite('100')

    const filtrosLimpos = {
      usuarioId: '',
      modulo: '',
      limite: '100',
    }

    setFiltrosAplicados(filtrosLimpos)
    carregarAuditoria(filtrosLimpos)
  }

  return (
    <div className="auditoria-page">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">
            <Activity size={15} /> SEGURANÇA E CONTROLE
          </span>
          <h1>Auditoria</h1>
          <p>Consulte as atividades realizadas no sistema.</p>
        </div>

        <button
          className="auditoria-refresh"
          onClick={() => carregarAuditoria()}
          disabled={carregando}
          type="button"
        >
          <RefreshCw size={17} />
          Atualizar
        </button>
      </div>

      <div className="auditoria-info">
        <div className="auditoria-info-icon">
          <History size={22} />
        </div>
        <div>
          <strong>Histórico de atividades</strong>
          <p>Os registros ajudam a acompanhar ações realizadas pelos usuários do condomínio.</p>
        </div>
      </div>

      <form className="auditoria-filtros" onSubmit={aplicarFiltros}>
        <div className="auditoria-filtros-titulo">
          <Filter size={18} />
          <strong>Filtros de consulta</strong>
        </div>

        <div className="auditoria-filtros-campos">
          <label>
            ID do usuário
            <input
              type="number"
              min="1"
              placeholder="Ex.: 1"
              value={usuarioId}
              onChange={(event) => setUsuarioId(event.target.value)}
            />
          </label>

          <label>
            Módulo
            <input
              type="text"
              maxLength="60"
              placeholder="Ex.: RESERVAS"
              value={modulo}
              onChange={(event) => setModulo(event.target.value)}
            />
          </label>

          <label>
            Quantidade de registros
            <select value={limite} onChange={(event) => setLimite(event.target.value)}>
              <option value="50">50 registros</option>
              <option value="100">100 registros</option>
              <option value="200">200 registros</option>
              <option value="500">500 registros</option>
            </select>
          </label>
        </div>

        <div className="auditoria-filtros-acoes">
          <button className="auditoria-btn-secundario" type="button" onClick={limparFiltros}>
            Limpar filtros
          </button>
          <button className="auditoria-btn-principal" type="submit" disabled={carregando}>
            <Search size={16} />
            Aplicar filtros
          </button>
        </div>
      </form>

      <div className="auditoria-lista-header">
        <div>
          <h2>Registros do sistema</h2>
          <p>{registros.length} registro(s) encontrado(s) nesta consulta</p>
        </div>
      </div>

      {erro && (
        <div className="auditoria-erro" role="alert">
          {erro}
        </div>
      )}

      <div className="auditoria-tabela-container">
        {carregando ? (
          <div className="auditoria-vazio">
            <RefreshCw className="auditoria-loading-icon" size={25} />
            <strong>Carregando histórico...</strong>
          </div>
        ) : registros.length === 0 ? (
          <div className="auditoria-vazio">
            <History size={32} />
            <strong>Nenhum registro encontrado</strong>
            <p>Não há atividades correspondentes aos filtros informados.</p>
          </div>
        ) : (
          <div className="auditoria-tabela-scroll">
            <table className="auditoria-tabela">
              <thead>
                <tr>
                  <th>Data e hora</th>
                  <th>Usuário</th>
                  <th>Ação</th>
                  <th>Módulo</th>
                  <th>ID do registro</th>
                  <th>Descrição</th>
                </tr>
              </thead>
              <tbody>
                {registros.map((registro, index) => (
                  <tr key={registro.id ?? registro.Id ?? index}>
                    <td className="auditoria-data" data-label="Data e hora">
                      {formatarData(registro.criadoEm ?? registro.CriadoEm)}
                    </td>
                    <td data-label="Usuário">{registro.usuario ?? registro.Usuario ?? 'Usuário não disponível'}</td>
                    <td data-label="Ação">
                      <span className="auditoria-acao">
                        {registro.acao ?? registro.Acao ?? '—'}
                      </span>
                    </td>
                    <td data-label="Módulo">
                      <span className="auditoria-modulo">
                        {registro.modulo ?? registro.Modulo ?? '—'}
                      </span>
                    </td>
                    <td data-label="ID do registro">{registro.registroId ?? registro.RegistroId ?? '—'}</td>
                    <td className="auditoria-descricao" data-label="Descrição">
                      {registro.descricao ?? registro.Descricao ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
