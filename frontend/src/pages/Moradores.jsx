import { useEffect, useState } from 'react'
import { Users, Search, RefreshCw, CheckCircle2, AlertCircle, Pencil, UserX, X } from 'lucide-react'
import { apiRequest } from '../services/api'
import { useConfirmDialog } from '../components/ConfirmDialog'

export default function Moradores() {
  const { confirmar, dialog } = useConfirmDialog()
  const [moradores, setMoradores] = useState([])
  const [unidades, setUnidades] = useState([])
  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [editando, setEditando] = useState(null)
  const [formulario, setFormulario] = useState({ nome: '', telefone: '', unidadeId: '' })
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  async function carregarDados() {
    setCarregando(true)
    setErro('')
    try {
      const [lista, listaUnidades] = await Promise.all([apiRequest('/moradores'), apiRequest('/unidades')])
      setMoradores(Array.isArray(lista) ? lista : [])
      setUnidades(Array.isArray(listaUnidades) ? listaUnidades : [])
    } catch (e) { setErro(e.message) } finally { setCarregando(false) }
  }

  useEffect(() => { carregarDados() }, [])

  function abrirEdicao(m) {
    setEditando(m)
    setFormulario({ nome: m.nome || '', telefone: m.telefone || '', unidadeId: String(m.unidadeId || '') })
    setErro('')
  }

  async function salvarEdicao(e) {
    e.preventDefault()
    setErro(''); setSucesso(''); setSalvando(true)
    try {
      const result = await apiRequest(`/moradores/${editando.id}`, {
        method: 'PUT', body: JSON.stringify({ nome: formulario.nome.trim(), telefone: formulario.telefone.trim() || null, unidadeId: Number(formulario.unidadeId) }),
      })
      setEditando(null); setSucesso(result?.mensagem || 'Dados do morador atualizados com sucesso.'); await carregarDados()
    } catch (e) { setErro(e.message) } finally { setSalvando(false) }
  }

  async function desativar(m) {
    if (!await confirmar(`Desativar a conta de ${m.nome}? O histórico será preservado e o morador não poderá mais entrar.`)) return
    setErro(''); setSucesso('')
    try {
      const result = await apiRequest(`/moradores/${m.id}/desativar`, { method: 'PATCH' })
      setSucesso(result?.mensagem || 'Conta desativada com sucesso.'); await carregarDados()
    } catch (e) { setErro(e.message) }
  }

  const filtrados = moradores.filter(m => [m.nome, m.email, m.unidade, m.bloco].some(v => v?.toLowerCase().includes(busca.toLowerCase())))
  const ativos = moradores.filter(m => m.ativo).length
  const inativos = moradores.length - ativos
  const unidadesEditaveis = unidades.filter(u => u.ativa || Number(u.id) === Number(formulario.unidadeId))

  return <div className="residents-page">
    {dialog}
    <div className="residents-heading"><div><h2>Moradores do condomínio</h2><p>Consulte e gerencie os moradores vinculados às unidades.</p></div></div>
    {sucesso && <div className="residents-alert residents-alert-success"><CheckCircle2 size={18}/>{sucesso}<button onClick={() => setSucesso('')} aria-label="Fechar"><X size={16}/></button></div>}
    {erro && !editando && <div className="residents-alert residents-alert-error"><AlertCircle size={18}/>{erro}<button onClick={() => setErro('')} aria-label="Fechar"><X size={16}/></button></div>}
    <div className="residents-stats">
      <article className="residents-stat-card"><div className="residents-stat-icon"><Users size={21}/></div><div><span>Total de moradores</span><strong>{carregando ? '—' : moradores.length}</strong></div></article>
      <article className="residents-stat-card"><div className="residents-stat-icon residents-stat-active"><CheckCircle2 size={21}/></div><div><span>Moradores ativos</span><strong>{carregando ? '—' : ativos}</strong></div></article>
      <article className="residents-stat-card"><div className="residents-stat-icon residents-stat-inactive"><AlertCircle size={21}/></div><div><span>Moradores inativos</span><strong>{carregando ? '—' : inativos}</strong></div></article>
    </div>
    <section className="residents-table-card"><div className="residents-toolbar"><div><h3>Lista de moradores</h3><p>{moradores.length} morador(es) cadastrado(s)</p></div><div className="residents-toolbar-actions"><label className="residents-search"><Search size={18}/><input type="search" placeholder="Buscar por nome, e-mail ou unidade..." value={busca} onChange={e => setBusca(e.target.value)}/></label><button className="residents-refresh" onClick={carregarDados} disabled={carregando} title="Atualizar lista" aria-label="Atualizar lista"><RefreshCw size={18}/></button></div></div>
      {carregando ? <div className="residents-empty"><RefreshCw size={24} className="residents-spinner"/><p>Carregando moradores...</p></div> : filtrados.length === 0 ? <div className="residents-empty"><Users size={35}/><strong>{busca ? 'Nenhum morador encontrado' : 'Nenhum morador cadastrado'}</strong><p>{busca ? 'Tente pesquisar com outro termo.' : 'Os moradores poderão se cadastrar pela tela pública.'}</p></div> : <div className="residents-table-wrapper"><table className="residents-table"><thead><tr><th>Morador</th><th>Unidade</th><th>Telefone</th><th>Situação</th><th>Ações</th></tr></thead><tbody>{filtrados.map(m => <tr key={m.id}><td data-label="Morador"><div className="residents-person"><div className="residents-avatar">{m.nome?.charAt(0)?.toUpperCase() || 'M'}</div><div><strong>{m.nome}</strong><span>{m.email}</span></div></div></td><td data-label="Unidade"><strong className="residents-unit">{m.unidade || 'Não informada'}</strong>{m.bloco && <span className="residents-block">{m.bloco}</span>}</td><td data-label="Telefone">{m.telefone || 'Não informado'}</td><td data-label="Situação"><span className={`residents-status ${m.ativo ? 'residents-status-active' : 'residents-status-inactive'}`}>{m.ativo ? 'Ativo' : 'Inativo'}</span></td><td data-label="Ações"><div className="residents-row-actions"><button className="residents-refresh" title="Editar morador" aria-label={`Editar ${m.nome}`} onClick={() => abrirEdicao(m)}><Pencil size={17}/></button>{m.ativo && <button className="residents-refresh" title="Desativar morador" aria-label={`Desativar ${m.nome}`} onClick={() => desativar(m)}><UserX size={17}/></button>}</div></td></tr>)}</tbody></table></div>}
    </section>
    {editando && <div className="residents-modal-overlay" onMouseDown={() => !salvando && setEditando(null)}><section className="residents-modal" role="dialog" aria-modal="true" aria-labelledby="resident-edit-title" onMouseDown={e => e.stopPropagation()}><div className="residents-modal-header"><div><span>GESTÃO DE MORADORES</span><h2 id="resident-edit-title">Editar morador</h2></div><button className="residents-modal-close" onClick={() => setEditando(null)} disabled={salvando} aria-label="Fechar"><X size={21}/></button></div><form onSubmit={salvarEdicao}><label htmlFor="resident-name">Nome completo *</label><input id="resident-name" value={formulario.nome} onChange={e => setFormulario({ ...formulario, nome: e.target.value })} maxLength={120} minLength={3} required/><label htmlFor="resident-phone">Telefone</label><input id="resident-phone" value={formulario.telefone} onChange={e => setFormulario({ ...formulario, telefone: e.target.value })} maxLength={20}/><label htmlFor="resident-unit">Unidade *</label><select id="resident-unit" value={formulario.unidadeId} onChange={e => setFormulario({ ...formulario, unidadeId: e.target.value })} required><option value="">Selecione uma unidade</option>{unidadesEditaveis.map(u => <option key={u.id} value={u.id}>{u.identificacao}{u.bloco ? ` - ${u.bloco}` : ''}{!u.ativa ? ' (inativa)' : ''}</option>)}</select>{erro && <div className="residents-alert residents-alert-error"><AlertCircle size={17}/>{erro}</div>}<div className="residents-modal-actions"><button type="button" className="residents-secondary-button" onClick={() => setEditando(null)} disabled={salvando}>Cancelar</button><button type="submit" className="residents-primary-button" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar alterações'}</button></div></form></section></div>}
  </div>
}
