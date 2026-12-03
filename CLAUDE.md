# CLAUDE.md — Easy Patrol

Contexto de engenharia, arquitetura, comandos e regras de negócio para assistência no projeto **Easy Patrol**.

---

## 1. Visão Geral e Negócio
* **Nome do Sistema:** Easy Patrol. A seção (ex.: COLOG) é opcional e só aparece se o administrador preencher em Admin > Identificação da seção (tabela `app_settings`, chave `secao_nome`).
* **Organização:** Ministério da Justiça e Segurança Pública (MJSP)
* **Objetivo:** Gestão operacional mobile-first de viaturas oficiais: controle de saídas e retornos, checklists de vistoria, assinaturas digitais com geração de Termo de Responsabilidade em PDF, controle de abastecimentos, manutenções, multas, incidentes/avarias e geolocalização.
* **Administrador Master:** conta master definida em `src/lib/auth.tsx` (acesso irrestrito e aprovação de usuários).

---

## 2. Stack Tecnológica e Comandos

### Stack Principal
* **Runtime / Framework:** TanStack Start v1 (React 19 + SSR/Edge para Cloudflare Workers) + Vite 7
* **Roteamento:** TanStack Router (`src/routes/*` com file-based routing; arquivo `src/routeTree.gen.ts` é autogerado)
* **Estilização:** Tailwind CSS v4 (`src/styles.css` com `@theme` nativo) + Radix UI + Lucide React
* **Estado e Cache:** TanStack React Query v5
* **Formulários:** React Hook Form + Zod
* **Exportações:** jsPDF + jspdf-autotable (PDF) e xlsx (Excel)
* **Mapas:** Leaflet / React-Leaflet
* **Backend:** PostgreSQL (Supabase / Lovable Cloud com RLS e Auth)

### Comandos de Desenvolvimento
```bash
# Instalação de dependências
npm install # ou bun install

# Servidor de desenvolvimento
npm run dev

# Build de produção
npm run build

# Validação e Linting
npm run lint

# Formatação de código
npm run format
```

### Variáveis de Ambiente
```env
VITE_SUPABASE_URL="https://ecdwhafgltsfikfumyto.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="<chave_publica_anon>"
SUPABASE_URL="https://ecdwhafgltsfikfumyto.supabase.co"
SUPABASE_PUBLISHABLE_KEY="<chave_publica_anon>"
SUPABASE_PROJECT_ID="ecdwhafgltsfikfumyto"
```

---

## 3. Estrutura de Pastas

