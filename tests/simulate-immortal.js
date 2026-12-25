'use strict';
/* Simulação longa do MODO IMORTAL: extrai o bloco puro do jogo do index.html
   (entre IMMORTAL-AI-START/END) e roda 50.000 passos com comida aleatória,
   presentes (coroa/escudo/fruta dourada). Ninguém controla a direção.
   Falha (exit 1) se houver qualquer morte/colisão/casa duplicada. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf('/* IMMORTAL-AI-START');
const end = html.indexOf('/* IMMORTAL-AI-END */');
if (start < 0 || end < 0) { console.error('Bloco IMMORTAL-AI não encontrado'); process.exit(1); }
const code = html.slice(start, end) +
  '\n;this.__api={immortalStep,immSafeMoves,IMM_CYCLE,IMM_INDEX,IMM_MAX_LEN,IMM_COLS,IMM_ROWS};';
const sandbox = {};
vm.runInNewContext(code, sandbox);
const { immortalStep, IMM_CYCLE, IMM_INDEX, IMM_MAX_LEN, IMM_COLS, IMM_ROWS } = sandbox.__api;

// RNG determinístico (reprodutível)
let seed = 42;
function rng() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }

const N = IMM_CYCLE.length, i0 = IMM_INDEX.get('9,13');
const state = {
  snake: [0, 1, 2].map(k => ({ ...IMM_CYCLE[(i0 - k + N) % N] })),
  dir: null, food: null, golden: null, growPending: 0, shield: 0,
};
state.dir = { x: state.snake[0].x - state.snake[1].x, y: state.snake[0].y - state.snake[1].y };

function placeRandom(excludeGolden) {
  const taken = new Set(state.snake.map(c => c.x + ',' + c.y));
  if (state.food) taken.add(state.food.x + ',' + state.food.y);
  if (state.golden && !excludeGolden) taken.add(state.golden.x + ',' + state.golden.y);
  const free = [];
  for (let x = 0; x < IMM_COLS; x++) for (let y = 0; y < IMM_ROWS; y++)
    if (!taken.has(x + ',' + y)) free.push({ x, y });
  return free[Math.floor(rng() * free.length)];
}
state.food = placeRandom();

const STEPS = 50000;
const DIRS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
let deaths = 0, fruits = 0, goldens = 0, escapes = 0, sheds = 0, blocked = 0, maxLen = 0, score = 0;

for (let step = 0; step < STEPS; step++) {
  if (step % 700 === 699) state.growPending += 5;          // 👑 coroa
  if (step % 1500 === 1499) state.shield++;                 // 💖 coração
  if (step % 2000 === 1999 && !state.golden) state.golden = placeRandom(); // 🌹 rosa
  const requested = null; // ninguém controla a direção — ninguém controla

  const ev = immortalStep(state, requested);
  score = Math.max(0, score + ev.pointsDelta);
  if (ev.ate) { fruits++; state.food = null; state.food = placeRandom(); }
  if (ev.ateGolden) { goldens++; state.golden = null; }
  if (ev.escaped) escapes++;
  if (ev.shed) sheds++;
  if (ev.blockedManual) blocked++;
  maxLen = Math.max(maxLen, state.snake.length);

  // Verificações de "morte": fora do tabuleiro, corpo duplicado, tamanho inválido
  const head = state.snake[0];
  const seen = new Set();
  let bad = !ev.moved || head.x < 0 || head.y < 0 || head.x >= IMM_COLS || head.y >= IMM_ROWS ||
            state.snake.length < 3 || state.snake.length > IMM_MAX_LEN;
  for (const c of state.snake) { const k = c.x + ',' + c.y; if (seen.has(k)) bad = true; seen.add(k); }
  if (bad) { deaths++; console.error('MORTE/COLISÃO no passo', step, JSON.stringify(head), 'len', state.snake.length); break; }
}

console.log(JSON.stringify({
  passos: STEPS, mortes: deaths, frutas: fruits, douradas: goldens,
  fugas_fantasma: escapes, trocas_de_pele: sheds, comandos_bloqueados: blocked,
  tamanho_maximo: maxLen, tamanho_final: state.snake.length, pontos: score,
}, null, 2));
if (deaths > 0) process.exit(1);
console.log('✅ ZERO MORTES em ' + STEPS + ' passos — modo imortal confirmado.');
