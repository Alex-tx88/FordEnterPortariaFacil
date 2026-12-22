
import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, ShieldCheck, Building2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { apiRequest } from '../services/api'
import Privacidade from './Privacidade'

const cadastroInicial = {
  nome: '',
  email: '',
  telefone: '',
  senha: '',
  perfil: 'Morador',
  unidadeId: '',
  codigoAcesso: '',
  aceitouPoliticaPrivacidade: false,
}

export default function Login() {
  const { login, cadastrar, autenticado } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [modo, setModo] = useState(
    window.location.pathname === '/redefinir-senha' ? 'redefinir' : 'login'
  )

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [cadastro, setCadastro] = useState(cadastroInicial)
  const [unidadesCadastro, setUnidadesCadastro] = useState([])
  const [carregandoUnidades, setCarregandoUnidades] = useState(false)
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [origemPolitica, setOrigemPolitica] = useState('cadastro')

  const abortControllerRef = useRef(null)
  const requestIdRef = useRef(0)
  const emAndamentoRef = useRef(false)

  function cancelarRequisicaoAtual() {
    requestIdRef.current += 1
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    emAndamentoRef.current = false
    setCarregando(false)
  }

  function iniciarRequisicao() {
    if (emAndamentoRef.current) return null
    const controller = new AbortController()
    const requestId = requestIdRef.current + 1
    requestIdRef.current = requestId
    abortControllerRef.current = controller
    emAndamentoRef.current = true
    setCarregando(true)
    return { controller, requestId }
  }

  function finalizarRequisicao(requestId) {
    if (requestIdRef.current !== requestId) return
    abortControllerRef.current = null
    emAndamentoRef.current = false
    setCarregando(false)
  }

  useEffect(() => {
    return () => {
      requestIdRef.current += 1
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
        abortControllerRef.current = null
      }
      emAndamentoRef.current = false
    }
  }, [])

  useEffect(() => {
    if (modo !== 'cadastro') return undefined

    let ativo = true
    const controller = new AbortController()
    setCarregandoUnidades(true)
    apiRequest('/unidades/ativas', { signal: controller.signal })
      .then((dados) => {
        if (ativo) setUnidadesCadastro(Array.isArray(dados) ? dados : [])
      })
      .catch((error) => {
        if (ativo && error?.name !== 'AbortError') {
          setErro(error.message || 'Não foi possível carregar as unidades.')
        }
      })
      .finally(() => {
        if (ativo) setCarregandoUnidades(false)
      })

    return () => {
      ativo = false
      controller.abort()
    }
  }, [modo])

  if (autenticado) return <Navigate to="/inicio" replace />

  function destino(perfil) {
    if (perfil === 'PortariaSindico') return '/sindico'
    if (perfil === 'Portaria' || perfil === 'Funcionario') return '/portaria'
    return '/morador'
  }

  async function handleLogin(event) {
    event.preventDefault()
    if (emAndamentoRef.current) return

    const emailLimpo = email.trim()
    if (!emailLimpo || !senha) {
      setErro('Informe seu e-mail e sua senha.')
      return
    }

    setErro('')
    setSucesso('')
    const req = iniciarRequisicao()
    if (!req) return

    try {
      const resultado = await login(emailLimpo, senha, { signal: req.controller.signal })
      if (requestIdRef.current !== req.requestId) return
      navigate(destino(resultado.perfil), { replace: true })
    } catch (error) {
      if (requestIdRef.current !== req.requestId || error?.name === 'AbortError') return
      setErro(error.message || 'Não foi possível entrar.')
    } finally {
      finalizarRequisicao(req.requestId)
    }
  }

  async function handleCadastro(event) {
    event.preventDefault()
    if (emAndamentoRef.current) return

    setErro('')
    setSucesso('')

    if (!cadastro.aceitouPoliticaPrivacidade) {
      setErro('É necessário confirmar a leitura da Política de Privacidade.')
      return
    }

    if (cadastro.perfil === 'Morador' && !cadastro.unidadeId) {
      setErro('Selecione a unidade do morador.')
      return
    }

    const req = iniciarRequisicao()
    if (!req) return

    try {
      await cadastrar(
        {
          ...cadastro,
          nome: cadastro.nome.trim(),
          email: cadastro.email.trim(),
          telefone: cadastro.telefone.trim() || null,
          unidadeId: cadastro.perfil === 'Morador' ? Number(cadastro.unidadeId) : null,
          aceitouPoliticaPrivacidade: true,
          codigoAcesso: cadastro.codigoAcesso || null,
        },
        { signal: req.controller.signal },
      )

      if (requestIdRef.current !== req.requestId) return

      const resultado = await login(cadastro.email.trim(), cadastro.senha, {
        signal: req.controller.signal,
      })

      if (requestIdRef.current !== req.requestId) return
      navigate(destino(resultado.perfil), { replace: true })
    } catch (error) {
      if (requestIdRef.current !== req.requestId || error?.name === 'AbortError') return
      setErro(error.message || 'Não foi possível concluir o cadastro.')
    } finally {
      finalizarRequisicao(req.requestId)
    }
  }

  function abrirCadastro() {
    cancelarRequisicaoAtual()
    setModo('cadastro')
    setErro('')
    setSucesso('')
  }

  function abrirLogin() {
    cancelarRequisicaoAtual()
    setModo('login')
    setErro('')
    setSucesso('')
  }

  function abrirPrivacidade() {
    cancelarRequisicaoAtual()
    setOrigemPolitica(modo)
    setErro('')
    setSucesso('')
    setModo('privacidade')
  }

  function voltarPrivacidade() {
    cancelarRequisicaoAtual()
    setModo(origemPolitica === 'login' ? 'login' : 'cadastro')
  }

  async function recuperarSenha(event) {
    event.preventDefault()
    if (emAndamentoRef.current) return

    const emailLimpo = email.trim()
    if (!emailLimpo) {
      setErro('Informe o e-mail cadastrado.')
      return
    }

    setErro('')
    setSucesso('')
    const req = iniciarRequisicao()
    if (!req) return

    try {
      const resposta = await apiRequest('/auth/esqueci-senha', {
        method: 'POST',
        body: JSON.stringify({ email: emailLimpo }),
        signal: req.controller.signal,
        timeoutMs: 20000,
      })

      if (requestIdRef.current !== req.requestId) return
      setSucesso(
        resposta?.mensagem ||
          'Se existir uma conta com esse e-mail, enviaremos um link para redefinir a senha.',
      )
    } catch (error) {
      if (requestIdRef.current !== req.requestId || error?.name === 'AbortError') return
      setErro(error.message || 'Não foi possível solicitar a recuperação de senha.')
    } finally {
      finalizarRequisicao(req.requestId)
    }
  }

  async function redefinirSenha(event) {
    event.preventDefault()
    if (emAndamentoRef.current) return

    setErro('')
    setSucesso('')

    const emailLink = searchParams.get('email')
    const tokenLink = searchParams.get('token')

    if (!emailLink || !tokenLink) {
      setErro('O link de redefinição está incompleto ou inválido. Solicite uma nova recuperação.')
      return
    }

    if (novaSenha.length < 8) {
      setErro('A senha deve ter pelo menos 8 caracteres.')
      return
    }

    if (novaSenha !== confirmarSenha) {
      setErro('As senhas não conferem.')
      return
    }

    const req = iniciarRequisicao()
    if (!req) return

    try {
      const resposta = await apiRequest('/auth/redefinir-senha', {
        method: 'POST',
        body: JSON.stringify({
          email: emailLink,
          token: tokenLink,
          novaSenha,
        }),
        signal: req.controller.signal,
        timeoutMs: 20000,
      })

      if (requestIdRef.current !== req.requestId) return
      setSucesso(resposta?.mensagem || 'Senha redefinida com sucesso. Você já pode entrar.')
      setModo('login')
      setSenha('')
      setNovaSenha('')
      setConfirmarSenha('')
      navigate('/login', { replace: true })
    } catch (error) {
      if (requestIdRef.current !== req.requestId || error?.name === 'AbortError') return
      setErro(error.message || 'Não foi possível redefinir a senha.')
    } finally {
      finalizarRequisicao(req.requestId)
    }
  }

  function recuperarSenhaAbrir() {
    cancelarRequisicaoAtual()
    setModo('recuperacao')
    setErro('')
    setSucesso('')
  }

  return (
    <main className="login-page">
      <section className="login-brand">
        <div className="brand-logo">
          <Building2 size={30} />
        </div>

        <h1>PortariaFácil</h1>
        <p>Gestão condominial simples, segura e organizada.</p>

        <div className="brand-footer">
          <ShieldCheck size={18} />
          <span>Ambiente seguro para seu condomínio</span>
        </div>
      </section>

      <section className={`login-panel ${modo === 'recuperacao' ? 'recovery-panel' : ''}`}>
        <div className={modo === 'privacidade' ? 'login-card login-card-policy' : 'login-card'}>
          <span className="eyebrow">
            {modo === 'login'
              ? 'BEM-VINDO DE VOLTA'
              : modo === 'cadastro'
                ? 'FAÇA PARTE DO CONDOMÍNIO'
                : modo === 'privacidade'
                  ? 'LGPD'
                  : 'RECUPERAÇÃO DE ACESSO'}
          </span>

          <h2>
            {modo === 'login'
              ? 'Acesse sua conta'
              : modo === 'cadastro'
                ? 'Criar uma conta'
                : modo === 'privacidade'
                  ? 'Política de Privacidade'
                  : modo === 'redefinir'
                    ? 'Crie uma nova senha'
                    : 'Esqueceu sua senha?'}
          </h2>

          <p className="login-description">
            {modo === 'login'
              ? 'Entre com seus dados para continuar.'
              : modo === 'cadastro'
                ? 'Informe seus dados e escolha o tipo de acesso.'
                : modo === 'privacidade'
                  ? 'Consulte as informações antes de concluir o cadastro.'
                  : modo === 'redefinir'
                    ? 'Escolha uma senha nova para sua conta.'
                    : 'Informe o e-mail associado à sua conta para receber um link de redefinição.'}
          </p>

          {modo === 'privacidade' && (
            <Privacidade embutida aoVoltar={voltarPrivacidade} />
          )}

          {modo === 'login' && (
            <form onSubmit={handleLogin}>
              <label htmlFor="email">E-mail</label>

              <input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
              />

              <label htmlFor="senha">Senha</label>

              <div className="password-field">
                <input
                  id="senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  placeholder="Digite sua senha"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {mostrarSenha ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              <button
                type="button"
                className="login-link-button"
                onClick={recuperarSenhaAbrir}
              >
                Esqueci minha senha
              </button>

              {erro && (
                <div className="login-error" role="alert">
                  {erro}
                </div>
              )}

              {sucesso && (
                <div className="login-success" role="status" aria-live="polite">
                  {sucesso}
                </div>
              )}

              <button
                className="login-submit"
                type="submit"
                disabled={carregando}
              >
                {carregando ? 'Entrando...' : 'Entrar na plataforma'}
              </button>

              <p className="lgpd-login-notice">
                Ao utilizar o PortariaFácil, consulte nossa{' '}
                <button
                  type="button"
                  className="lgpd-inline-link"
                  onClick={abrirPrivacidade}
                >
                  Política de Privacidade
                </button>.
              </p>
            </form>
          )}

          {modo === 'cadastro' && (
            <form className="signup-form" onSubmit={handleCadastro}>
              <div className="signup-field">
                <label htmlFor="cad-nome">Nome completo *</label>

                <input
                  id="cad-nome"
                  value={cadastro.nome}
                  onChange={(e) =>
                    setCadastro({ ...cadastro, nome: e.target.value })
                  }
                  minLength={3}
                  maxLength={120}
                  required
                />
              </div>

              <div className="signup-field">
                <label htmlFor="cad-email">E-mail *</label>

                <input
                  id="cad-email"
                  type="email"
                  value={cadastro.email}
                  onChange={(e) =>
                    setCadastro({ ...cadastro, email: e.target.value })
                  }
                  maxLength={150}
                  required
                />
              </div>

              <div className="signup-field">
                <label htmlFor="cad-telefone">Telefone (opcional)</label>

                <input
                  id="cad-telefone"
                  value={cadastro.telefone}
                  onChange={(e) =>
                    setCadastro({ ...cadastro, telefone: e.target.value })
                  }
                  maxLength={20}
                />
              </div>

              <div className="signup-field">
                <label htmlFor="cad-perfil">Tipo de acesso *</label>
                <select id="cad-perfil" value={cadastro.perfil} onChange={(e) => setCadastro({ ...cadastro, perfil: e.target.value, unidadeId: e.target.value === 'Morador' ? cadastro.unidadeId : '', codigoAcesso: '' })}>
                  <option value="Morador">Morador</option>
                  <option value="Funcionario">Funcionário da portaria</option>
                  <option value="Sindico">Síndico (primeiro acesso)</option>
                </select>
              </div>
              {cadastro.perfil === 'Sindico' && <>
                <div className="signup-field signup-field-wide">
                  <label htmlFor="cad-codigo">Código de configuração inicial *</label>
                  <input id="cad-codigo" type="password" autoComplete="off" value={cadastro.codigoAcesso} onChange={(e) => setCadastro({ ...cadastro, codigoAcesso: e.target.value })} required />
                  <p className="login-description">O primeiro acesso de síndico exige o código bootstrap configurado pelo administrador do sistema.</p>
                </div>
              </>}

              {cadastro.perfil === 'Morador' && (
                <div className="signup-field">
                  <label htmlFor="cad-unidade">Unidade *</label>
                  <select
                    id="cad-unidade"
                    value={cadastro.unidadeId}
                    onChange={(e) => setCadastro({ ...cadastro, unidadeId: e.target.value })}
                    required
                    disabled={carregandoUnidades || unidadesCadastro.length === 0}
                  >
                    <option value="">
                      {carregandoUnidades ? 'Carregando unidades...' : 'Selecione uma unidade'}
                    </option>
                    {unidadesCadastro.map((unidade) => (
                      <option key={unidade.id} value={unidade.id}>
                        {unidade.identificacao}{unidade.bloco ? ` — Bloco ${unidade.bloco}` : ''}
                      </option>
                    ))}
                  </select>
                  {!carregandoUnidades && unidadesCadastro.length === 0 && (
                    <p className="login-description">Não há unidades ativas disponíveis para cadastro.</p>
                  )}
                </div>
              )}

              <div className="signup-field">
                <label htmlFor="cad-senha">
                  Senha * (mínimo 8 caracteres)
                </label>

                <div className="password-field">
                  <input
                    id="cad-senha"
                    type={mostrarSenha ? 'text' : 'password'}
                    value={cadastro.senha}
                    onChange={(e) =>
                      setCadastro({ ...cadastro, senha: e.target.value })
                    }
                    minLength={8}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setMostrarSenha(!mostrarSenha)}
                    aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {mostrarSenha ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <div className="lgpd-accept">
                <input
                  id="aceitou-politica"
                  type="checkbox"
                  checked={cadastro.aceitouPoliticaPrivacidade}
                  onChange={(e) =>
                    setCadastro({
                      ...cadastro,
                      aceitouPoliticaPrivacidade: e.target.checked,
                    })
                  }
                  required
                />

                <label htmlFor="aceitou-politica">
                  Li e estou ciente da{' '}
                  <button
                    type="button"
                    className="lgpd-inline-link"
                    onClick={abrirPrivacidade}
                  >
                    Política de Privacidade
                  </button>.
                </label>
              </div>

              {erro && (
                <div className="login-error" role="alert">
                  {erro}
                </div>
              )}

              <button
                className="login-submit"
                type="submit"
                disabled={carregando}
              >
                {carregando ? 'Criando conta...' : 'Criar minha conta'}
              </button>
            </form>
          )}

          {modo === 'recuperacao' && (
            <form className="recovery-form" onSubmit={recuperarSenha}>
              <label htmlFor="rec-email">E-mail cadastrado</label>

              <input
                id="rec-email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />

              {erro && (
                <div className="login-error" role="alert">
                  {erro}
                </div>
              )}

              {sucesso && (
                <div className="login-success" role="status" aria-live="polite">
                  {sucesso}
                </div>
              )}

              <button
                className="login-submit"
                type="submit"
                disabled={carregando}
              >
                {carregando ? 'Enviando...' : 'Enviar link de recuperação'}
              </button>

              <button
                type="button"
                className="login-link-button"
                onClick={abrirLogin}
              >
                ← Voltar para o login
              </button>
            </form>
          )}

          {modo === 'redefinir' && (
            <form className="reset-password-form" onSubmit={redefinirSenha}>
              <label htmlFor="nova-senha">
                Nova senha (mínimo 8 caracteres)
              </label>

              <input
                id="nova-senha"
                type="password"
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                minLength={8}
                autoComplete="new-password"
                required
              />

              <label htmlFor="confirmar-senha">
                Confirme a nova senha
              </label>

              <input
                id="confirmar-senha"
                type="password"
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                minLength={8}
                autoComplete="new-password"
                required
              />

              {erro && (
                <div className="login-error" role="alert">
                  {erro}
                </div>
              )}

              <button
                className="login-submit"
                type="submit"
                disabled={carregando}
              >
                {carregando ? 'Salvando...' : 'Redefinir senha'}
              </button>

              <button
                type="button"
                className="login-link-button"
                onClick={() => {
                  abrirLogin()
                  navigate('/login', { replace: true })
                }}
              >
                Voltar para o login
              </button>
            </form>
          )}

          {modo === 'recuperacao' ? null : modo !== 'login' && modo !== 'privacidade' ? (
            <p className="login-help">
              Já possui uma conta?{' '}
              <button
                type="button"
                className="login-link-button"
                onClick={abrirLogin}
              >
                Entrar
              </button>
            </p>
          ) : (
            <p className="login-help">
              Ainda não tem uma conta?{' '}
              <button
                type="button"
                className="login-link-button"
                onClick={abrirCadastro}
              >
                Criar conta
              </button>
            </p>
          )}
        </div>

        <footer className="login-copyright">
          © {new Date().getFullYear()} PortariaFácil
        </footer>
      </section>
    </main>
  )
}