```text
├── src/
│   ├── assets/                      # Logos (logo Easy Patrol, brasões)
│   ├── components/                  # Componentes de interface
│   │   ├── AppShell.tsx             # Header, navegação inferior e badge de perfil
│   │   ├── ChecklistForm.tsx        # Formulário de inspeção veicular
│   │   ├── GpsCapture.tsx           # Captura de geolocalização (Lat/Long)
│   │   ├── PhotoUpload.tsx          # Upload único de foto
│   │   ├── PhotosUpload.tsx         # Upload múltiplo de fotos (avarias)
│   │   └── SignaturePad.tsx         # Canvas para assinatura manual
│   ├── hooks/
│   │   ├── use-mobile.tsx           # Responsividade móvel
│   │   └── useViaturas.ts           # CRUD e listagem de viaturas
│   ├── lib/
│   │   ├── audit.ts                 # Trilha de auditoria (audit_log)
│   │   ├── auth.tsx                 # Provedor de autenticação e papéis
│   │   ├── exporters.ts             # Exportação de dados para Excel
│   │   ├── format.ts                # Máscaras (CPF, Placas, Moeda, Datas)
│   │   ├── preferences.tsx          # Preferências de acessibilidade e tema
│   │   ├── termo.ts                 # Geração do Termo de Responsabilidade em PDF
│   │   └── validators/viatura.ts    # Schemas Zod de validação
│   ├── integrations/supabase/       # Clientes do banco (arquivos auto-gerados)
│   └── routes/                      # Rotas da aplicação (TanStack Router)
│       ├── __root.tsx               # Layout raiz com Toaster e provedores
│       ├── index.tsx                # Redirecionamento da raiz
│       ├── auth.tsx                 # Tela de Login e Cadastro
│       ├── reset-password.tsx       # Recuperação e redefinição de senha
│       ├── app.tsx                  # Layout protegido autenticado
│       ├── app.index.tsx            # Dashboard inicial mobile-first
│       ├── app.disponiveis.tsx      # Lista de viaturas disponíveis e em uso
│       ├── app.saida.tsx            # Formulário de Saída de Viatura
│       ├── app.retorno.$viaturaId.tsx # Formulário de Retorno e Devolução
│       ├── app.abastecimentos.*     # Gestão e registro de abastecimentos
│       ├── app.viaturas.tsx         # Cadastro e edição de veículos da frota
│       ├── app.condutores.tsx       # Cadastro de motoristas autorizados
│       ├── app.incidentes.tsx       # Registro de avarias com upload de fotos
│       ├── app.manutencao.tsx       # Controle de revisões e manutenções
│       ├── app.multas.tsx           # Gestão de infrações de trânsito
│       ├── app.documentos.tsx       # Controle de CRLV e seguros
│       ├── app.reservas.tsx         # Agendamento prévio de uso
│       ├── app.mapa.tsx             # Visualização da frota em mapa interativo
│       ├── app.relatorios.tsx       # Relatórios gerenciais e exportação
│       ├── app.auditoria.tsx        # Trilha de auditoria das ações do sistema
│       └── app.admin.tsx            # Gestão de usuários e permissões (Master)
```

---

## 5. Modelagem de Dados e Permissões

### Papéis de Acesso (`user_roles`)
* `master`: Administrador Máximo (conta master definida em `src/lib/auth.tsx`). Pode promover/rebaixar admins e condutores, aprovar novos cadastros, editar quilometragens e visualizar toda a auditoria.
* `admin`: Administrador setorial. Aprova checklists, adiciona condutores e gerencia veículos da sua secretaria.
* `user` / condutor: Utilizador operacional. Registra saídas, retornos, abastecimentos e assina termos digitais.
* Aprovação: Todo novo cadastro inicia com `aprovado = false` na tabela `profiles` até aprovação no painel Admin.

### Tabelas Principais do PostgreSQL
1. `profiles` (`id`, `email`, `nome`, `secretaria`, `aprovado`)
2. `user_roles` (`user_id`, `role: 'master' | 'admin' | 'user'`)
3. `viaturas` (`id`, `modelo`, `cor`, `placa`, `km_atual`, `ativa`)
4. `condutores` (`id`, `nome`, `cpf`, `cnh`, `validade_cnh`, `telefone`, `ativo`)
5. `utilizacoes` (`id`, `viatura_id`, `condutor_id`, `data_saida`, `km_saida`, `local_saida`, `data_retorno`, `km_retorno`, `local_retorno`, `checklist_saida`, `checklist_retorno`, `foto_hodometro_saida`, `foto_hodometro_retorno`, `assinatura_saida_url`, `assinatura_retorno_url`, `termo_pdf_url`, `status`)
6. `abastecimentos` (`id`, `viatura_id`, `condutor_id`, `litros`, `valor_total`, `tipo_combustivel`, `km_atual`, `posto`)
7. `incidentes` (`id`, `viatura_id`, `condutor_id`, `descricao`, `fotos`, `gravidade`)
8. `manutencoes` (`id`, `viatura_id`, `tipo`, `km_realizada`, `data_prevista`, `status`, `valor`)
9. `multas` (`id`, `viatura_id`, `condutor_id`, `data_infracao`, `valor`, `pontos`, `status`)
10. `reservas` (`id`, `viatura_id`, `user_id`, `data_inicio`, `data_fim`, `motivo`, `status`)
11. `documentos_viatura` (`id`, `viatura_id`, `tipo`, `data_vencimento`, `arquivo_url`)
12. `audit_log` (`id`, `user_id`, `acao`, `entidade`, `entidade_id`, `detalhes`)

