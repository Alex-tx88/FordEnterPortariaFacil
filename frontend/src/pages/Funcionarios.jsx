import { useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, RefreshCw, Users, UserCheck, UserX, Pencil, X } from 'lucide-react'
import { apiRequest } from '../services/api'

const formularioVazio = { nome: '', email: '', telefone: '' }

export default function Funcionarios() {
  const [lista, setLista] = useState([])
  const [editando, setEditando] = useState(null)
  const [formulario, setFormulario] = useState(formularioVazio)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)

  async function carregar() {
    setCarregando(true)
    setErro('')
    try {
      const dados = await apiRequest('/funcionarios')
      setLista(Array.isArray(dados) ? dados : [])
    } catch (e) {
      setErro(e.message)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => { carregar() }, [])

  function abrirEdicao(item) {
    setEditando(item)
    setFormulario({ nome: item.nome || '', email: item.email || '', telefone: item.telefone || '' })
    setErro('')
    setMensagem('')
  }

  async function salvarEdicao(e) {
    e.preventDefault()
    setErro('')
    setMensagem('')
    setSalvando(true)
    try {
      const resposta = await apiRequest(`/funcionarios/${editando.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...formulario, nome: formulario.nome.trim(), email: formulario.email.trim(), telefone: formulario.telefone.trim() || null }),
      })
      setMensagem(resposta.mensagem || 'Funcionário atualizado com sucesso.')
      setEditando(null)
      await carregar()
    } catch (e) {
      setErro(e.message)
    } finally {
      setSalvando(false)
    }
  }

  async function definirAtivo(item, ativo) {
    setErro('')
    setMensagem('')
    try {
      const resposta = await apiRequest(`/funcionarios/${item.id}/ativo`, {
        method: 'PATCH',
        body: JSON.stringify({ ativo }),
      })
      setMensagem(resposta.mensagem)
      await carregar()
    } catch (e) {
      setErro(e.message)
    }
  }

  const ativos = lista.filter((item) => item.ativo).length
  const inativos = lista.length - ativos

  return <div className="residents-page">
    <div className="residents-heading">
      <div><h2>Funcionários da portaria</h2><p>Consulte e gerencie os acessos dos funcionários cadastrados.</p></div>
    </div>
    {mensagem && <div className="residents-alert residents-alert-success"><CheckCircle2 size={18} />{mensagem}<button onClick={() => setMensagem('')} aria-label="Fechar"><X size={16} /></button></div>}
    {erro && <div className="residents-alert residents-alert-error" role="alert"><AlertCircle size={18} />{erro}<button onClick={() => setErro('')} aria-label="Fechar"><X size={16} /></button></div>}

    <div className="residents-stats">
      <article className="residents-stat-card"><div className="residents-stat-icon"><Users size={21} /></div><div><span>Total de funcionários</span><strong>{carregando ? '—' : lista.length}</strong></div></article>
      <article className="residents-stat-card"><div className="residents-stat-icon residents-stat-active"><UserCheck size={21} /></div><div><span>Funcionários ativos</span><strong>{carregando ? '—' : ativos}</strong></div></article>
      <article className="residents-stat-card"><div className="residents-stat-icon residents-stat-inactive"><UserX size={21} /></div><div><span>Funcionários inativos</span><strong>{carregando ? '—' : inativos}</strong></div></article>
    </div>

    <section className="residents-table-card">
      <div className="residents-toolbar"><div><h3>Equipe</h3><p>{lista.length} funcionário(s)</p></div><button className="residents-refresh" onClick={carregar} disabled={carregando} title="Atualizar lista" aria-label="Atualizar lista"><RefreshCw size={18} /></button></div>
      {carregando ? <div className="residents-empty"><RefreshCw size={24} className="residents-spinner" /><p>Carregando funcionários...</p></div> : lista.length === 0 ? <div className="residents-empty"><Users size={35} /><strong>Nenhum funcionário cadastrado</strong><p>Novos usuários se cadastram pela tela de Login.</p></div> : <div className="residents-table-wrapper"><table className="residents-table"><thead><tr><th>Funcionário</th><th>Telefone</th><th>Situação</th><th>Ações</th></tr></thead><tbody>{lista.map((item) => <tr key={item.id}><td data-label="Funcionário"><div className="residents-person"><div className="residents-avatar">{item.nome?.charAt(0)?.toUpperCase() || 'F'}</div><div><strong>{item.nome}</strong><span>{item.email}</span></div></div></td><td data-label="Telefone">{item.telefone || 'Não informado'}</td><td data-label="Situação"><span className={`residents-status ${item.ativo ? 'residents-status-active' : 'residents-status-inactive'}`}>{item.ativo ? 'Ativo' : 'Inativo'}</span></td><td data-label="Ações"><div className="residents-row-actions"><button className="residents-refresh" title="Editar funcionário" aria-label={`Editar ${item.nome}`} onClick={() => abrirEdicao(item)}><Pencil size={17} /></button><button className="residents-refresh" title={item.ativo ? 'Desativar funcionário' : 'Reativar funcionário'} aria-label={item.ativo ? `Desativar ${item.nome}` : `Reativar ${item.nome}`} onClick={() => definirAtivo(item, !item.ativo)}>{item.ativo ? <UserX size={17} /> : <UserCheck size={17} />}</button></div></td></tr>)}</tbody></table></div>}
    </section>

    {editando && <div className="residents-modal-overlay" onMouseDown={() => !salvando && setEditando(null)}><section className="residents-modal" role="dialog" aria-modal="true" aria-labelledby="employee-edit-title" onMouseDown={(e) => e.stopPropagation()}><div className="residents-modal-header"><div><span>GESTÃO DE FUNCIONÁRIOS</span><h2 id="employee-edit-title">Editar funcionário</h2></div><button className="residents-modal-close" onClick={() => setEditando(null)} disabled={salvando} aria-label="Fechar"><X size={21} /></button></div><form onSubmit={salvarEdicao}><label htmlFor="employee-name">Nome completo *</label><input id="employee-name" value={formulario.nome} onChange={(e) => setFormulario({ ...formulario, nome: e.target.value })} maxLength={120} minLength={3} required /><label htmlFor="employee-email">E-mail *</label><input id="employee-email" type="email" value={formulario.email} onChange={(e) => setFormulario({ ...formulario, email: e.target.value })} maxLength={150} required /><label htmlFor="employee-phone">Telefone</label><input id="employee-phone" value={formulario.telefone} onChange={(e) => setFormulario({ ...formulario, telefone: e.target.value })} maxLength={20} /><div className="residents-modal-actions"><button type="button" className="residents-secondary-button" onClick={() => setEditando(null)} disabled={salvando}>Cancelar</button><button type="submit" className="residents-primary-button" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar alterações'}</button></div></form></section></div>}
  </div>
}
