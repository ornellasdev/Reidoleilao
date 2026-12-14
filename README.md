# Rei do Leilão

**Rei do Leilão** é um jogo web de leilão tático de futebol em tempo real com identidade visual **Royal Pitch & Sovereign Gold**, multiplayer online via WebSockets, bots inteligentes com 6 personalidades e simulação de partidas em 2D.

> Inspirado no fluxo clássico de leilões com R$ 100 em caixa, expandido com química de elenco, banco de reservas, lotes misteriosos, poderes de mesa, economia evoluída e liga ranqueada.

---

## Principais Funcionalidades

### 6 Campeonatos Completos
- **Brasileirão** (`5x5` ou `11x11`) — Estrelas e destaques dos 24 clubes brasileiros.
- **Kings League** (`7x7`) — Regras oficiais: 40 minutos, escalada `1x1 → 7x7`, gols dobrados (`2x`) nos minutos finais e shootout.
- **Futebol Europeu** (`5x5` ou `11x11`) — Craques das maiores potências da Europa.
- **Os Maiores** (`5x5` ou `11x11`) — Ícones históricos de todas as eras no auge.
- **Seleções** (`5x5` ou `11x11`) — Monte sua seleção nacional com química por país.
- **Américas** (`5x5` ou `11x11`) — Da Libertadores à MLS em um único leilão.

### Melhorias de Gameplay
1. **Química de Elenco & Banco de Reservas:**
   - Linhas visuais de conexão entre atletas do mesmo clube e/ou nacionalidade diretamente no campo (`+OVR` bônus).
   - Penalidades posicionais por setor (`5x5`/`7x7`) ou posição exata/adjacente (`11x11`), além do medidor de **Encaixe Tático** (`0–99`).
   - Banco de reservas configurável (`0`, `2` ou `3` vagas) com desgaste físico em tempo real e substituições ao vivo.
2. **Leilão Estratégico com Poderes, Mistério & 6 IAs:**
   - Reserva mínima automática de `R$ 1` por vaga aberta no elenco e atalhos de teclado (`1`, `2`, `3`, `T`, `P`).
   - **Lotes Misteriosos** com pistas de setor, faixa de OVR, país e atributo principal.
   - **Poderes de Mesa:** *Olheiro Secreto*, *Martelada Rápida* (corta o relógio para 3s) e *Cortina de Fumaça* (oculta o autor do lance).
   - **6 Personalidades de Bots:** *Caçador de Craques*, *Sniper de Barganha*, *Blefador*, *Muralha Tática*, *Mestre da Química* e *Estrategista*.
3. **Economia Evoluída:**
   - **Janela de Trocas** (jogadores + dinheiro) com negociação instantânea ou contraproposta com bots.
   - **Mercado (Multileilão)** em 3 rodadas de 3 lotes simultâneos e **Mercado de Meio de Torneio**.
   - **Centro de Treinamento** para investir sobras de R$ em *Treino Focado* (`+2 OVR`), *Preparo Físico* (`-25% fadiga`) e *Bicho / Moral*, além de prêmios em caixa por vitórias e jogos sem sofrer gols.
4. **Simulação 2D & Pênaltis Interativos:**
   - Campo 2D animado em `1x`, `2x` ou `4x` com movimentação dos atletas, bola, cartões amarelos/vermelhos, xG, posse de bola e bolas paradas (faltas, escanteios e pênaltis).
   - **Pênaltis / Shootout Interativos:** escolha entre 6 cantos do gol com barra de precisão para o batedor e defesa manual do goleiro.

### Multiplayer, Contas & Liga Ranqueada
- Salas públicas e privadas por código de 6 caracteres, modo espectador, chat da mesa, histórico do leilão, **Modo Stream**, som procedural via Web Audio API e temas **Claro / Escuro**.
- Contas persistentes em SQLite com histórico de campanhas e **Liga Ranqueada** (`Duelo 1x1` e `Copa 4 Técnicos`) com 7 patentes: *Aspirante → Olheiro → Diretor → Magnata → Barão → Monarca → Rei do Leilão*.
- Preset **Clássico 100** disponível na criação de sala para quem quiser jogar apenas o formato tradicional.

---

## Arquitetura do Monorepo

- [`shared/`](./shared) (`@rei-do-leilao/shared`) — Tipos, constantes, catálogos dos 6 modos e motores compartilhados (química, regras do leilão, IA dos bots, torneio e simulação 2D).
- [`server/`](./server) (`@rei-do-leilao/server`) — Servidor Express + Socket.IO + `node:sqlite` (autenticação, ranking/MMR e gerenciamento de salas em tempo real).
- [`client/`](./client) (`@rei-do-leilao/client`) — Frontend React 19 + TypeScript + Tailwind CSS v4 + Vite.

---

## Como Rodar Localmente

**Pré-requisitos:** Node.js 22+ (testado com Node v26.15.0, que inclui `node:sqlite` nativo).

```bash
# 1. Instalar dependências dos workspaces
npm install

# 2. Rodar em modo desenvolvimento (servidor :3001 + Vite :5173)
npm run dev

# 3. Executar testes automatizados (Vitest)
npm test

# 4. Gerar build de produção e iniciar servidor completo (:3001)
npm run build
npm start
```

---

## Deploy Grátis em Produção (Render + Supabase)

O projeto já está pronto para rodar em um container Docker único no **Render** (WebSockets + Frontend estático) conectado ao **Supabase Postgres** (contas, sessões e Liga Ranqueada persistentes):

1. **Banco de dados no Supabase (grátis):**
   - Crie um projeto no [Supabase](https://supabase.com/).
   - *(Opcional)* Cole o conteúdo de [`supabase/schema.sql`](./supabase/schema.sql) no **SQL Editor** (o servidor também cria as tabelas e índices automaticamente no boot).
   - Em **Connect → Connection String (Pooler / Session mode)**, copie a URL PostgreSQL (`postgresql://postgres....:5432/postgres`).
2. **Hospedagem no Render (grátis):**
   - No [Render](https://render.com/), clique em **New → Blueprint** (ou **Web Service** via GitHub) e selecione este repositório (`render.yaml` já configura Docker e `/api/health`).
   - Em **Environment Variables**, adicione `DATABASE_URL` com a string do Supabase (e opcionalmente `CORS_ORIGIN` com a URL final `.onrender.com`).
   - Após o deploy, acesse sua URL pública e compartilhe o código da sala com os amigos!