### Buckets de Storage
* `termo-responsabilidade` (privado — PDFs gerados)
* `incidentes` (privado — fotos de avarias)
* `assinaturas` (privado — png das assinaturas)
* `hodometro` (privado — fotos do painel/quilometragem)

---

## 6. Regras Críticas de Desenvolvimento
* **Nunca editar manualmente `src/routeTree.gen.ts`:** este arquivo é gerado automaticamente pelo compilador de rotas do TanStack Router.
* **Componentes client-only:** bibliotecas como `Leaflet` utilizam APIs de navegador (`window`, `navigator`) e devem ser carregadas dinamicamente ou protegidas contra SSR.
* **Tokens de Tema:** usar classes utilitárias semânticas do Tailwind v4 (`bg-background`, `text-foreground`, `border-border`, etc.) para preservar o tema escuro/claro e acessibilidade.
* **Não expor credenciais:** tratar tokens de serviço como estritamente secretos e utilizar a chave pública `anon` no cliente.

---

## 7. Ajustes Prioritários
1. **Hodômetro Opcional:** FEITO. A foto do hodômetro é opcional na saída e no retorno. O KM inicial (saída) e o KM final (retorno) são digitados pelo usuário; o KM final não pode ser menor que o inicial.
2. **Gestão de Viaturas:** FEITO. `app.viaturas.tsx`, `hooks/useViaturas.ts` e `validators/viatura.ts` usam as colunas reais de `viaturas` (`id`, `modelo`, `cor`, `placa`, `ativa`, `km_atual`, `created_at`). O botão "Adicionar viatura" aparece só para admin/master.
3. **Permissões das funções RLS (aplicar no banco):** a migração `20261109200000_grant_execute_funcoes_rls.sql` concede EXECUTE de `is_admin_or_master`, `is_approved` e `has_role` ao papel `authenticated`. Sem isso as políticas falham com "permission denied for function ...".
4. **Ambiente Limpo para Produção (PENDENTE, destrutivo):** limpar `utilizacoes`, `abastecimentos`, `incidentes`, `multas`, `reservas` e `audit_log`, mantendo as viaturas e o usuário Master. Há um script de apoio em `supabase/manual/liberar_viatura_e_permissoes.sql` (permissões + remoção das saídas abertas de exemplo). Não colocar scripts que apagam dados em `supabase/migrations`.

## 8. Convenções de código
* Datas e horas de formulário: usar `nowLocalInput()` e `todayLocal()` de `src/lib/format.ts`. Nunca `toISOString().slice(...)` para valor padrão de campo, porque devolve UTC (3 h à frente em Brasília).
* KM e valores numéricos: validar com `parseKm()` e `parsePositiveDecimal()` antes de gravar.
* Dependências: manter `@tanstack/react-start` em `~1.168.x` enquanto o projeto usar Vite 7 (a 1.169.x exige Vite 8). Não usar versões com falha de segurança conhecida (a Vercel bloqueia o deploy).
* Datas só-dia (colunas `date`, ex.: `proxima_data`, `cnh_validade`): usar `parseDateOnly()`/`formatDateBR()`. `new Date("AAAA-MM-DD")` é UTC e mostra o dia anterior no Brasil.
* Parâmetros de URL numéricos (`?qr=1`): o roteador converte para número; usar `z.coerce.string()` no `validateSearch`.

