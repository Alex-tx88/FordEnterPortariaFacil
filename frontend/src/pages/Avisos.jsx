import { useEffect, useState } from 'react'
import {
  Megaphone,
  Plus,
  Search,
  RefreshCw,
  X,
  Pencil,
  Trash2,
  CalendarDays,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'
import { apiRequest } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useConfirmDialog } from '../components/ConfirmDialog'

const formularioInicial = {
  titulo: '',
  mensagem: '',
}

function formatarData(data) {
  if (!data) return 'Data não informada'

  const valor = new Date(data)

  if (Number.isNaN(valor.getTime())) return 'Data não informada'

  return valor.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

export default function Avisos() {
  const { confirmar, dialog } = useConfirmDialog()
  const { usuario } = useAuth()
  const ehSindico = usuario?.perfil === 'PortariaSindico'
  const podePublicar = ehSindico || ['Portaria', 'Funcionario'].includes(usuario?.perfil)

  const [avisos, setAvisos] = useState([])
  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [modalAberto, setModalAberto] = useState(false)
  const [avisoEditando, setAvisoEditando] = useState(null)
  const [formulario, setFormulario] = useState(formularioInicial)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  async function carregarAvisos() {
    setCarregando(true)
    setErro('')

    try {
      const dados = await apiRequest('/avisos')
      setAvisos(Array.isArray(dados) ? dados : [])
    } catch (error) {
      setErro(error.message)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarAvisos()
  }, [])

  function abrirNovoAviso() {
    setAvisoEditando(null)
    setFormulario(formularioInicial)
    setErro('')
    setModalAberto(true)
  }

  function abrirEdicao(aviso) {
    setAvisoEditando(aviso)
    setFormulario({
      titulo: aviso.titulo || '',
      mensagem: aviso.mensagem || '',
    })
    setErro('')
    setModalAberto(true)
  }

  function fecharModal() {
    if (salvando) return
    setModalAberto(false)
    setAvisoEditando(null)
    setFormulario(formularioInicial)
    setErro('')
  }

  function atualizarCampo(event) {
    const { name, value } = event.target
    setFormulario((atual) => ({ ...atual, [name]: value }))
  }

  async function salvarAviso(event) {
    event.preventDefault()
    setErro('')
    setSucesso('')

    const titulo = formulario.titulo.trim()
    const mensagem = formulario.mensagem.trim()

    if (titulo.length < 3 || titulo.length > 150) {
      setErro('O título deve ter entre 3 e 150 caracteres.')
      return
    }

    if (mensagem.length < 5) {
      setErro('A mensagem precisa ter pelo menos 5 caracteres.')
      return
    }

    setSalvando(true)

    try {
      if (avisoEditando) {
        await apiRequest(`/avisos/${avisoEditando.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            titulo,
            mensagem,
            ativo: true,
          }),
        })
        setSucesso('Aviso atualizado com sucesso.')
      } else {
        await apiRequest('/avisos', {
          method: 'POST',
          body: JSON.stringify({ titulo, mensagem }),
        })
        setSucesso('Aviso publicado com sucesso.')
      }

      setModalAberto(false)
      setAvisoEditando(null)
      setFormulario(formularioInicial)
      await carregarAvisos()
    } catch (error) {
      setErro(error.message)
    } finally {
      setSalvando(false)
    }
  }

  async function desativarAviso(aviso) {
    const confirmado = await confirmar(
      `Deseja realmente desativar o aviso "${aviso.titulo}"?`,
    )

    if (!confirmado) return

    setErro('')
    setSucesso('')

    try {
      await apiRequest(`/avisos/${aviso.id}`, {
        method: 'DELETE',
      })
      setSucesso('Aviso desativado com sucesso.')
      await carregarAvisos()
    } catch (error) {
      setErro(error.message)
    }
  }

  const avisosFiltrados = avisos.filter((aviso) => {
    const termo = busca.toLowerCase()

    return (
      aviso.titulo?.toLowerCase().includes(termo) ||
      aviso.mensagem?.toLowerCase().includes(termo) ||
      aviso.autor?.toLowerCase().includes(termo)
    )
  })

  return (
    <div className="notices-page">
      {dialog}
      <div className="notices-heading">
        <div>
          <h2>Avisos do condomínio</h2>
          <p>
            {podePublicar
              ? 'Publique comunicados e mantenha os moradores informados.'
              : 'Acompanhe os comunicados publicados pela administração.'}
          </p>
        </div>

        {podePublicar && (
          <button
            className="notices-primary-button"
            onClick={abrirNovoAviso}
          >
            <Plus size={18} />
            Novo aviso
          </button>
        )}
      </div>

      {sucesso && (
        <div className="notices-alert notices-alert-success">
          <CheckCircle2 size={18} />
          {sucesso}
          <button onClick={() => setSucesso('')} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>
      )}

      {erro && !modalAberto && (
        <div className="notices-alert notices-alert-error">
          <AlertCircle size={18} />
          {erro}
          <button onClick={() => setErro('')} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="notices-toolbar">
        <label className="notices-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Buscar avisos..."
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
          />
        </label>

        <button
          className="notices-refresh"
          onClick={carregarAvisos}
          disabled={carregando}
          title="Atualizar avisos"
          aria-label="Atualizar avisos"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {carregando ? (
        <div className="notices-empty">
          <RefreshCw size={25} className="notices-spinner" />
          <p>Carregando avisos...</p>
        </div>
      ) : avisosFiltrados.length === 0 ? (
        <div className="notices-empty">
          <Megaphone size={38} />
          <strong>
            {busca ? 'Nenhum aviso encontrado' : 'Nenhum aviso publicado'}
          </strong>
          <p>
            {busca
              ? 'Tente pesquisar com outro termo.'
              : podePublicar
                ? 'Publique um aviso para informar os moradores.'
                : 'Quando a administração publicar avisos, eles aparecerão aqui.'}
          </p>
        </div>
      ) : (
        <div className="notices-list">
          {avisosFiltrados.map((aviso) => (
            <article className="notices-card" key={aviso.id}>
              <div className="notices-card-icon">
                <Megaphone size={21} />
              </div>

              <div className="notices-card-content">
                <div className="notices-card-top">
                  <span className="notices-label">COMUNICADO</span>
                  <span className="notices-date">
                    <CalendarDays size={14} />
                    {formatarData(aviso.publicadoEm)}
                  </span>
                </div>

                <h3>{aviso.titulo}</h3>
                <p className="notices-message">{aviso.mensagem}</p>

                {aviso.autor && (
                  <span className="notices-author">
                    Publicado por {aviso.autor}
                  </span>
                )}
              </div>

              {ehSindico && (
                <div className="notices-card-actions">
                  <button
                    onClick={() => abrirEdicao(aviso)}
                    title="Editar aviso"
                    aria-label={`Editar ${aviso.titulo}`}
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    onClick={() => desativarAviso(aviso)}
                    title="Desativar aviso"
                    aria-label={`Desativar ${aviso.titulo}`}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {modalAberto && (
        <div
          className="notices-modal-overlay"
          onMouseDown={fecharModal}
        >
          <section
            className="notices-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notices-modal-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="notices-modal-header">
              <div>
                <span>COMUNICAÇÃO DO CONDOMÍNIO</span>
                <h2 id="notices-modal-title">
                  {avisoEditando ? 'Editar aviso' : 'Publicar aviso'}
                </h2>
              </div>

              <button
                className="notices-modal-close"
                onClick={fecharModal}
                disabled={salvando}
                aria-label="Fechar"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={salvarAviso}>
              <label htmlFor="aviso-titulo">Título *</label>
              <input
                id="aviso-titulo"
                name="titulo"
                value={formulario.titulo}
                onChange={atualizarCampo}
                placeholder="Ex.: Manutenção do portão"
                minLength={3}
                maxLength={150}
                required
              />

              <label htmlFor="aviso-mensagem">Mensagem *</label>
              <textarea
                id="aviso-mensagem"
                name="mensagem"
                value={formulario.mensagem}
                onChange={atualizarCampo}
                placeholder="Escreva os detalhes do comunicado..."
                minLength={5}
                rows={6}
                required
              />

              {erro && (
                <div className="notices-alert notices-alert-error">
                  <AlertCircle size={17} />
                  {erro}
                </div>
              )}

              <div className="notices-modal-actions">
                <button
                  type="button"
                  className="notices-secondary-button"
                  onClick={fecharModal}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="notices-primary-button"
                  disabled={salvando}
                >
                  {salvando
                    ? 'Salvando...'
                    : avisoEditando
                      ? 'Salvar alterações'
                      : 'Publicar aviso'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
