import { useEffect, useState } from 'react'
import {
  Plus,
  Search,
  Building2,
  Pencil,
  X,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { apiRequest } from '../services/api'

const formularioInicial = {
  identificacao: '',
  bloco: '',
  ativa: true,
}

export default function Unidades() {
  const [unidades, setUnidades] = useState([])
  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [modalAberto, setModalAberto] = useState(false)
  const [unidadeEditando, setUnidadeEditando] = useState(null)
  const [formulario, setFormulario] = useState(formularioInicial)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  async function carregarUnidades() {
    setCarregando(true)
    setErro('')

    try {
      const dados = await apiRequest('/unidades')
      setUnidades(Array.isArray(dados) ? dados : [])
    } catch (error) {
      setErro(error.message)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarUnidades()
  }, [])

  function abrirCadastro() {
    setUnidadeEditando(null)
    setFormulario(formularioInicial)
    setErro('')
    setSucesso('')
    setModalAberto(true)
  }

  function abrirEdicao(unidade) {
    setUnidadeEditando(unidade)
    setFormulario({
      identificacao: unidade.identificacao || '',
      bloco: unidade.bloco || '',
      ativa: unidade.ativa,
    })
    setErro('')
    setSucesso('')
    setModalAberto(true)
  }

  function fecharModal() {
    if (salvando) return
    setModalAberto(false)
    setUnidadeEditando(null)
    setFormulario(formularioInicial)
    setErro('')
  }

  function atualizarCampo(event) {
    const { name, value, type, checked } = event.target

    setFormulario((atual) => ({
      ...atual,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  async function salvarUnidade(event) {
    event.preventDefault()
    setErro('')
    setSucesso('')

    if (!formulario.identificacao.trim()) {
      setErro('Informe a identificação da unidade.')
      return
    }

    setSalvando(true)

    const dados = {
      identificacao: formulario.identificacao.trim(),
      bloco: formulario.bloco.trim() || null,
      ...(unidadeEditando ? { ativa: formulario.ativa } : {}),
    }

    try {
      if (unidadeEditando) {
        await apiRequest(`/unidades/${unidadeEditando.id}`, {
          method: 'PUT',
          body: JSON.stringify(dados),
        })
        setSucesso('Unidade atualizada com sucesso.')
      } else {
        await apiRequest('/unidades', {
          method: 'POST',
          body: JSON.stringify(dados),
        })
        setSucesso('Unidade cadastrada com sucesso.')
      }

      setModalAberto(false)
      setFormulario(formularioInicial)
      setUnidadeEditando(null)
      await carregarUnidades()
    } catch (error) {
      setErro(error.message)
    } finally {
      setSalvando(false)
    }
  }

  const unidadesFiltradas = unidades.filter((unidade) => {
    const termo = busca.toLowerCase()
    return (
      unidade.identificacao?.toLowerCase().includes(termo) ||
      unidade.bloco?.toLowerCase().includes(termo)
    )
  })

  const totalAtivas = unidades.filter((unidade) => unidade.ativa).length
  const totalInativas = unidades.length - totalAtivas

  return (
    <div className="units-page">
      <div className="units-heading">
        <div>
          <h2>Unidades do condomínio</h2>
          <p>Cadastre e gerencie as unidades residenciais.</p>
        </div>

        <button className="units-primary-button" onClick={abrirCadastro}>
          <Plus size={18} />
          Nova unidade
        </button>
      </div>

      {sucesso && (
        <div className="units-alert units-alert-success">
          <CheckCircle2 size={18} />
          {sucesso}
          <button onClick={() => setSucesso('')} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>
      )}

      {erro && !modalAberto && (
        <div className="units-alert units-alert-error">
          <AlertCircle size={18} />
          {erro}
          <button onClick={() => setErro('')} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="units-stats">
        <article className="units-stat-card">
          <div className="units-stat-icon">
            <Building2 size={21} />
          </div>
          <div>
            <span>Total de unidades</span>
            <strong>{carregando ? '—' : unidades.length}</strong>
          </div>
        </article>

        <article className="units-stat-card">
          <div className="units-stat-icon units-stat-active">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Unidades ativas</span>
            <strong>{carregando ? '—' : totalAtivas}</strong>
          </div>
        </article>

        <article className="units-stat-card">
          <div className="units-stat-icon units-stat-inactive">
            <AlertCircle size={21} />
          </div>
          <div>
            <span>Unidades inativas</span>
            <strong>{carregando ? '—' : totalInativas}</strong>
          </div>
        </article>
      </div>

      <section className="units-table-card">
        <div className="units-table-toolbar">
          <div>
            <h3>Lista de unidades</h3>
            <p>{unidades.length} unidade(s) cadastrada(s)</p>
          </div>

          <div className="units-toolbar-actions">
            <label className="units-search">
              <Search size={18} />
              <input
                type="search"
                placeholder="Buscar unidade ou bloco..."
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
              />
            </label>

            <button
              className="units-refresh-button"
              onClick={carregarUnidades}
              disabled={carregando}
              title="Atualizar lista"
              aria-label="Atualizar lista"
            >
              <RefreshCw size={18} />
            </button>
          </div>
        </div>

        {carregando ? (
          <div className="units-empty">
            <RefreshCw size={24} className="units-spinner" />
            <p>Carregando unidades...</p>
          </div>
        ) : unidadesFiltradas.length === 0 ? (
          <div className="units-empty">
            <Building2 size={35} />
            <strong>
              {busca ? 'Nenhuma unidade encontrada' : 'Nenhuma unidade cadastrada'}
            </strong>
            <p>
              {busca
                ? 'Tente pesquisar com outro termo.'
                : 'Cadastre a primeira unidade para começar.'}
            </p>
          </div>
        ) : (
          <div className="units-table-wrapper">
            <table className="units-table">
              <thead>
                <tr>
                  <th>Identificação</th>
                  <th>Bloco</th>
                  <th>Situação</th>
                  <th className="units-action-column">Ações</th>
                </tr>
              </thead>
              <tbody>
                {unidadesFiltradas.map((unidade) => (
                  <tr key={unidade.id}>
                    <td data-label="Identificação">
                      <div className="units-identification">
                        <div className="units-row-icon">
                          <Building2 size={17} />
                        </div>
                        <strong>{unidade.identificacao}</strong>
                      </div>
                    </td>
                    <td data-label="Bloco">{unidade.bloco || 'Não informado'}</td>
                    <td data-label="Situação">
                      <span
                        className={`units-status ${
                          unidade.ativa ? 'units-status-active' : 'units-status-inactive'
                        }`}
                      >
                        {unidade.ativa ? 'Ativa' : 'Inativa'}
                      </span>
                    </td>
                    <td className="units-action-column" data-label="Ações">
                      <button
                        className="units-edit-button"
                        onClick={() => abrirEdicao(unidade)}
                        title="Editar unidade"
                      >
                        <Pencil size={16} />
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalAberto && (
        <div className="units-modal-overlay" onMouseDown={fecharModal}>
          <section
            className="units-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="units-modal-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="units-modal-header">
              <div>
                <span>GESTÃO DE UNIDADES</span>
                <h2 id="units-modal-title">
                  {unidadeEditando ? 'Editar unidade' : 'Nova unidade'}
                </h2>
              </div>
              <button
                className="units-modal-close"
                onClick={fecharModal}
                disabled={salvando}
                aria-label="Fechar"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={salvarUnidade}>
              <label htmlFor="identificacao">Identificação *</label>
              <input
                id="identificacao"
                name="identificacao"
                value={formulario.identificacao}
                onChange={atualizarCampo}
                placeholder="Ex.: 101, Casa 01..."
                maxLength={30}
                required
              />

              <label htmlFor="bloco">Bloco</label>
              <input
                id="bloco"
                name="bloco"
                value={formulario.bloco}
                onChange={atualizarCampo}
                placeholder="Ex.: Bloco A"
                maxLength={50}
              />

              {unidadeEditando && (
                <label className="units-checkbox-label">
                  <input
                    type="checkbox"
                    name="ativa"
                    checked={formulario.ativa}
                    onChange={atualizarCampo}
                  />
                  Unidade ativa
                </label>
              )}

              {erro && (
                <div className="units-alert units-alert-error">
                  <AlertCircle size={17} />
                  {erro}
                </div>
              )}

              <div className="units-modal-actions">
                <button
                  type="button"
                  className="units-secondary-button"
                  onClick={fecharModal}
                  disabled={salvando}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="units-primary-button"
                  disabled={salvando}
                >
                  {salvando
                    ? 'Salvando...'
                    : unidadeEditando
                      ? 'Salvar alterações'
                      : 'Cadastrar unidade'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
