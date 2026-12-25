/**
 * Teste local da ponte SEM TikTok real:
 * sobe o server.js em modo simulação (porta 18080), conecta um cliente
 * WebSocket igual ao do jogo e confere status + eventos recebidos.
 * Uso: node test-simulate-ws.js
 */
import { spawn } from 'node:child_process';
import WebSocket from 'ws';

const PORT = 18080;
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, SNAKE_SIMULATE: '1', PORT: String(PORT), TIKTOK_USERNAME: 'sgtfalcone' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
server.stdout.on('data', (d) => process.stdout.write('[server] ' + d));
server.stderr.on('data', (d) => process.stderr.write('[server] ' + d));

const received = [];
await new Promise((r) => setTimeout(r, 600));
const ws = new WebSocket(`ws://localhost:${PORT}`);
ws.on('message', (raw) => {
  const msg = JSON.parse(raw.toString());
  received.push(msg);
  console.log('[jogo recebeu]', JSON.stringify(msg));
});
await new Promise((resolve, reject) => {
  ws.on('open', resolve);
  ws.on('error', reject);
});
await new Promise((r) => setTimeout(r, 10_000)); // ~3 eventos simulados
ws.close();
server.kill();

const status = received.find((m) => m.type === 'status');
const events = received.filter((m) => m.type !== 'status');
const types = new Set(events.map((m) => m.type));
const ok =
  status?.state === 'connected' &&
  status?.username === 'sgtfalcone' &&
  events.length >= 3 &&
  events.every((m) => m.user);
console.log(
  `\n${ok ? '✅ PASSOU' : '❌ FALHOU'}: status=${status?.state} @${status?.username}, ` +
    `${events.length} eventos (${[...types].join(', ')})`
);
process.exit(ok ? 0 : 1);
