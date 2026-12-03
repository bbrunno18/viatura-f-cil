import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";
import { NOME_FORNECEDOR } from "@/lib/legal";

export const Route = createFileRoute("/termos")({
  head: () => ({ meta: [{ title: "Termos de Uso — Easy Patrol" }] }),
  component: Termos,
});

function Termos() {
  return (
    <LegalPage titulo="Termos de Uso">
      <section>
        <h2>1. O que é o Easy Patrol</h2>
        <p>
          Sistema para controlar saídas, retornos, vistorias, abastecimentos, manutenções, multas,
          incidentes e localização de viaturas, fornecido por {NOME_FORNECEDOR} à sua organização.
        </p>
      </section>
      <section>
        <h2>2. Sua conta</h2>
        <ul>
          <li>O acesso é pessoal e intransferível. Não compartilhe sua senha.</li>
          <li>
            Novas contas só funcionam depois de aprovadas pelo administrador da sua organização.
          </li>
          <li>
            Você é responsável pelas ações feitas com sua conta e deve informar dados verdadeiros
            (quilometragem, local, fotos, assinatura).
          </li>
        </ul>
      </section>
      <section>
        <h2>3. Uso correto</h2>
        <ul>
          <li>Use o sistema somente para atividades da sua organização.</li>
          <li>
            Não tente acessar dados de outras organizações, burlar limites, apagar registros
            indevidamente ou interferir no funcionamento do sistema.
          </li>
          <li>Não envie arquivos ilegais, ofensivos ou com dados de terceiros sem necessidade.</li>
          <li>
            Não dirija olhando o celular. Registre saídas, retornos e ocorrências com o veículo
            parado.
          </li>
        </ul>
      </section>
      <section>
        <h2>4. Localização</h2>
        <p>
          Durante uma saída em aberto, a localização do celular é enviada enquanto o app estiver
          aberto, para exibir a viatura no mapa. Isso não substitui um rastreador de hardware e
          depende de sinal, permissão do aparelho e bateria.
        </p>
      </section>
      <section>
        <h2>5. Termo de Responsabilidade e assinatura</h2>
        <p>
          A assinatura digital e o PDF gerado registram quem retirou e devolveu a viatura, com data,
          quilometragem e condições informadas. A organização define as consequências internas de
          seu uso.
        </p>
      </section>
      <section>
        <h2>6. Disponibilidade</h2>
        <p>
          Fazemos o possível para manter o sistema disponível, mas podem ocorrer interrupções para
          manutenção ou por falhas de terceiros. Mantenha um plano alternativo (por exemplo,
          registro em papel) para operações críticas.
        </p>
      </section>
      <section>
        <h2>7. Privacidade</h2>
        <p>
          O tratamento de dados pessoais é explicado na Política de Privacidade, que faz parte
          destes termos.
        </p>
      </section>
      <section>
        <h2>8. Mudanças e foro</h2>
        <p>
          Podemos atualizar estes termos; mudanças relevantes exigirão novo aceite. Aplica-se a lei
          brasileira.
        </p>
      </section>
    </LegalPage>
  );
}