## 9. QR Code das viaturas e primeiro acesso
* Admin gera/imprime o QR em Viaturas (ícone QR). O QR aponta para `/app/saida?viaturaId=<id>&qr=1`; a saída só abre após escanear (scanner `html5-qrcode` no app ou câmera do celular). Admin/master pode escolher manualmente. A trava é só no app (o banco não valida).
* Contas com `user_metadata.must_change_password = true` são redirecionadas para `/trocar-senha` até definirem nova senha.
* Único master automático no cadastro: conta master definida em `src/lib/auth.tsx` (ver `handle_new_user` e `src/lib/auth.tsx`). Cosme e Jorge são administradores (criados pelo master em Admin > Usuários > Adicionar usuário).
* Adicionar usuário: Admin > Usuários > "Adicionar usuário" chama a função `admin_criar_usuario` (SECURITY DEFINER). Cria a conta já aprovada, com senha provisória e `must_change_password`. Admin cria só "usuário"; criar "administrador" exige Master. Migração: `20261117100000_app_settings_e_criar_usuario.sql` (já aplicada no banco do Lovable Cloud).
* Admin-only no cliente: esperar `loading` do `useAuth` (ele só termina depois de carregar os papéis); antes disso `isAdmin` é false e a página redirecionava.


## 10. Multiempresa (SaaS) — cada empresa com seus dados
* Tabela `organizacoes` (`id`, `nome`, `codigo`, `ativa`). `profiles`, `viaturas` e `condutores` têm `org_id`; as demais tabelas herdam a empresa pela `viatura_id`.
* Isolamento no banco: políticas RLS **restritivas** `org_scope` (funções `my_org_id()`, `org_visivel(uuid)`, `viatura_visivel(uuid)`, `user_visivel(uuid)`). Master vê todas as empresas; admin/usuário só a própria. Gatilhos `set_org_on_insert`/`lock_org_on_update` forçam o `org_id` do usuário logado (Master escolhe).
* Fluxo de venda: Master cria a empresa em Admin > Empresas clientes (`admin_criar_organizacao`) → cria o administrador dela em Usuários > Adicionar usuário (escolhendo a empresa) → o admin cadastra viaturas/condutores e usuários da sua empresa. Funcionários também podem se cadastrar com o **código da empresa** (`codigo_empresa_valido`, `handle_new_user`); ficam pendentes até um admin da empresa aprovar.
* Viaturas começam vazias: cada empresa cadastra as suas (somente admin). O nome da empresa aparece no cabeçalho (`useSecao` agora lê `organizacoes.nome`; `SecaoSettings`/`app_settings.secao_nome` foram descontinuados).
* Migrações: `20261118120000_viaturas_por_secretaria.sql` (modelo antigo, substituído) e `20261118130000_empresas_multitenant.sql` (atual). Já aplicadas no banco do Lovable Cloud.

## 11. Localização ao vivo
* Enquanto o usuário tem saída em aberto, `useRastreamento` (montado em `RastreamentoBanner` no layout `/app`) usa `watchPosition` e faz upsert em `viatura_posicao` (1 linha por viatura; no máx. a cada ~15 s). Só funciona com o app/aba aberto (usa Wake Lock quando disponível); não é rastreador de hardware.
* `/app/mapa` assina o Realtime da tabela e mostra "ao vivo" se a posição tem < 3 min; cada viatura tem link "Google Maps" (`https://www.google.com/maps?q=lat,lng`) e botão copiar. Sem sinal, mostra a última posição/estacionamento.
* RLS: só o condutor da saída aberta grava; leitura restrita por empresa (`org_scope`). Migração `20261118140000_posicao_ao_vivo.sql` (já aplicada).

## 12. Logo da empresa no cabeçalho
* Cada empresa tem sua logo em `organizacoes.logo_url` (bucket público `logos-empresas`, caminho `<org_id>/logo-<timestamp>.<ext>`). Só o Master envia/troca/remove, em Admin > Empresas clientes ("Enviar logo"). PNG/JPG/WEBP/SVG, até 2 MB.
* `useAuth` expõe `orgLogo`; o `AppShell` mostra a logo da empresa à esquerda e os selos ADMIN/perfil centralizados. Sem logo (ou Master sem empresa), cai no ícone + nome Easy Patrol. A marca Easy Patrol fica no rodapé e no login.
* Migração `20261119090000_logo_empresa.sql` (já aplicada no banco).


