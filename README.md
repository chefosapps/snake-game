# 🐍 Snake Live — jogo interativo de TikTok Live

Jogo da cobrinha **profissional e interativo** pra deixar rodando na live: a cobra joga sozinha, **nunca morre**, conversa com os espectadores pelo nome e **quem assiste faz a ação** pelo chat, likes e presentes. Visual dark premium nas cores da **Vortex Digital** (azul, roxo e rosa), formato vertical **9:16** pronto pra live.

> 💰 Quer transformar a live em renda? Veja **[MONETIZACAO.md](MONETIZACAO.md)**.

## Versões

- **`index.html`** — versão 2D, arquivo único, sem dependências.
- **`index3d.html`** — versão 3D (Three.js via CDN, precisa de internet e WebGL): arena neon, câmera cinematográfica, cobra segmentada com língua animada. Mesmo jogo, mesmos eventos.

Abra qualquer um no navegador. Pra live, capture a janela no **OBS** ou **TikTok Live Studio** em 9:16 (ex.: 540×960).

## Como funciona

- 🛡️ **MODO IMORTAL — ela nunca morre**: ninguém controla a direção (nem chat, nem teclado). Ela caça a comida sozinha, sem se enrolar, com garantia matemática (ciclo que cobre todo o tabuleiro + atalhos seguros). Se encurralar, entra em modo fantasma e continua — nunca game over, o placar nunca reseta. Dá pra deixar rodando a live inteira sem tocar.
- 💬 **A cobra conversa**: responde pelo nome no balão de fala (e por voz, se ligar o botão) — `@fulano: boa noite` → "Boa noite, Fulano! Espero que sua noite esteja boa 🐍✨".
- ⌨️ **Comandos no chat**: `fruta` troca a fruta de lugar · `turbo` acelera por 4s.
- ❤️ **Likes** enchem a barra de energia — cheia, dispara o turbo da galera.
- 🎁 **Presentes viram poderes** (com agradecimento falado pelo nome):
  - 🌹 Rosa → fruta dourada (+50)
  - 💖 Coração → escudo
  - 🚀 Foguete → turbo por 8s
  - 👑 Coroa → cresce +5
  - Qualquer outro presente → banner + agradecimento + pontos no ranking
- ➕ **Novo seguidor** ganha boas-vindas pelo nome · ↗️ **Compartilhar** → fruta bônus
- 🏆 **Ranking top 5** e feed de acontecimentos na tela — quem interage, pontua.
- 🎭 **Modo demonstração** ligado por padrão: público simulado gera eventos sozinho, pra testar e a live nunca ficar parada. Desliga sozinho quando a live real conecta.

## Conectar na live de verdade 🎵

Ponte pronta na pasta `server/`, configurada pra **@sgtfalcone**. Ela escuta a live (chat, presentes, likes, seguidores, compartilhamentos) e manda os eventos pro jogo via WebSocket local. O selo no topo mostra: conectado / aguardando live / demo.

**Uma vez só:** instale o [Node.js LTS](https://nodejs.org), abra um terminal em `server/` e rode `npm install`.

**Toda live:**
1. Entre **ao vivo** no TikTok (@sgtfalcone) — a ponte só conecta com a live rolando (se ligar antes, ela aguarda e conecta sozinha).
2. Em `server/`, rode `npm start`.
3. Abra `index.html` ou `index3d.html` — o selo muda pra "🎵 TikTok: conectado" e a demo desliga sozinha.
4. Capture a janela no TikTok Live Studio / OBS em 9:16. Pronto! 🎉

**Testar sem estar ao vivo:** `npm run simulate` em `server/` emite eventos falsos a cada 3s.

⚠️ Avisos honestos: a biblioteca `tiktok-live-connector` é não oficial (o TikTok não tem API pública de eventos de live) e pode quebrar se o TikTok mudar algo — aí é `npm update`. A ponte roda só no seu PC (localhost), sem senha nem segredo.

## Teste

```bash
node tests/simulate-immortal.js   # 50.000 passos, zero mortes
node server/test-simulate-ws.js   # ponte sem TikTok real
```

## Estrutura

```
index.html          jogo 2D (arquivo único)
index3d.html        jogo 3D (Three.js)
server/             ponte TikTok Live → WebSocket local
tests/              simulação de imortalidade
MONETIZACAO.md      como a live gera renda
```

## Licença

[MIT](LICENSE) — use, modifique e compartilhe.
