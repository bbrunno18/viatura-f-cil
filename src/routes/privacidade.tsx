import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";
import { CANAL_PRIVACIDADE, NOME_FORNECEDOR } from "@/lib/legal";

export const Route = createFileRoute("/privacidade")({
  head: () => ({ meta: [{ title: "Política de Privacidade — Easy Patrol" }] }),
  component: Privacidade,
});

function Privacidade() {
  return (
    <LegalPage titulo="Política de Privacidade">
      <section>
        <h2>1. Quem é responsável pelos seus dados</h2>
        <p>
          O Easy Patrol é um sistema de controle de viaturas fornecido por {NOME_FORNECEDOR}. A
          empresa ou órgão que contratou o sistema e lhe deu acesso (a &ldquo;sua
          organização&rdquo;) decide quais dados são registrados e para quê, sendo a controladora
          dos dados. {NOME_FORNECEDOR} atua como operadora, tratando os dados apenas para manter o
          sistema funcionando, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018, LGPD).
        </p>
      </section>
      <section>
        <h2>2. Quais dados são tratados</h2>
        <ul>
          <li>
            <b>Conta:</b> nome, e-mail, empresa e papel de acesso. A senha é guardada de forma
            criptografada e nunca é visível para ninguém.
          </li>
          <li>
            <b>Condutores:</b> nome, CPF, CNH, validade da CNH e telefone, cadastrados pelo
            administrador da organização para identificar quem responde pela viatura.
          </li>
          <li>
            <b>Uso da viatura:</b> data, hora, quilometragem, local de saída e retorno, checklist,
            fotos do veículo e do hodômetro, assinatura digital e o Termo de Responsabilidade em
            PDF.
          </li>
          <li>
            <b>Localização:</b> coordenadas do celular,{" "}
            <u>somente enquanto há uma saída em aberto</u> e com o app aberto, para mostrar a
            viatura no mapa. Ao registrar o retorno, a posição ao vivo é apagada. Os pontos de saída
            e retorno permanecem no registro da utilização.
          </li>
          <li>
            <b>Gestão da frota:</b> abastecimentos, manutenções, multas, incidentes (com fotos),
            documentos do veículo e reservas.
          </li>
          <li>
            <b>Auditoria:</b> registro de quem fez qual ação e quando, para segurança e prestação de
            contas.
          </li>
        </ul>
        <p className="mt-2">
          Não coletamos dados de saúde, biometria, contatos, fotos da galeria, microfone, nem
          localização fora de uma saída em aberto.
        </p>
      </section>
      <section>
        <h2>3. Para que usamos e em que base legal</h2>
        <p>
          Usamos os dados para registrar saídas e retornos, responsabilizar o condutor pelo uso,
          controlar custos, manutenção e multas, localizar a viatura durante o uso e manter a
          segurança do sistema. As bases legais são a execução de contrato, o legítimo interesse da
          organização na gestão e proteção de seus veículos e o cumprimento de obrigações legais
          (por exemplo, identificar o condutor em uma infração de trânsito). Não usamos os dados
          para publicidade nem para criar perfis de comportamento.
        </p>
      </section>
      <section>
        <h2>4. Cookies, rastreadores e terceiros</h2>
        <ul>
          <li>
            O app <b>não usa</b> cookies de publicidade, estatísticas de terceiros, pixels de
            rastreamento nem ferramentas de análise de comportamento.
          </li>
          <li>
            Guardamos no seu aparelho apenas o necessário para funcionar: a sessão de login e suas
            preferências (tema, tamanho da letra, contraste). Por serem estritamente necessários,
            não dependem de consentimento; você pode apagá-los limpando os dados do navegador (isso
            encerra o login).
          </li>
          <li>
            As fontes de letra são hospedadas no próprio app. O mapa usa imagens do OpenStreetMap,
            que recebe seu endereço IP e a região exibida no mapa.
          </li>
          <li>
            Os dados ficam em provedores de infraestrutura em nuvem (banco de dados, armazenamento
            de arquivos e hospedagem). Esses provedores podem manter servidores fora do Brasil, com
            salvaguardas contratuais.
          </li>
          <li>Não vendemos nem compartilhamos dados com terceiros para fins comerciais.</li>
        </ul>
      </section>
      <section>
        <h2>5. Quem pode ver seus dados</h2>
        <p>
          Cada organização enxerga somente os próprios dados. Dentro dela, condutores veem o que é
          necessário para o seu trabalho e os administradores veem os registros da organização. A
          equipe técnica de {NOME_FORNECEDOR} só acessa dados quando necessário para suporte ou
          segurança.
        </p>
      </section>
      <section>
        <h2>6. Por quanto tempo guardamos</h2>
        <p>
          A posição ao vivo é apagada no retorno da viatura. Os demais registros são mantidos
          enquanto a organização usar o sistema ou pelo prazo exigido em lei e em contrato, e depois
          são excluídos ou anonimizados.
        </p>
      </section>
      <section>
        <h2>7. Seus direitos</h2>
        <p>
          Você pode pedir confirmação de que tratamos seus dados, acesso, correção, anonimização,
          portabilidade, informação sobre compartilhamento, eliminação de dados tratados com base em
          consentimento e revisão de decisões, conforme o art. 18 da LGPD. Na tela{" "}
          <b>Preferências &rarr; Privacidade e seus dados</b> você encontra um atalho para pedir
          cópia ou exclusão. Também pode escrever para{" "}
          <a className="text-primary underline" href={`mailto:${CANAL_PRIVACIDADE}`}>
            {CANAL_PRIVACIDADE}
          </a>{" "}
          ou ao administrador da sua organização. Se não for atendido, pode reclamar à Autoridade
          Nacional de Proteção de Dados (ANPD).
        </p>
      </section>
      <section>
        <h2>8. Como protegemos</h2>
        <p>
          Conexão criptografada (HTTPS), isolamento de dados entre organizações no banco de dados,
          arquivos privados com acesso temporário, controle de papéis e aprovação de contas, limites
          de uso e registro de ações. Nenhum sistema é 100% seguro; em caso de incidente relevante,
          a organização e os afetados serão avisados conforme a LGPD.
        </p>
      </section>
      <section>
        <h2>9. Crianças e adolescentes</h2>
        <p>O sistema é destinado a trabalhadores e condutores habilitados, maiores de 18 anos.</p>
      </section>
      <section>
        <h2>10. Mudanças neste texto</h2>
        <p>
          Quando houver mudança relevante, a data acima será atualizada e pediremos que você leia e
          aceite novamente.
        </p>
      </section>
    </LegalPage>
  );
}