## 13. Privacidade e LGPD
* Textos: `/privacidade` e `/termos` (públicos). Versão vigente em `src/lib/legal.ts` (`VERSAO_TERMOS`); ao mudar os textos de forma relevante, altere a versão e todos precisarão aceitar de novo em `/aceite`.
* Aceite: cadastro tem caixa **desmarcada** + metadado `aceite_termos_versao` (gravado por `handle_new_user` em `profiles.aceite_termos_em/versao`). O layout `/app` redireciona a `/aceite` quem não aceitou a versão atual. Contas criadas pelo admin aceitam no primeiro acesso.
* Saída de viatura: aviso de localização com ciência obrigatória (`app.saida.tsx`). Posição ao vivo é apagada no retorno (gatilho `trg_limpar_posicao_retorno`).
* Sem cookies de terceiros, analytics ou anúncios. Fontes self-hosted (`@fontsource-variable/*`); só o mapa chama o OpenStreetMap. Não adicionar SDKs de rastreamento sem atualizar a Política e a CSP.
* CPF aparece mascarado nas telas (`maskCPF`); exportações de admin e Termo PDF usam o CPF mascarado/completo conforme o caso. Canal de privacidade em `legal.ts`. Os textos legais precisam de revisão de advogado.
* Senhas: mínimo de 8 caracteres (cadastro, redefinição, admin_criar_usuario).

## 14. Segurança
* Migração `20261203140000_seguranca_privacidade.sql` (aplicada no banco): trava de `profiles` (WITH CHECK + gatilho `proteger_perfil`: usuário não muda `aprovado`/`org_id`/e-mail), storage isolado por empresa (primeira pasta do caminho = id do usuário que enviou; `storage_pasta_visivel`), revogação de tabelas/funções para `anon` (exceto `codigo_empresa_valido`), limites de tamanho/tipo dos buckets.
* Caminho de upload: `<user_id>/<pasta>/<arquivo>`; extensão vem do MIME, não do nome. Termo PDF em `<user_id>/termos/<utilizacao>.pdf`.
* Cabeçalhos: `src/start.ts` (middleware) aplica CSP (só em produção), HSTS, nosniff, Permissions-Policy, COOP, frame-ancestors (Lovable preview liberado). Ao integrar novo serviço externo, ajuste `connect-src`/`img-src`.
* F12/DevTools não pode ser bloqueado; a defesa é: nada secreto no bundle (só chave anon), RLS no banco, sem source maps (`vite.config.ts`), `console.log/debug/info` removidos no build e erros traduzidos por `src/lib/erros.ts` (`msgErro`). Nunca exibir `error.message` cru ao usuário.
* `.env` versionado contém só chaves públicas (URL e anon key). Nunca commitar service role.

## 15. Limites de uso e registro de consumo
* Migração `20261203150000_limites_consumo.sql` (aplicada no banco): colunas `max_usuarios`, `max_viaturas`, `quota_storage_mb` em `organizacoes`; tabela `consumo_diario` (uploads/posições por empresa e dia); gatilhos que bloqueiam excesso de viaturas, usuários, armazenamento (cota por empresa + 150 arquivos/dia por usuário) e limitam gravação de posição a 1 por 10 s; RPC `consumo_resumo()` (Master).
* Polling de saída aberta a cada 30 s; GPS grava no máx. a cada ~15 s.
* Observação: estas alterações foram aplicadas direto no banco (fora de `drizzle/migrations` do Lovable). Os arquivos em `supabase/migrations` servem de documentação/reaplicação; todas são idempotentes.
