/**
 * Ponte TikTok Live -> Snake Live 🐍
 *
 * 1) Conecta na live do TIKTOK_USERNAME (padrão: sgtfalcone) com a biblioteca
 *    NÃO OFICIAL tiktok-live-connector (o TikTok não tem API pública disso).
 * 2) Traduz chat/gift/like/follow/share/member pros eventos do jogo.
 * 3) Envia tudo via WebSocket local (ws://localhost:8080) em JSON:
 *    { type, user, text?, giftName?, count? }
 *    + { type: 'status', state: 'waiting'|'connected'|'ended', username }
 *
 * IMPORTANTE: só conecta se a conta estiver AO VIVO. Se não estiver,
 * ele fica tentando de novo a cada 30s ("aguardando live").
 *
 * Modo teste sem TikTok:  npm run simulate
 * (emite eventos falsos pra você ver o jogo reagindo)
 */
import { WebSocketServer } from 'ws';

const USERNAME = (process.env.TIKTOK_USERNAME || 'sgtfalcone').replace(/^@/, '');
const PORT = Number(process.env.PORT || 8080);
const SIMULATE = process.env.SNAKE_SIMULATE === '1';
const RETRY_MS = 30_000;

/* ---------- WebSocket local (jogo <-> ponte) ---------- */
const wss = new WebSocketServer({ port: PORT });
let status = { type: 'status', state: 'waiting', username: USERNAME };

function broadcast(obj) {
  const msg = JSON.stringify(obj);
  for (const client of wss.clients) {
    if (client.readyState === 1) client.send(msg);
  }
}
function setStatus(state) {
  status = { type: 'status', state, username: USERNAME };
  broadcast(status);
  console.log(`[status] ${state} @${USERNAME}`);
}
wss.on('connection', (ws) => {
  console.log('[jogo] página do jogo conectou no WebSocket');
  ws.send(JSON.stringify(status)); // status atual logo de cara
});
wss.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Porta ${PORT} já está em uso. Feche o outro programa ou mude PORT no .env`);
    process.exit(1);
  }
  console.error('[ws] erro:', err.message);
});
console.log(`🐍 Ponte Snake Live no ar: ws://localhost:${PORT}`);
console.log(`   Abra o index.html no navegador — ele conecta sozinho.`);

/* ---------- Tradução de eventos ---------- */
function userOf(data) {
  return data?.user?.uniqueId || data?.uniqueId || data?.user?.nickname || 'espectador';
}
function giftNameOf(data) {
  return (
    data?.giftName ||
    data?.extendedGiftInfo?.name ||
    data?.gift?.name ||
    data?.giftDetails?.giftName ||
    'presente'
  );
}
const handlers = {
  chat: (data) => broadcast({ type: 'chat', user: userOf(data), text: data?.comment || '' }),
  gift: (data) => {
    // Presentes em sequência (streak): só dispara no fim, pra não repetir.
    const giftType = data?.giftType ?? data?.gift?.gift_type;
    if (giftType === 1 && data?.repeatEnd === false) return;
    broadcast({
      type: 'gift',
      user: userOf(data),
      giftName: giftNameOf(data),
      count: data?.repeatCount || data?.comboCount || 1,
    });
  },
  like: (data) =>
    broadcast({ type: 'like', user: userOf(data), count: data?.likeCount || 1 }),
  follow: (data) => broadcast({ type: 'follow', user: userOf(data) }),
  share: (data) => broadcast({ type: 'share', user: userOf(data) }),
  member: (data) => broadcast({ type: 'member', user: userOf(data) }),
};

/* ---------- Modo simulação (sem TikTok) ---------- */
if (SIMULATE) {
  console.log('🎭 MODO SIMULAÇÃO: eventos falsos a cada ~3s (sem TikTok real)');
  setStatus('connected');
  const fake = [
    { type: 'member', user: 'maria.clara' },
    { type: 'chat', user: 'maria.clara', text: 'boa noite' },
    { type: 'chat', user: 'joao.pedro7', text: 'fruta' },
    { type: 'like', user: 'ana_beatriz', count: 25 },
    { type: 'gift', user: 'lucas.gamer', giftName: 'Rose', count: 1 },
    { type: 'chat', user: 'julia.santos', text: 'você é linda' },
    { type: 'follow', user: 'pedro.henrique' },
    { type: 'gift', user: 'gabi.oficial', giftName: 'Heart', count: 1 },
    { type: 'share', user: 'rafael.silva' },
    { type: 'gift', user: 'bia.rodrigues', giftName: 'Crown', count: 1 },
  ];
  let i = 0;
  setInterval(() => {
    const ev = fake[i++ % fake.length];
    console.log('[simulado]', JSON.stringify(ev));
    broadcast(ev);
  }, 3000);
} else {
  startTikTok();
}

/* ---------- Conexão real com a live ---------- */
async function startTikTok() {
  let TikTokLiveConnection, WebcastEvent, ControlEvent;
  try {
    ({ TikTokLiveConnection, WebcastEvent, ControlEvent } =
      await import('tiktok-live-connector'));
  } catch {
    console.error('❌ Dependências não instaladas. Rode primeiro:  npm install');
    process.exit(1);
  }

  const ev = (name) => WebcastEvent?.[name] || name.toLowerCase();
  const ctrl = (name) => ControlEvent?.[name] || name.toLowerCase();
  let connecting = false;

  async function connect() {
    if (connecting) return;
    connecting = true;
    const connection = new TikTokLiveConnection(USERNAME, {
      enableExtendedGiftInfo: true, // pra vir o NOME do presente (Rose, Heart…)
      processInitialData: false,    // ignora chat antigo ao conectar
    });

    connection.on(ev('CHAT'), handlers.chat);
    connection.on(ev('GIFT'), handlers.gift);
    connection.on(ev('LIKE'), handlers.like);
    connection.on(ev('FOLLOW'), handlers.follow);
    connection.on(ev('SHARE'), handlers.share);
    connection.on(ev('MEMBER'), handlers.member);
    connection.on(ctrl('DISCONNECTED'), () => {
      connecting = false;
      setStatus('waiting');
      console.log(`[tiktok] desconectou. Tentando de novo em ${RETRY_MS / 1000}s…`);
      setTimeout(connect, RETRY_MS);
    });
    connection.on(ev('STREAM_END'), () => {
      setStatus('ended');
      console.log('[tiktok] a live terminou. Aguardando próxima live…');
    });
    connection.on(ctrl('ERROR'), (err) =>
      console.warn('[tiktok] erro (segue tentando):', err?.message || err));

    try {
      const state = await connection.connect();
      console.log(`✅ Conectado na live de @${USERNAME} (roomId ${state?.roomId ?? '?'})`);
      setStatus('connected');
    } catch (err) {
      connecting = false;
      setStatus('waiting');
      const offline = /offline|not.*live|UserOffline/i.test(String(err?.message || err));
      console.log(
        offline
          ? `⏳ @${USERNAME} ainda não está ao vivo. Entra na live que eu conecto sozinho (tentando a cada ${RETRY_MS / 1000}s).`
          : `[tiktok] não conectou (${err?.message || err}). Tentando de novo em ${RETRY_MS / 1000}s…`
      );
      setTimeout(connect, RETRY_MS);
    }
  }

  setStatus('waiting');
  connect();
}
