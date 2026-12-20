
import { Link } from 'react-router-dom'

export default function Privacidade({ embutida = false, aoVoltar }) {
  return (
    <main className={embutida ? 'privacidade-page privacidade-inline' : 'privacidade-page'}>
      <article className={embutida ? 'privacidade-card privacidade-card-inline' : 'privacidade-card'}>
        {embutida ? (
          <button type="button" className="privacidade-voltar privacidade-voltar-button" onClick={aoVoltar}>
            ← Voltar ao cadastro
          </button>
        ) : (
          <Link to="/login" className="privacidade-voltar">
            ← Voltar ao login
          </Link>
        )}

        <span className="privacidade-label">PORTARIAFÁCIL</span>
        <h1>Política de Privacidade</h1>
        <p className="privacidade-atualizacao">
          Versão 1.0 — 18 de dezembro de 2026
        </p>

        <p>
          A sua privacidade é importante. Esta Política explica como o
          PortariaFácil trata os dados pessoais utilizados na administração
          e no funcionamento do condomínio.
        </p>

        <h2>1. Quem é responsável pelos dados?</h2>
        <p>
          O controlador dos dados pessoais é o condomínio responsável pela
          utilização do PortariaFácil, representado por sua administração.
        </p>
        <p>
          <strong>Condomínio:</strong> [Informar nome do condomínio]
          <br />
          <strong>Responsável:</strong> [Informar responsável]
          <br />
          <strong>Contato para privacidade:</strong> [Informar e-mail ou canal
          de atendimento]
        </p>

        <h2>2. Quais dados podem ser tratados?</h2>
        <p>Dependendo das funcionalidades utilizadas, poderão ser tratados:</p>
        <ul>
          <li>Nome, e-mail e telefone;</li>
          <li>Número da unidade e informações de moradores;</li>
          <li>Registros de visitantes e entregas;</li>
          <li>Informações sobre reservas de espaços;</li>
          <li>Registros de acesso, operações e atividades no sistema.</li>
        </ul>

        <h2>3. Para quais finalidades?</h2>
        <ul>
          <li>Identificar e autenticar usuários;</li>
          <li>Administrar unidades e moradores;</li>
          <li>Controlar registros de visitantes e encomendas;</li>
          <li>Gerenciar reservas e comunicados;</li>
          <li>Manter a segurança e a rastreabilidade das operações;</li>
          <li>Atender obrigações legais e solicitações legítimas.</li>
        </ul>

        <h2>4. Qual é a base legal?</h2>
        <p>
          O tratamento poderá ocorrer conforme as bases legais aplicáveis da
          Lei nº 13.709/2018 (LGPD), como cumprimento de obrigação legal,
          execução de contrato ou procedimentos relacionados, legítimo
          interesse, exercício regular de direitos e consentimento, quando
          aplicável.
        </p>

        <h2>5. Compartilhamento de dados</h2>
        <p>
          Os dados poderão ser acessados por pessoas autorizadas da
          administração e por prestadores de serviços necessários à operação
          do sistema, sempre observadas as finalidades informadas e as
          medidas de proteção aplicáveis.
        </p>

        <h2>6. Armazenamento e segurança</h2>
        <p>
          Os dados serão armazenados pelo período necessário às finalidades
          do tratamento ou conforme obrigações legais aplicáveis. São
          adotadas medidas técnicas e administrativas para reduzir riscos
          de acesso não autorizado, perda ou uso indevido.
        </p>

        <h2>7. Direitos dos titulares</h2>
        <p>
          Nos termos da LGPD, o titular poderá solicitar confirmação do
          tratamento, acesso, correção, anonimização, bloqueio ou eliminação
          de dados, informações sobre compartilhamento e demais direitos
          previstos na legislação, observadas as hipóteses legais.
        </p>
        <p>
          Para exercer seus direitos, entre em contato pelo canal de
          privacidade indicado nesta Política.
        </p>

        <h2>8. Atualizações desta Política</h2>
        <p>
          Esta Política poderá ser atualizada para refletir mudanças no
          sistema, nas operações de tratamento ou na legislação. A versão
          vigente ficará disponível nesta página.
        </p>

        <footer className="privacidade-footer">
          PortariaFácil — Gestão e organização condominial.
        </footer>
      </article>
    </main>
  )
}
