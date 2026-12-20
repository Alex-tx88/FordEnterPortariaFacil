import { useEffect, useState } from 'react'
import {
  Package, Plus, Search, RefreshCw, X, KeyRound,
  CheckCircle2, AlertCircle, Truck, UserRound,
} from 'lucide-react'
import { apiRequest } from '../services/api'
import { useAuth } from '../context/AuthContext'

const novoCadastro = {
  unidadeId: '',
  destinatarioId: '',
  transportadora: '',
  tipo: 'Pacote',
  codigoRastreio: '',
  observacao: '',
}

const novaRetirada = {
  retiradoPorNome: '',
  retiradoPorVinculo: '',
  pin: '',
  retiradaSemPin: false,
  motivoRetiradaSemPin: '',
}

function dataHora(valor) {
  if (!valor) return '—'
  const data = new Date(valor)
  return Number.isNaN(data.getTime())
    ? '—'
    : data.toLocaleString('pt-BR')
}

export default function Encomendas() {
  const { usuario } = useAuth()
  const ehOperador = ['PortariaSindico', 'Portaria', 'Funcionario'].includes(usuario?.perfil)

  const [encomendas, setEncomendas] = useState([])
  const [unidades, setUnidades] = useState([])
  const [moradores, setMoradores] = useState([])
  const [carregandoMoradores, setCarregandoMoradores] = useState(false)
  const [erroMoradores, setErroMoradores] = useState('')
  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [modal, setModal] = useState('')
  const [selecionada, setSelecionada] = useState(null)
  const [cadastro, setCadastro] = useState(novoCadastro)
  const [retirada, setRetirada] = useState(novaRetirada)
  const [pins, setPins] = useState({})
  const [consultandoPin, setConsultandoPin] = useState({})
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  async function carregarDados() {
    setCarregando(true)
    setErro('')

    try {
      const dados = await apiRequest('/Encomendas')
      setEncomendas(Array.isArray(dados) ? dados : [])

      if (ehOperador) {
        setCarregandoMoradores(true)
        setErroMoradores('')
        const [resultadoUnidades, resultadoMoradores] = await Promise.allSettled([
          apiRequest('/unidades'),
          apiRequest('/moradores/ativos'),
        ])

        if (resultadoUnidades.status === 'fulfilled') {
          setUnidades(Array.isArray(resultadoUnidades.value) ? resultadoUnidades.value : [])
        } else {
          setErro(resultadoUnidades.reason?.message || 'Não foi possível carregar as unidades.')
        }

        if (resultadoMoradores.status === 'fulfilled') {
          setMoradores(Array.isArray(resultadoMoradores.value) ? resultadoMoradores.value : [])
        } else {
          setMoradores([])
          setErroMoradores(resultadoMoradores.reason?.message || 'Não foi possível carregar os moradores. Tente novamente.')
        }
      }
    } catch (error) {
      setErro(error.message)
    } finally {
      setCarregandoMoradores(false)
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarDados()
  }, [])

  const moradoresDaUnidade = moradores.filter(
    (morador) => Number(morador.unidadeId) === Number(cadastro.unidadeId),
  )

  function abrirCadastro() {
    setCadastro(novoCadastro)
    setErro('')
    setModal('cadastro')
  }

  function abrirRetirada(encomenda) {
    setSelecionada(encomenda)
    setRetirada(novaRetirada)
    setErro('')
    setModal('retirada')
  }

  function fecharModal() {
    if (salvando) return
    setModal('')
    setSelecionada(null)
    setErro('')
  }

  async function cadastrar(event) {
    event.preventDefault()
    setErro('')
    setSucesso('')

    if (!cadastro.unidadeId || !cadastro.destinatarioId) {
      setErro('Selecione a unidade e o morador destinatário.')
      return
    }

    setSalvando(true)

    try {
      await apiRequest('/Encomendas', {
        method: 'POST',
        body: JSON.stringify({
          unidadeId: Number(cadastro.unidadeId),
          destinatarioId: Number(cadastro.destinatarioId),
          transportadora: cadastro.transportadora.trim(),
          tipo: cadastro.tipo.trim(),
          codigoRastreio: cadastro.codigoRastreio.trim() || null,
          observacao: cadastro.observacao.trim() || null,
        }),
      })

      setModal('')
      setCadastro(novoCadastro)
      setSucesso('Encomenda cadastrada com sucesso.')
      await carregarDados()
    } catch (error) {
      setErro(error.message)
    } finally {
      setSalvando(false)
    }
  }

  async function registrarRetirada(event) {
    event.preventDefault()
    setErro('')
    setSucesso('')

    if (!retirada.retiradoPorNome.trim() || !retirada.retiradoPorVinculo.trim()) {
      setErro('Informe o nome e o vínculo de quem está retirando.')
      return
    }

    if (!retirada.retiradaSemPin && !/^\d{4}$/.test(retirada.pin)) {
      setErro('Informe o PIN de quatro dígitos.')
      return
    }

    if (retirada.retiradaSemPin && retirada.motivoRetiradaSemPin.trim().length < 5) {
      setErro('Informe o motivo da retirada sem PIN.')
      return
    }

    setSalvando(true)

    try {
      await apiRequest(`/Encomendas/${selecionada.id}/retirada`, {
        method: 'PUT',
        body: JSON.stringify({
          retiradoPorNome: retirada.retiradoPorNome.trim(),
          retiradoPorVinculo: retirada.retiradoPorVinculo.trim(),
          pin: retirada.retiradaSemPin ? null : Number(retirada.pin),
          retiradaSemPin: retirada.retiradaSemPin,
          motivoRetiradaSemPin: retirada.retiradaSemPin
            ? retirada.motivoRetiradaSemPin.trim()
            : null,
        }),
      })

      setModal('')
      setSelecionada(null)
      setSucesso('Retirada registrada com sucesso.')
      await carregarDados()
    } catch (error) {
      setErro(error.message)
    } finally {
      setSalvando(false)
    }
  }

  async function consultarPin(encomenda) {
    setErro('')
    setSucesso('')
    setConsultandoPin((atual) => ({ ...atual, [encomenda.id]: true }))

    try {
      const resultado = await apiRequest(`/Encomendas/${encomenda.id}/pin`)
      setPins((atual) => ({ ...atual, [encomenda.id]: resultado.pin }))
    } catch (error) {
      setErro(error.message)
    } finally {
      setConsultandoPin((atual) => ({ ...atual, [encomenda.id]: false }))
    }
  }

  const filtradas = encomendas.filter((item) => {
    const termo = busca.toLowerCase()
    return [
      item.transportadora,
      item.tipo,
      item.unidade,
      item.destinatario,
      item.codigoRastreio,
      item.status,
    ].some((campo) => String(campo || '').toLowerCase().includes(termo))
  })

  const aguardando = encomendas.filter((item) => item.status === 'Aguardando').length
  const retiradas = encomendas.filter((item) => item.status === 'Retirada').length

  return (
    <div className="packages-page">
      <div className="packages-heading">
        <div>
          <h2>Gestão de encomendas</h2>
          <p>
            {ehOperador
              ? 'Registre recebimentos e acompanhe as retiradas.'
              : 'Acompanhe suas encomendas recebidas na portaria.'}
          </p>
        </div>

        {ehOperador && (
          <button className="packages-primary" onClick={abrirCadastro}>
            <Plus size={18} /> Nova encomenda
          </button>
        )}
      </div>

      {sucesso && (
        <div className="packages-alert packages-success">
          <CheckCircle2 size={18} /> {sucesso}
          <button onClick={() => setSucesso('')}><X size={16} /></button>
        </div>
      )}

      {erro && !modal && (
        <div className="packages-alert packages-error">
          <AlertCircle size={18} /> {erro}
          <button onClick={() => setErro('')}><X size={16} /></button>
        </div>
      )}

      <div className="packages-stats">
        <article>
          <span>Total de encomendas</span>
          <strong>{carregando ? '—' : encomendas.length}</strong>
        </article>
        <article>
          <span>Aguardando retirada</span>
          <strong>{carregando ? '—' : aguardando}</strong>
        </article>
        <article>
          <span>Já retiradas</span>
          <strong>{carregando ? '—' : retiradas}</strong>
        </article>
      </div>

      <div className="packages-toolbar">
        <label className="packages-search">
          <Search size={18} />
          <input
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar encomendas..."
          />
        </label>
        <button
          className="packages-refresh"
          onClick={carregarDados}
          disabled={carregando}
          title="Atualizar"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {carregando ? (
        <div className="packages-empty">
          <RefreshCw className="packages-spin" size={25} />
          <p>Carregando encomendas...</p>
        </div>
      ) : filtradas.length === 0 ? (
        <div className="packages-empty">
          <Package size={38} />
          <strong>Nenhuma encomenda encontrada</strong>
          <p>
            {busca
              ? 'Tente pesquisar com outro termo.'
              : 'As encomendas aparecerão aqui quando forem cadastradas.'}
          </p>
        </div>
      ) : (
        <div className="packages-list">
          {filtradas.map((item) => (
            <article className="packages-card" key={item.id}>
              <div className="packages-icon">
                <Package size={22} />
              </div>

              <div className="packages-content">
                <div className="packages-card-top">
                  <span className={`packages-status ${
                    item.status === 'Aguardando' ? 'is-waiting' : 'is-done'
                  }`}>
                    {item.status === 'Aguardando' ? 'Aguardando retirada' : item.status}
                  </span>
                  <span className="packages-date">
                    Recebida: {dataHora(item.recebidaEm)}
                  </span>
                </div>

                <h3>{item.tipo || 'Encomenda'} — {item.transportadora}</h3>

                <div className="packages-details">
                  {ehOperador && (
                    <>
                      <span><UserRound size={14} /> {item.destinatario || 'Destinatário não informado'}</span>
                      <span>Unidade: {item.unidade || '—'}</span>
                    </>
                  )}
                  {item.codigoRastreio && <span>Rastreio: {item.codigoRastreio}</span>}
                  {item.observacao && <span>Observação: {item.observacao}</span>}
                </div>

                {!ehOperador && item.status === 'Aguardando' && (
                  <div className="packages-pin-area">
                    {pins[item.id] ? (
                      <div className="packages-pin">
                        <KeyRound size={17} />
                        <span>Seu PIN de retirada:</span>
                        <strong>{pins[item.id]}</strong>
                      </div>
                    ) : (
                      <button
                        className="packages-pin-button"
                        onClick={() => consultarPin(item)}
                        disabled={consultandoPin[item.id]}
                      >
                        <KeyRound size={16} />
                        {consultandoPin[item.id] ? 'Consultando...' : 'Consultar PIN de retirada'}
                      </button>
                    )}
                  </div>
                )}

                {item.status === 'Retirada' && (
                  <p className="packages-withdrawn">
                    Retirada em {dataHora(item.retiradaEm)}
                    {item.retiradoPorNome ? ` por ${item.retiradoPorNome}` : ''}
                  </p>
                )}
              </div>

              {ehOperador && item.status === 'Aguardando' && (
                <button
                  className="packages-withdraw-button"
                  onClick={() => abrirRetirada(item)}
                >
                  Registrar retirada
                </button>
              )}
            </article>
          ))}
        </div>
      )}

      {modal && (
        <div className="packages-overlay" onMouseDown={fecharModal}>
          <section
            className="packages-modal"
            role="dialog"
            aria-modal="true"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="packages-modal-header">
              <div>
                <span>GESTÃO DE ENCOMENDAS</span>
                <h2>{modal === 'cadastro' ? 'Cadastrar encomenda' : 'Registrar retirada'}</h2>
              </div>
              <button onClick={fecharModal} disabled={salvando}><X size={21} /></button>
            </div>

            {modal === 'cadastro' ? (
              <form onSubmit={cadastrar}>
                <label>Unidade *</label>
                <select
                  value={cadastro.unidadeId}
                  onChange={(event) => setCadastro({
                    ...cadastro,
                    unidadeId: event.target.value,
                    destinatarioId: '',
                  })}
                  required
                >
                  <option value="">Selecione a unidade</option>
                  {unidades.filter((u) => u.ativa).map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.identificacao}{u.bloco ? ` - ${u.bloco}` : ''}
                    </option>
                  ))}
                </select>

                <label>Morador destinatário *</label>
                <select
                  value={cadastro.destinatarioId}
                  onChange={(event) => setCadastro({ ...cadastro, destinatarioId: event.target.value })}
                  required
                  disabled={!cadastro.unidadeId || carregandoMoradores || Boolean(erroMoradores)}
                >
                  <option value="">
                    {carregandoMoradores ? 'Carregando moradores...' : 'Selecione o morador'}
                  </option>
                  {moradoresDaUnidade.map((m) => (
                    <option key={m.id} value={m.id}>{m.nome}</option>
                  ))}
                </select>

                <label>Transportadora *</label>
                <input
                  value={cadastro.transportadora}
                  onChange={(event) => setCadastro({ ...cadastro, transportadora: event.target.value })}
                  maxLength={100}
                  placeholder="Ex.: Correios, Amazon, Mercado Livre"
                  required
                />

                <label>Tipo de encomenda *</label>
                <input
                  value={cadastro.tipo}
                  onChange={(event) => setCadastro({ ...cadastro, tipo: event.target.value })}
                  maxLength={50}
                  placeholder="Ex.: Pacote, caixa, documento"
                  required
                />

                <label>Código de rastreio</label>
                <input
                  value={cadastro.codigoRastreio}
                  onChange={(event) => setCadastro({ ...cadastro, codigoRastreio: event.target.value })}
                  maxLength={100}
                  placeholder="Opcional"
                />

                <label>Observação</label>
                <textarea
                  value={cadastro.observacao}
                  onChange={(event) => setCadastro({ ...cadastro, observacao: event.target.value })}
                  maxLength={500}
                  rows={3}
                  placeholder="Informações adicionais..."
                />

                {unidades.filter((u) => u.ativa).length === 0 && (
                  <p className="packages-hint">Cadastre uma unidade ativa antes de registrar encomendas.</p>
                )}

                {cadastro.unidadeId && erroMoradores && (
                  <p className="packages-hint packages-hint-error" role="alert">{erroMoradores}</p>
                )}

                {cadastro.unidadeId && !erroMoradores && carregandoMoradores && (
                  <p className="packages-hint" role="status">Carregando moradores da unidade...</p>
                )}

                {cadastro.unidadeId && !erroMoradores && !carregandoMoradores && moradoresDaUnidade.length === 0 && (
                  <p className="packages-hint">Não há moradores ativos cadastrados nesta unidade.</p>
                )}

                {erro && <div className="packages-alert packages-error"><AlertCircle size={17} />{erro}</div>}

                <div className="packages-modal-actions">
                  <button type="button" className="packages-secondary" onClick={fecharModal}>Cancelar</button>
                  <button
                    className="packages-primary"
                    disabled={salvando || carregandoMoradores || Boolean(erroMoradores) || unidades.filter((u) => u.ativa).length === 0 || moradoresDaUnidade.length === 0}
                  >
                    {salvando ? 'Cadastrando...' : 'Cadastrar encomenda'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={registrarRetirada}>
                <div className="packages-selected">
                  <Package size={19} />
                  <div>
                    <strong>{selecionada?.tipo} — {selecionada?.transportadora}</strong>
                    <span>{selecionada?.destinatario} · Unidade {selecionada?.unidade}</span>
                  </div>
                </div>

                <label>Nome de quem está retirando *</label>
                <input
                  value={retirada.retiradoPorNome}
                  onChange={(event) => setRetirada({ ...retirada, retiradoPorNome: event.target.value })}
                  maxLength={120}
                  minLength={3}
                  required
                />

                <label>Vínculo com o morador *</label>
                <input
                  value={retirada.retiradoPorVinculo}
                  onChange={(event) => setRetirada({ ...retirada, retiradoPorVinculo: event.target.value })}
                  maxLength={80}
                  minLength={2}
                  placeholder="Ex.: Próprio morador, cônjuge, familiar"
                  required
                />

                <label className="packages-checkbox">
                  <input
                    type="checkbox"
                    checked={retirada.retiradaSemPin}
                    onChange={(event) => setRetirada({
                      ...retirada,
                      retiradaSemPin: event.target.checked,
                      pin: '',
                    })}
                  />
                  Registrar retirada sem PIN
                </label>

                {!retirada.retiradaSemPin ? (
                  <>
                    <label>PIN informado pelo morador *</label>
                    <input
                      inputMode="numeric"
                      maxLength={4}
                      value={retirada.pin}
                      onChange={(event) => setRetirada({
                        ...retirada,
                        pin: event.target.value.replace(/\D/g, '').slice(0, 4),
                      })}
                      placeholder="4 dígitos"
                      required
                    />
                  </>
                ) : (
                  <>
                    <label>Motivo da retirada sem PIN *</label>
                    <textarea
                      value={retirada.motivoRetiradaSemPin}
                      onChange={(event) => setRetirada({ ...retirada, motivoRetiradaSemPin: event.target.value })}
                      minLength={5}
                      maxLength={500}
                      rows={3}
                      required
                    />
                  </>
                )}

                {erro && <div className="packages-alert packages-error"><AlertCircle size={17} />{erro}</div>}

                <div className="packages-modal-actions">
                  <button type="button" className="packages-secondary" onClick={fecharModal}>Cancelar</button>
                  <button className="packages-primary" disabled={salvando}>
                    {salvando ? 'Registrando...' : 'Confirmar retirada'}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
