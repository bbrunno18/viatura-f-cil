<div align="center">

# 🚓 Viatura Fácil (Easy Patrol)

### Gestão de frota pelo celular. Cada viatura, cada saída e cada gasto sob controle.

![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TanStack](https://img.shields.io/badge/TanStack_Start-FF4154?style=for-the-badge)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)

</div>

## 💡 O problema que ele resolve

Planilhas soltas, papel no porta-luvas, ninguém sabe quem está com qual carro e as multas aparecem sem culpado. O **Viatura Fácil** troca isso por um aplicativo que o condutor abre no próprio celular.

## ✨ Funcionalidades

| Módulo | O que faz |
|---|---|
| 🚗 **Viaturas** | Cadastro da frota e quais veículos estão disponíveis agora |
| 📤 **Saída e retorno** | O condutor registra a saída e a devolução, com o histórico completo de uso |
| 👤 **Condutores** | Cadastro e controle de quem pode dirigir |
| ⛽ **Abastecimentos** | Registro de cada abastecimento |
| 🔧 **Manutenção** | Controle das revisões e dos reparos |
| ⚠️ **Incidentes e multas** | Ocorrências e infrações ligadas ao condutor e ao veículo |
| 📅 **Reservas** | Agendamento antecipado de viaturas |
| 🗺️ **Mapa** | Localização usando o GPS do celular do condutor (Leaflet) |
| 📷 **QR Code** | Leitura de código para identificar a viatura |
| 📊 **Dashboard e relatórios** | Visão geral da frota e relatórios em PDF |
| 🔍 **Auditoria** | Trilha de quem fez o quê e quando |

## 🧱 Tecnologia

React, TanStack Start e Router, Tailwind CSS, Radix UI, Framer Motion, Leaflet, jsPDF, html5-qrcode, Supabase (autenticação e banco) e Cloudflare Workers para a publicação.

## 🚀 Como rodar

```bash
bun install          # ou: npm install
bun run dev          # ou: npm run dev
```

Defina as variáveis do seu projeto Supabase (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e `VITE_SUPABASE_PROJECT_ID`) em um arquivo `.env` local.

## 📄 Documentos

O pedido original do produto está em [`docs/PROMPT-ORIGINAL.md`](docs/PROMPT-ORIGINAL.md).

---

## 🤝 Quer um sistema assim para o seu negócio?

Este projeto faz parte do portfólio da **BR Intelligence**: sistemas sob medida, agentes de IA que atendem no WhatsApp e sites feitos para vender. O foco são empresas e clínicas que querem atender melhor, perder menos clientes e ganhar tempo.

- 💬 **Fale agora com o nosso agente de IA no WhatsApp:** [wa.me/556193541717](https://wa.me/556193541717?text=Ol%C3%A1!%20Vim%20pelo%20seu%20GitHub%20e%20quero%20saber%20mais%20sobre%20os%20seus%20sistemas.)
- ✉️ **E-mail:** [bbrunno18@yahoo.com.br](mailto:bbrunno18@yahoo.com.br)
- 🌐 **Site:** https://br-intelligence.vercel.app
- 💼 **Mais projetos:** https://github.com/bbrunno18
- 📍 **Brasília/DF**, com atendimento para todo o Brasil

> Tem uma ideia, um processo manual que cansa ou um atendimento que perde cliente? Chame o agente no WhatsApp e vamos transformar isso em sistema.

<sub>Criado por **Brunno Almeida** · BR Intelligence</sub>
