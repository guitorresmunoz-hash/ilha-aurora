'use strict';
// =====================================================================
//  Voxel: motor de blocos (cada modelo vira uma imagem isométrica guardada
//  em cache) e os modelos do jogo: personagens, monstros, árvores, prédios
//  Eixos do modelo: x = frente (direita-baixo na tela), y = esquerda-baixo,
//  z = para cima. (0, 0, 0) é o centro do modelo, no chão.
// =====================================================================

const BRILHA = 1 << 25;            // cor que não recebe sombra (cristais, fogo)
const VOX_RES = () => Math.max(1.5, Math.min(3, DPR * Z)); // nitidez dos sprites
const hashVox = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function corNum(c, f) { // '#rrggbb' ou 'rgb(...)' -> número, com fator de brilho
  let r, g, b;
  if (c[0] === '#') { const n = parseInt(c.slice(1), 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; }
  else [r, g, b] = c.match(/[\d.]+/g).map(Number);
  const k = f || 1, l = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return (l(r) << 16) | (l(g) << 8) | l(b);
}

class Vox {
  constructor(n, h) { this.n = n; this.h = h; this.c = n >> 1; this.g = new Int32Array(n * n * h); }
  // bloco: canto (x, y, z), tamanho (w, d, a), cor; var = variação por pixel
  b(x, y, z, w, d, a, cor, variacao, brilha) {
    const { n, h, c, g } = this, v = variacao == null ? 0.09 : variacao;
    x = Math.round(x) + c; y = Math.round(y) + c; z = Math.round(z);
    const base = corNum(cor), R = base >> 16, G = (base >> 8) & 255, B = base & 255;
    for (let k = z; k < z + a; k++) for (let j = y; j < y + d; j++) for (let i = x; i < x + w; i++) {
      if (i < 0 || j < 0 || k < 0 || i >= n || j >= n || k >= h) continue;
      const f = 1 + (hashVox(i, j, k) - 0.5) * 2 * v, l = (q) => Math.min(255, q * f) | 0;
      g[(k * n + j) * n + i] = ((l(R) << 16) | (l(G) << 8) | l(B)) + 1 + (brilha ? BRILHA : 0);
    }
    return this;
  }
  luz(x, y, z, w, d, a, cor) { return this.b(x, y, z, w, d, a, cor, 0.08, true); }
  // apaga blocos (para lascar quinas)
  tira(x, y, z, w, d, a) {
    const { n, h, c, g } = this; x += c; y += c;
    for (let k = z; k < z + a; k++) for (let j = y; j < y + d; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && k >= 0 && i < n && j < n && k < h) g[(k * n + j) * n + i] = 0;
    return this;
  }
  // copa ou pedra com quinas lascadas
  massa(x, y, z, w, d, a, cor, variacao, lasca, sem) {
    this.b(x, y, z, w, d, a, cor, variacao);
    const { n, h, c, g } = this, L = lasca == null ? 0.5 : lasca;
    for (let k = 0; k < a; k++) for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
      const bordas = (i === 0 || i === w - 1 ? 1 : 0) + (j === 0 || j === d - 1 ? 1 : 0) + (k === 0 || k === a - 1 ? 1 : 0);
      const r = hashVox(i + (sem || 0) * 17, j + 31, k + 57);
      if (bordas === 3 || (bordas === 2 && r < L)) { const X = x + i + c, Y = y + j + c, K = z + k; if (X >= 0 && Y >= 0 && X < n && Y < n && K < h) g[(K * n + Y) * n + X] = 0; }
    }
    return this;
  }
  gira(q) { // gira q × 90°: a frente (+x) passa para +y, -x, -y
    let g = this.g; const { n, h } = this;
    // o centro fica entre blocos, então a rotação usa n - 1
    for (let v = 0; v < (q & 3); v++) {
      const r = new Int32Array(g.length);
      for (let k = 0; k < h; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const s = g[(k * n + j) * n + i]; if (s) r[(k * n + i) * n + (n - 1 - j)] = s; }
      g = r;
    }
    const m = new Vox(n, h); m.g = g; return m;
  }
}

// ---------------------------------------------------------------------
//  Desenho do modelo num canvas
// ---------------------------------------------------------------------
function assarVox(m, a, res) {
  const { n, h, c, g } = m, A = a * res, V = A * 1.2247; // proporção real da câmera 2:1
  const em = (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= n || j >= n || k >= h ? 0 : g[(k * n + j) * n + i]);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const lista = [];
  for (let k = 0; k < h; k++) for (let s = 0; s < 2 * n - 1; s++) for (let i = Math.max(0, s - n + 1); i <= Math.min(s, n - 1); i++) {
    const j = s - i, v = g[(k * n + j) * n + i];
    if (!v) continue;
    const t = !em(i, j, k + 1), e = !em(i, j + 1, k), d = !em(i + 1, j, k);
    if (!t && !e && !d) continue;
    const X = (i - j) * A, Y = (i + j + 1 - 2 * c) * A / 2 - k * V;
    lista.push(i, j, k, v, (t ? 1 : 0) | (e ? 2 : 0) | (d ? 4 : 0));
    if (X - A < x0) x0 = X - A; if (X + A > x1) x1 = X + A;
    if (Y - A / 2 - V < y0) y0 = Y - A / 2 - V; if (Y + A / 2 > y1) y1 = Y + A / 2;
  }
  const M = Math.ceil(res) + 1;
  const cv = document.createElement('canvas');
  if (!lista.length) { cv.width = cv.height = 1; return { cv, ox: 0, oy: 0, res }; }
  const ox = Math.ceil(-x0) + M, oy = Math.ceil(-y0) + M;
  cv.width = Math.ceil(x1) + ox + M; cv.height = Math.ceil(y1) + oy + M;
  const q = cv.getContext('2d'), o = 0.4; // folga para não aparecer emenda
  const tinta = (v, f, frio) => `rgb(${Math.min(255, ((v >> 16) & 255) * f) | 0},${Math.min(255, ((v >> 8) & 255) * (f + frio * 0.5)) | 0},${Math.min(255, (v & 255) * (f + frio)) | 0})`;
  for (let u = 0; u < lista.length; u += 5) {
    const i = lista[u], j = lista[u + 1], k = lista[u + 2], bruto = lista[u + 3] - 1, faces = lista[u + 4];
    const br = bruto >= BRILHA, v = bruto & 0xffffff;
    const X = (i - j) * A + ox, Y = (i + j + 1 - 2 * c) * A / 2 - k * V + oy; // centro da base
    if (faces & 2) {
      const oc = em(i, j + 1, k - 1) ? 0.86 : 1;
      q.fillStyle = tinta(v, br ? 0.92 : 0.84 * oc, br ? 0 : 0.04);
      q.beginPath(); q.moveTo(X - A - o, Y - V - o); q.lineTo(X + o, Y + A / 2 - V - o); q.lineTo(X + o, Y + A / 2 + o); q.lineTo(X - A - o, Y + o); q.fill();
    }
    if (faces & 4) {
      const oc = em(i + 1, j, k - 1) ? 0.86 : 1;
      q.fillStyle = tinta(v, br ? 0.78 : 0.62 * oc, br ? 0.05 : 0.1);
      q.beginPath(); q.moveTo(X + A + o, Y - V - o); q.lineTo(X - o, Y + A / 2 - V - o); q.lineTo(X - o, Y + A / 2 + o); q.lineTo(X + A + o, Y + o); q.fill();
    }
    if (faces & 1) {
      let oc = 1;
      if (!br) { if (em(i - 1, j, k + 1)) oc -= 0.12; if (em(i, j - 1, k + 1)) oc -= 0.12; if (em(i + 1, j, k + 1)) oc -= 0.06; if (em(i, j + 1, k + 1)) oc -= 0.06; }
      q.fillStyle = tinta(v, br ? 1.12 : 1.1 * oc, 0);
      q.beginPath(); q.moveTo(X, Y - A / 2 - V - o); q.lineTo(X + A + o, Y - V); q.lineTo(X, Y + A / 2 - V + o); q.lineTo(X - A - o, Y - V); q.fill();
    }
  }
  return { cv, ox, oy, res };
}
// silhueta escura atrás do sprite, para destacar do chão
function comBorda(s) {
  const { cv, res } = s, sil = document.createElement('canvas');
  sil.width = cv.width; sil.height = cv.height;
  const q = sil.getContext('2d'); q.drawImage(cv, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#0b1030'; q.fillRect(0, 0, cv.width, cv.height);
  const r = document.createElement('canvas'); r.width = cv.width; r.height = cv.height;
  const g = r.getContext('2d'), e = res * 0.8; g.globalAlpha = 0.6;
  for (const [dx, dy] of [[-e, 0], [e, 0], [0, -e], [0, e]]) g.drawImage(sil, dx, dy);
  g.globalAlpha = 1; g.drawImage(cv, 0, 0);
  return Object.assign({}, s, { cv: r });
}

// ---------------------------------------------------------------------
//  Cache de sprites
// ---------------------------------------------------------------------
const cacheVox = new Map();
let resVox = 0;
function spriteVox(chave, fab, q, a, borda) {
  const res = VOX_RES();
  if (res !== resVox) { cacheVox.clear(); resVox = res; } // girou o celular
  const k = chave + '|' + q + '|' + a;
  let s = cacheVox.get(k);
  if (s) { cacheVox.delete(k); cacheVox.set(k, s); return s; } // mais usado vai para o fim
  s = assarVox(q ? fab().gira(q) : fab(), a, res);
  if (borda) s = comBorda(s);
  cacheVox.set(k, s);
  if (cacheVox.size > 420) cacheVox.delete(cacheVox.keys().next().value);
  return s;
}
// versão pintada de uma cor (golpe, gelo)
function tingirVox(s, cor, forca) {
  const k = cor + forca;
  if (!s.tons) s.tons = {};
  if (s.tons[k]) return s.tons[k];
  const cv = document.createElement('canvas'); cv.width = s.cv.width; cv.height = s.cv.height;
  const g = cv.getContext('2d'); g.drawImage(s.cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = forca; g.fillStyle = cor; g.fillRect(0, 0, cv.width, cv.height);
  return (s.tons[k] = { cv, ox: s.ox, oy: s.oy, res: s.res });
}
function porVox(s, x, y, sx, sy, inclina) {
  const r = 1 / s.res;
  if (sx == null && !inclina) { ctx.drawImage(s.cv, x - s.ox * r, y - s.oy * r, s.cv.width * r, s.cv.height * r); return; }
  ctx.save(); ctx.translate(x, y); ctx.transform(sx || 1, 0, inclina || 0, sy || sx || 1, 0, 0);
  ctx.drawImage(s.cv, -s.ox * r, -s.oy * r, s.cv.width * r, s.cv.height * r); ctx.restore();
}
// para onde o boneco olha: segue o movimento; "alvo" tem prioridade
const olhares = new WeakMap();
function olharDe(j, alvo) {
  let o = olhares.get(j);
  if (!o) { o = { x: j.x, y: j.y, q: j.dir === -1 ? 1 : 0 }; olhares.set(j, o); }
  let dx = j.x - o.x, dy = j.y - o.y;
  const andou = Math.abs(dx) + Math.abs(dy) > 0.004;
  if (andou) { o.x = j.x; o.y = j.y; o.t = performance.now(); }
  if (alvo) { dx = alvo.x - j.x; dy = alvo.y - j.y; }
  if (andou || alvo) {
    const ax = Math.abs(dx), ay = Math.abs(dy), noX = o.q % 2 === 0;
    const emX = noX ? ax >= ay * 0.7 : ax * 0.7 > ay; // evita ficar trocando na diagonal
    o.q = emX ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
  }
  return o.q;
}

// ---------------------------------------------------------------------
//  Pessoas: jogador e NPCs
// ---------------------------------------------------------------------
const ESC_HUMANO = 1.5;
const PELE = '#f0c09a';
const VISUAL_CLASSE = {
  guerreiro: { roupa: '#b3263a', roupa2: '#e8b04a', perna: '#3a3f5c', bota: '#5a3a2a', cabelo: '#6b3a22' },
  mago: { roupa: '#5b34c4', roupa2: '#7ee6f2', perna: '#3b2a7a', bota: '#2a2050', cabelo: '#e8ecff' },
  arqueiro: { roupa: '#1f8a5a', roupa2: '#d9b25f', perna: '#5a4630', bota: '#3f2d1e', cabelo: '#d98a3a' },
  clerigo: { roupa: '#f4efe0', roupa2: '#ffd75e', perna: '#c8b88a', bota: '#8a6a3a', cabelo: '#e8b84a' },
};
const METAL = { 1: '#c9824a', 2: '#b9c6da', 3: '#4a3f73', 4: '#f2d27a' };
for (const a of ILHAS_ALTAS) METAL[a.tier] = a.metal.cor;

// o: { roupa, roupa2, perna, bota, cabelo, pele, passo (-2..2), atq, cls, eq, extra }
function modeloHumano(o) {
  const m = new Vox(44, 42), f = o.passo || 0, eq = o.eq || {};
  // capa (atrás)
  if (o.capa) { m.b(-4 - (f ? 1 : 0), -4, 2, 1, 8, 7, corEsc(o.capa, 0.8)); m.b(-3, -4, 8, 1, 8, 7, o.capa); }
  // pernas e botas
  for (const [y, s] of [[-4, f], [0, -f]]) {
    m.b(-2 + s, y, 0, 4, 4, 4, o.perna); m.b(-2 + Math.trunc(s / 2), y, 4, 4, 4, 3, o.perna);
    m.b(-2 + s, y, 0, 5, 4, 2, o.bota);
    if (o.botaBrilho) m.b(-2 + s, y, 2, 4, 4, 1, o.botaBrilho);
  }
  if (o.saia) { m.b(-3, -5, 2, 6, 10, 5, o.roupa); m.b(-3, -5, 2, 6, 10, 1, o.roupa2); }
  // tronco
  m.b(-2, -4, 7, 4, 8, 8, o.roupa);
  m.b(-2, -4, 7, 4, 8, 1, '#4a3222'); m.b(2, -1, 7, 1, 2, 1, o.roupa2);
  if (o.placa) { // peitoral
    m.b(-3, -4, 9, 6, 8, 5, o.placa, 0.06); m.b(3, -1, 10, 1, 2, 3, o.placaBrilho || o.roupa2, 0.05, true);
    m.b(-3, -4, 14, 6, 2, 1, o.placa); m.b(-3, 2, 14, 6, 2, 1, o.placa);
  } else { m.b(1, -1, 8, 1, 2, 7, o.roupa2, 0.05); }
  // braço de trás (com escudo, se tiver)
  m.b(-1, -7, 11, 3, 3, 4, o.roupa); m.b(-1 + Math.trunc(-f / 2), -7, 7, 3, 3, 4, o.pele);
  if (o.luva) m.b(-1 + Math.trunc(-f / 2), -7, 7, 3, 3, 2, o.luva);
  // braço da arma
  const g = o.luva || o.pele;
  let hx, hz;
  if (o.atq) { m.b(-1, 4, 11, 3, 3, 4, o.roupa); m.b(2, 4, 11, 4, 3, 3, o.pele); m.b(5, 4, 11, 2, 3, 3, g); hx = 6; hz = 12; }
  else { const s = Math.trunc(f / 2); m.b(-1, 4, 11, 3, 3, 4, o.roupa); m.b(-1 + s, 4, 7, 3, 3, 4, o.pele); m.b(-1 + s, 4, 7, 3, 3, 2, g); hx = 1 + s; hz = 8; }
  if (o.ombro) { m.b(-2, 4, 14, 5, 4, 2, o.ombro, 0.06); m.b(-2, -8, 14, 5, 4, 2, o.ombro, 0.06); }
  // cabeça e rosto
  m.b(-4, -4, 15, 8, 8, 8, o.pele, 0.03);
  if (o.pisca) { m.b(3, -3, 18, 1, 2, 1, '#8a5a40'); m.b(3, 1, 18, 1, 2, 1, '#8a5a40'); }
  else for (const y of [-3, 1]) { m.b(3, y, 18, 1, 2, 2, '#ffffff', 0); m.b(3, y === -3 ? -2 : 1, 18, 1, 1, 2, o.olho || '#1c2450', 0); }
  m.b(3, -1, 16, 1, 2, 1, '#b8745a', 0);
  // cabelo
  if (o.cabelo) {
    m.b(-5, -4, 17, 2, 8, 7, o.cabelo); m.b(-4, -5, 18, 6, 1, 6, o.cabelo); m.b(-4, 4, 18, 6, 1, 6, o.cabelo);
    m.b(-4, -4, 22, 8, 8, 2, o.cabelo); m.b(3, -4, 21, 1, 3, 2, o.cabelo); m.b(3, 2, 21, 1, 2, 2, o.cabelo);
  }
  if (o.extra) o.extra(m, hx, hz);
  return m;
}
const corEsc = (hex, f) => '#' + corNum(hex, f).toString(16).padStart(6, '0');

function espadaVox(m, hx, hz, atq, lamina, fio) {
  if (atq) { m.b(hx, 5, hz, 1, 1, 1, '#5a3a2a'); m.b(hx + 1, 3, hz, 1, 5, 1, '#e8b04a'); m.b(hx + 2, 4, hz, 13, 2, 1, lamina, 0.05); m.b(hx + 2, 5, hz + 1, 12, 1, 1, fio, 0.03, true); }
  else { m.b(hx, 5, hz - 1, 1, 1, 3, '#5a3a2a'); m.b(hx - 1, 4, hz + 2, 3, 3, 1, '#e8b04a'); m.b(hx, 5, hz + 3, 2, 1, 13, lamina, 0.05); m.b(hx + 1, 5, hz + 3, 1, 1, 14, fio, 0.03, true); }
}
function modeloJogador(classe, passo, atq, pisca, eq) {
  const v = VISUAL_CLASSE[classe], arma = eq.a, r = arma ? arma.r : 0;
  const lamina = arma ? ({ 1: '#e0a878', 2: '#d5e0f2', 3: '#6a5a9c', 4: '#fff0b8' })[arma.t] || corEsc(METAL[arma.t] || '#d5e0f2', 1.2) : '#d5e0f2';
  const energia = arma && r >= 1 ? arma.c : { guerreiro: '#ffffff', mago: '#b48cff', arqueiro: '#ffe9a8', clerigo: '#ffe07a' }[classe];
  return modeloHumano(Object.assign({}, v, {
    pele: PELE, passo, atq, pisca, saia: classe === 'mago' || classe === 'clerigo',
    capa: eq.p && eq.p.r >= 2 ? eq.p.c : classe === 'guerreiro' ? '#7a1a34' : classe === 'clerigo' ? '#3a6ad0' : null,
    placa: eq.p ? METAL[eq.p.t] : classe === 'guerreiro' ? '#8f9bb8' : null, placaBrilho: eq.p ? eq.p.c : null,
    ombro: eq.p ? METAL[eq.p.t] : classe === 'guerreiro' ? '#aab6cf' : null,
    luva: eq.l ? METAL[eq.l.t] : null, bota: eq.b ? METAL[eq.b.t] : v.bota, botaBrilho: eq.b ? eq.b.c : null,
    extra(m, hx, hz) {
      if (classe === 'guerreiro') {
        // elmo aberto com penacho
        const e = eq.e ? METAL[eq.e.t] : '#aab6cf';
        m.b(-5, -5, 20, 10, 10, 4, e, 0.06); m.b(-5, -5, 16, 7, 1, 4, e, 0.06); m.b(-5, 4, 16, 7, 1, 4, e, 0.06); m.b(-5, -5, 16, 1, 10, 4, e, 0.06);
        m.b(-5, -1, 24, 9, 2, 3, '#e23a4e'); m.b(-7, -1, 19, 2, 2, 7, '#c22a40');
        m.b(4, -5, 20, 1, 10, 1, '#e8b04a');
        // escudo no braço de trás
        m.b(-2, -9, 5, 6, 1, 9, '#33407a'); m.b(-1, -10, 6, 4, 1, 7, '#4a5cab'); m.b(0, -11, 8, 2, 1, 3, '#7ee6f2', 0.04, true);
        espadaVox(m, hx, hz, atq, lamina, energia);
      } else if (classe === 'mago') {
        // chapéu pontudo
        const c = '#4a28ad';
        m.b(-7, -7, 22, 14, 14, 1, c); m.b(-5, -5, 23, 10, 10, 2, c); m.b(-5, -5, 23, 10, 10, 1, '#7ee6f2');
        m.b(-4, -4, 25, 8, 8, 3, c); m.b(-4, -3, 28, 6, 6, 3, c); m.b(-5, -2, 31, 4, 4, 3, c); m.b(-7, -1, 33, 4, 2, 2, c);
        m.b(4, -1, 24, 1, 2, 2, '#ffd75e', 0.03, true);
        // cajado com cristal
        const z = atq ? 6 : 0, x = hx + (atq ? 1 : 1);
        m.b(x, 5, z, 1, 1, 21, '#7a4e30'); m.b(x - 1, 4, z + 20, 3, 3, 1, '#e8b04a');
        m.luz(x - 1, 4, z + 22, 3, 3, 4, energia); m.luz(x, 5, z + 21, 1, 1, 7, '#ffffff');
      } else if (classe === 'clerigo') {
        // tiara, auréola e maça de luz
        m.b(-5, -5, 21, 10, 10, 1, '#ffd75e', 0.04); m.luz(4, -1, 21, 1, 2, 2, '#7ee6f2');
        for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; m.luz(Math.round(Math.cos(a) * 5 - 0.5), Math.round(Math.sin(a) * 5 - 0.5), 28, 1, 1, 1, '#fff0a0'); }
        m.b(2, -3, 2, 1, 2, 6, '#ffd75e'); m.b(2, 1, 2, 1, 2, 6, '#ffd75e');
        if (atq) { m.b(hx, 5, hz, 10, 1, 1, '#8a6a3a'); m.b(hx + 9, 3, hz - 2, 5, 5, 5, lamina, 0.05); m.luz(hx + 10, 2, hz - 1, 3, 7, 3, energia); m.luz(hx + 14, 4, hz - 1, 1, 3, 3, '#ffffff'); }
        else { m.b(hx, 5, hz - 3, 1, 1, 14, '#8a6a3a'); m.b(hx - 2, 3, hz + 10, 5, 5, 5, lamina, 0.05); m.luz(hx - 3, 4, hz + 11, 7, 3, 3, energia); m.luz(hx - 1, 2, hz + 11, 3, 7, 3, energia); m.luz(hx, 5, hz + 15, 1, 1, 2, '#ffffff'); }
      } else {
        // capuz e aljava
        const c = '#17694a';
        m.b(-5, -5, 21, 9, 10, 4, c); m.b(-5, -5, 15, 7, 1, 7, c); m.b(-5, 4, 15, 7, 1, 7, c); m.b(-6, -5, 15, 2, 10, 9, c); m.b(-8, -2, 20, 2, 4, 3, c);
        m.b(-5, -2, 8, 2, 3, 9, '#7a4e30'); m.b(-5, -2, 17, 1, 1, 3, '#ffffff'); m.b(-4, 0, 17, 1, 1, 3, '#ff7a90');
        const x = hx + 1, md = arma ? ({ 1: '#9a5a2c', 2: '#4a5470', 3: '#8a3a24', 4: '#e8c060' })[arma.t] || corEsc(METAL[arma.t] || '#9a5a2c', 0.85) : '#9a5a2c', zc = hz + 1;
        // arco: curva para a frente
        for (let k = -8; k <= 8; k++) { const c2 = Math.round((1 - (k * k) / 64) * 4); m.b(x + c2 - 1, 5, zc + k, 2, 1, 1, md); if (Math.abs(k) >= 7) m.luz(x + c2 - 1, 5, zc + k, 2, 1, 1, energia); }
        for (let k = -7; k <= 7; k++) m.b(x - 1 - (atq ? Math.round((1 - Math.abs(k) / 7) * 3) : 0), 5, zc + k, 1, 1, 1, '#f5f0dc', 0);
        if (atq) m.b(x - 4, 5, zc, 11, 1, 1, '#ffe9a8', 0.03, true);
      }
      if (eq.e && classe !== 'guerreiro') { m.b(-5, -5, 21, 10, 10, 1, METAL[eq.e.t], 0.06); }
      if (eq.e) m.luz(4, -1, 20, 1, 2, 2, eq.e.c);
    },
  }));
}
function chaveEquip(eq) { return ['a', 'e', 'p', 'l', 'b'].map((k) => (eq[k] ? eq[k].t + eq[k].c + (eq[k].r >= 2 ? 'x' : '') : '-')).join(''); }
function spriteJogador(classe, passo, atq, pisca, eq, q) {
  return spriteVox(`J${classe}${passo}${atq ? 1 : 0}${pisca ? 1 : 0}${chaveEquip(eq)}`, () => modeloJogador(classe, passo, atq, pisca, eq), q, ESC_HUMANO, true);
}
function spriteNpc(npc, pisca) {
  return spriteVox('N' + npc.nome + (pisca ? 1 : 0), () => modeloHumano({
    roupa: npc.cor, roupa2: '#e8b04a', perna: '#3a3048', bota: '#2a2038', pele: PELE, pisca, saia: !npc.bandana,
    cabelo: npc.barba ? '#eef2fb' : npc.bandana ? '#241c2c' : '#cfd8f0',
    extra(m, hx, hz) {
      if (npc.barba) {
        m.b(3, -4, 13, 2, 8, 4, '#eef2fb'); m.b(3, -2, 10, 2, 4, 3, '#eef2fb'); m.b(4, -3, 17, 1, 6, 1, '#eef2fb');
        m.b(-7, -7, 22, 14, 14, 1, npc.chapeu); m.b(-4, -4, 23, 8, 8, 5, npc.chapeu); m.b(-5, -5, 23, 10, 10, 1, '#e8b04a');
        m.b(hx + 1, 5, 0, 1, 1, 17, '#7a4e30');
      } else if (npc.capuz) {
        const c = npc.chapeu;
        m.b(-5, -5, 21, 9, 10, 4, c); m.b(-5, -5, 14, 7, 1, 8, c); m.b(-5, 4, 14, 7, 1, 8, c); m.b(-6, -5, 14, 2, 10, 10, c);
        m.b(hx, 4, 6, 3, 3, 1, '#e8b04a'); m.luz(hx, 4, 2, 3, 3, 4, '#ffd98a'); m.b(hx, 4, 1, 3, 3, 1, '#e8b04a');
      } else {
        m.b(-5, -5, 20, 10, 10, 2, npc.chapeu); m.b(-7, -1, 17, 2, 3, 4, npc.chapeu);
        m.b(hx, 5, 1, 1, 1, 16, '#7a4e30'); m.b(hx - 2, 3, 16, 5, 5, 4, '#8a93ad'); m.luz(hx + 3, 4, 17, 1, 3, 2, '#ff9a4a');
        m.b(2, -3, 5, 1, 6, 8, '#5a3a2a');
      }
    },
  }), 1, ESC_HUMANO, true);
}

// ---------------------------------------------------------------------
//  Monstros
// ---------------------------------------------------------------------
const MODELO_MOB = {
  gosma(c) {
    const m = new Vox(26, 20);
    for (let z = 0; z < 12; z++) { // bolha: camadas de um círculo
      const r = 7.6 * Math.sqrt(Math.max(0.1, 1 - Math.pow((z - 4) / 8.2, 2)));
      for (let y = -8; y < 8; y++) { const l = Math.floor(Math.sqrt(Math.max(0, r * r - (y + 0.5) * (y + 0.5)))); if (l) m.b(-l, y, z, l * 2, 1, 1, corEsc(c, 1 + z * 0.045), 0.03); }
    }
    m.luz(-4, -3, 11, 3, 2, 1, '#ffffff');
    for (const y of [-4, 2]) { m.b(6, y, 4, 2, 2, 3, '#10203a', 0); m.b(7, y, 6, 1, 1, 1, '#ffffff', 0); }
    m.b(7, -1, 3, 1, 2, 1, '#10203a', 0);
    return m;
  },
  carang(c, f, atq, ch) {
    const m = new Vox(34, 26), e = corEsc(c, 0.75);
    for (let k = -1; k <= 1; k++) for (const s of [-1, 1]) { const p = (k + (s > 0 ? f : -f)) | 0; m.b(k * 4 - 1 + (Math.abs(p) % 2), s > 0 ? 7 : -9, 1, 2, 2, 3, e); m.b(k * 4 - 1 + (Math.abs(p) % 2), s > 0 ? 9 : -10, 0, 2, 1, 2, e); }
    m.massa(-6, -8, 3, 12, 16, 5, c, 0.09, 0.5); m.massa(-5, -6, 8, 9, 12, 3, corEsc(c, 1.12), 0.09, 0.6);
    m.b(5, -6, 3, 1, 12, 2, '#ffd9a8');
    const a = atq ? 3 : 0;
    for (const s of [-1, 1]) { const y = s > 0 ? 7 : -11; m.b(4, s > 0 ? 6 : -8, 4, 3, 2, 2, e); m.massa(6 + a, y, 4, 6, 4, 5, c, 0.09, 0.3, s); m.tira(9 + a, y, 6, 3, 4, 1); m.b(9 + a, y + 1, 5, 3, 1, 1, '#fff0dc'); }
    for (const y of [-3, 2]) { m.b(4, y, 9, 1, 1, 3, e); m.b(4, y - 0, 12, 2, 2, 2, '#ffffff', 0); m.b(5, y, 12, 1, 1, 2, '#10142c', 0); }
    if (ch) { m.b(-4, -4, 11, 7, 8, 2, '#f2c14a', 0.06); for (const [x, y] of [[-4, -4], [2, -4], [-4, 3], [2, 3], [-1, -4], [-1, 3]]) m.b(x, y, 13, 1, 1, 2, '#f2c14a'); m.luz(3, -1, 11, 1, 2, 2, '#ff4a6a'); for (const [x, y] of [[-5, -7], [-5, 5], [-6, -1]]) m.massa(x, y, 7, 3, 3, 4, '#8a93ad', 0.08, 0.3); }
    return m;
  },
  lobo(c, f, atq, ch, mid, luz) {
    const m = new Vox(46, 36), rep = mid !== 'lobo', br = luz || '#ffb23a', br2 = luz || '#ff7a2a', e = corEsc(c, 0.72), a = atq ? 2 : 0;
    const alt = rep ? 4 : 6; // répteis são mais baixos
    for (const [x, y, s] of [[-8, -4, f], [-8, 2, -f], [4, -4, -f], [4, 2, f]]) { m.b(x + s, y, 0, 3, 2, 2, e); m.b(x + Math.trunc(s / 2), y, 2, 3, 2, alt - 2, e); }
    m.massa(-9, -4, alt, 17, 8, 7, c, 0.1, 0.3); m.b(-8, -3, alt, 15, 6, 1, corEsc(c, 1.35));
    if (rep) { // salamandra e wyrm: dorso em brasa, cauda grossa
      m.b(-14, -2, alt + 1, 5, 4, 4, c); m.b(-18, -1, alt + 2, 4, 2, 3, c); m.luz(-20, -1, alt + 3, 2, 2, 3, br);
      for (let x = -13; x < 8; x += 4) { m.luz(x, -1, alt + (x < -9 ? 5 : 7), 2, 2, 2 + ((x + 13) >> 2) % 2, br); }
      m.luz(-6, 4 - 1, alt + 3, 2, 1, 2, br2); m.luz(0, 4 - 1, alt + 4, 3, 1, 1, br2); m.luz(4, 3, alt + 2, 1, 1, 3, br);
      m.massa(8 + a, -4, alt + 3, 8, 8, 6, c, 0.09, 0.3); m.b(14 + a, -3, alt + 3, 4, 6, 3, corEsc(c, 1.1)); m.b(14 + a, -3, alt + 3, 4, 6, 1, '#ffe0a8');
      for (const y of [-4, 3]) { m.luz(13 + a, y, alt + 6, 2, 1, 2, '#fff27a'); }
      if (ch) { // wyrm: chifres e asas
        for (const y of [-5, 3]) { m.b(8 + a, y, alt + 9, 3, 2, 2, '#2a1c2c'); m.b(5 + a, y, alt + 11, 4, 2, 2, '#2a1c2c'); m.b(3 + a, y, alt + 13, 3, 2, 2, '#4a3448'); }
        for (const s of [-1, 1]) for (let k = 0; k < 11; k++) { const y = s > 0 ? 4 + k : -5 - k; m.b(-7 + (k >> 2), y, alt + 7 + k, 2, 1, 2, '#7a2a1c'); m.b(-13 + (k >> 1), y, alt + 6 + k - (k % 3 === 0 ? 1 : 0), 7, 1, 1, k % 4 === 3 ? '#ff7a2a' : '#c2461f'); }
      }
    } else {
      m.b(-13, -1, alt + 4, 4, 3, 3, c); m.b(-16, -1, alt + 6, 4, 3, 3, corEsc(c, 1.15)); m.b(-17, 0, alt + 7, 1, 1, 2, '#ffffff');
      m.massa(3, -5, alt + 1, 6, 10, 9, corEsc(c, 1.12), 0.12, 0.6); // juba
      m.massa(7 + a, -4, alt + 5, 8, 8, 7, c, 0.09, 0.2); m.b(14 + a, -2, alt + 5, 4, 4, 3, corEsc(c, 1.3)); m.b(17 + a, -1, alt + 7, 1, 2, 1, '#141828');
      for (const y of [-4, 2]) { m.b(8 + a, y, alt + 12, 2, 2, 3, e); m.b(14 + a, y + (y < 0 ? 1 : 0), alt + 9, 1, 1, 1, '#ffd23a', 0, true); }
    }
    return m;
  },
  humano(c, f, atq, ch, mid) {
    const m = new Vox(40, 36);
    if (mid === 'esqueleto') {
      const o = '#e8ead8', s = '#23263f';
      for (const [y, p] of [[-3, f], [1, -f]]) { m.b(-1 + p, y, 0, 3, 2, 1, o); m.b(-1 + p, y, 1, 2, 2, 3, o); m.b(-1, y, 4, 2, 2, 3, o); }
      m.b(-2, -3, 7, 4, 6, 1, o); m.b(-1, -1, 8, 2, 2, 7, o); for (const z of [9, 11, 13]) m.b(-2, -4, z, 4, 8, 1, o);
      m.b(-1, -6, 7, 2, 2, 7, o); if (atq) m.b(0, 4, 12, 8, 2, 2, o); else m.b(-1, 4, 7, 2, 2, 7, o);
      m.b(-4, -4, 15, 8, 8, 7, o, 0.06); m.b(-3, -3, 14, 7, 6, 1, o);
      for (const y of [-3, 1]) { m.b(3, y, 17, 1, 2, 3, s, 0); m.luz(3, y + (y < 0 ? 1 : 0), 18, 1, 1, 1, '#7ee6f2'); } m.b(3, -2, 15, 1, 4, 1, s, 0);
      m.b(-5, -5, 21, 9, 10, 2, '#5a6484'); m.b(-3, -3, 23, 6, 6, 1, '#5a6484');
      const x = atq ? 8 : 1, z = atq ? 12 : 8;
      if (atq) m.b(x, 4, z, 10, 2, 1, '#8a9ab8'); else { m.b(x, 4, z - 1, 1, 2, 2, '#5a3a2a'); m.b(x, 4, z + 1, 1, 2, 11, '#8a9ab8'); }
      m.b(-2, -8, 6, 6, 1, 8, '#5a4a5c'); m.b(0, -9, 9, 2, 1, 2, '#c8a04a');
    } else if (mid === 'cavaleiro') { // armadura vazia
      const o = c, e = corEsc(c, 0.65), v = '#10142c', x = atq ? 7 : 1;
      m.b(-4, -4, 2, 1, 8, 13, '#7a2438', 0.08);
      for (const [y, p] of [[-4, f], [1, -f]]) { m.b(-2 + p, y, 0, 5, 3, 2, e); m.b(-1 + p, y, 2, 3, 3, 5, o); }
      m.b(-3, -4, 7, 6, 8, 8, o, 0.07); m.b(3, -1, 8, 1, 2, 6, '#fff0c0'); m.b(-3, -4, 7, 6, 8, 1, e);
      m.b(-3, -8, 12, 6, 4, 4, e, 0.07); m.b(-3, 4, 12, 6, 4, 4, e, 0.07); m.b(-1, -7, 6, 3, 3, 6, o);
      if (atq) m.b(1, 4, 11, 6, 3, 3, o); else m.b(-1, 4, 6, 3, 3, 6, o);
      m.b(-4, -4, 16, 8, 8, 8, o, 0.07); m.b(4, -3, 18, 1, 6, 3, v, 0); for (const y of [-2, 1]) m.luz(4, y, 19, 1, 1, 1, '#7ee6f2');
      m.b(-3, -1, 24, 6, 2, 3, '#c22a40'); m.b(-6, -1, 20, 3, 2, 6, '#a82038');
      if (atq) { m.b(x, 5, 12, 14, 2, 1, '#e8ecff'); m.b(x, 3, 12, 1, 6, 1, e); } else { m.b(x, 5, 6, 1, 1, 3, '#5a3a2a'); m.b(x - 1, 4, 9, 3, 3, 1, e); m.b(x, 5, 10, 2, 1, 15, '#e8ecff', 0.04); }
      m.b(-1, -10, 4, 5, 1, 9, e); m.b(0, -11, 6, 3, 1, 5, '#fff0c0');
    } else { // diabrete
      const e = corEsc(c, 1.2);
      for (const [y, p] of [[-3, f], [1, -f]]) m.b(-1 + p, y, 0, 3, 2, 5, c);
      m.b(-2, -4, 5, 4, 8, 7, c, 0.12); m.luz(2 - 1, -1, 7, 1, 2, 3, '#ff8a3a');
      m.b(-1, -6, 6, 2, 2, 6, e); if (atq) m.b(0, 4, 9, 6, 2, 2, e); else m.b(-1, 4, 6, 2, 2, 6, e);
      m.b(-4, -4, 12, 8, 8, 7, c, 0.1);
      for (const y of [-3, 1]) m.luz(3, y, 15, 1, 2, 2, '#ffb23a'); m.b(3, -2, 13, 1, 4, 1, '#ffe9c8');
      for (const y of [-5, 3]) { m.b(-1, y, 18, 2, 2, 3, '#8a2030'); m.b(0, y, 21, 2, 2, 2, '#c23a3a'); }
      for (const s of [-1, 1]) for (let k = 0; k < 7; k++) m.b(-5, s > 0 ? 3 + k : -4 - k, 9 + k - (k > 4 ? (k - 4) * 2 : 0), 1, 1, 6 - (k >> 1), k % 3 === 2 ? '#c23a3a' : '#5a1a2c');
      m.b(-6, 0, 4, 4, 1, 1, c); m.b(-8, 0, 5, 2, 1, 3, c); m.luz(-9, -1, 8, 2, 3, 2, '#ff8a3a');
      const x = atq ? 6 : 1; m.b(x, 4, atq ? 9 : 1, 1, 1, atq ? 1 : 16, '#3a2430'); if (atq) m.luz(x + 1, 3, 8, 3, 3, 3, '#ff8a3a'); else m.luz(x - 1, 3, 17, 3, 3, 3, '#ff8a3a');
    }
    return m;
  },
  harpia(c, f) {
    const m = new Vox(46, 40), e = corEsc(c, 0.72), b = '#f4f6ff', p = '#e8b04a';
    for (const y of [-3, 1]) { m.b(-1, y, 3, 2, 2, 5, p); m.b(-1, y, 2, 4, 2, 1, p); }
    m.massa(-4, -4, 7, 8, 8, 9, c, 0.1, 0.4); m.b(3, -3, 8, 1, 6, 6, b); m.b(-9, -2, 8, 5, 4, 2, e); m.b(-13, -1, 7, 4, 2, 2, b);
    m.massa(-2, -4, 16, 8, 8, 7, '#f0c09a', 0.05, 0.2); m.b(-4, -4, 17, 3, 8, 7, e); m.b(-3, -4, 22, 8, 8, 2, e); m.b(-4, -1, 24, 5, 2, 3, b);
    for (const y of [-3, 1]) { m.b(5, y, 19, 1, 2, 2, '#ffffff', 0); m.b(5, y + (y < 0 ? 1 : 0), 19, 1, 1, 2, '#c22a40', 0); } m.b(6, -1, 17, 2, 2, 2, p);
    for (const s of [-1, 1]) for (let k = 0; k < 14; k++) { // asas
      const y = s > 0 ? 4 + k : -5 - k, z = 13 + Math.round(k * f * 0.35 + Math.sin(k / 14 * 3.1) * 3);
      m.b(-3 - (k >> 2), y, z, 4, 1, 2, k % 2 ? c : e); m.b(-6 - (k >> 1), y, z - 4 + (k >> 2), 4 + (k >> 2), 1, 4, k > 9 ? b : c, 0.12);
    }
    return m;
  },
  serafim(c, f, atq) {
    const m = new Vox(56, 60), ouro = '#ffd75e', som = '#5a3a8a', a = atq ? 3 : 0;
    for (let z = 0; z < 14; z++) { const r = Math.round(3 + (14 - z) * 0.25); m.b(-r, -r, z + 3, r * 2, r * 2, 1, z < 3 ? som : corEsc(c, 0.8 + z * 0.015), 0.08); }
    m.b(-3, -5, 17, 6, 10, 10, c, 0.06); m.b(3, -2, 18, 1, 4, 8, ouro); m.luz(4, -1, 21, 1, 2, 3, '#ff5a8a'); m.b(-4, -6, 25, 8, 12, 3, ouro, 0.06);
    m.b(-1 + a, -8, 16, 3, 3, 10, c); m.b(-1 + a, 5, 16, 3, 3, 10, c);
    m.b(-4, -4, 28, 8, 8, 8, '#e8dcf8', 0.04); m.b(-5, -5, 32, 9, 10, 5, '#f4f0ff', 0.08); m.b(-6, -4, 26, 3, 8, 8, '#f4f0ff', 0.08);
    for (const y of [-3, 1]) m.luz(4, y, 31, 1, 2, 2, '#ff3a6a'); m.b(3, -4, 30, 1, 1, 6, som); m.b(3, 0, 28, 1, 1, 3, som);
    for (let k = 0; k < 28; k++) { const t = k / 28 * Math.PI * 2; if (k % 9 === 4) continue; m.luz(Math.round(Math.cos(t) * 7 - 0.5), Math.round(Math.sin(t) * 7 - 0.5), 41, 1, 1, 2, ouro); } // auréola quebrada
    for (const [z0, n, d] of [[27, 19, 1], [20, 15, 0.2], [13, 11, -0.5]]) for (const s of [-1, 1]) for (let k = 0; k < n; k++) { // seis asas
      const y = s > 0 ? 5 + k : -6 - k, z = z0 + Math.round(k * (d + f * 0.12) * 0.7);
      m.b(-6, y, z, 2, 1, 2, ouro); m.b(-8 - (k >> 3), y, z - 5 + (k >> 2), 2, 1, 6, k > n - 5 ? som : k % 3 === 2 ? '#d8ccf0' : '#ffffff', 0.05);
    }
    const x = atq ? 8 : 3; // lança de luz
    if (atq) { m.b(2, 6, 21, 12, 1, 1, ouro); m.luz(14, 5, 20, 6, 3, 3, '#ff8ab0'); m.luz(20, 6, 21, 3, 1, 1, '#ffffff'); }
    else { m.b(x, 6, 4, 1, 1, 32, ouro); m.luz(x - 1, 5, 36, 3, 3, 6, '#ff8ab0'); m.luz(x, 6, 42, 1, 1, 3, '#ffffff'); }
    return m;
  },
  aranha(c, f) {
    const m = new Vox(40, 24), e = corEsc(c, 0.65);
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
      const x = 6 - k * 5 + ((k + (s > 0 ? 0 : 1)) % 2 ? f : -f), y = (v) => (s > 0 ? v : -v - 1);
      for (let u = 0; u < 5; u++) m.b(x, y(4 + u), 5 + u, 1, 1, 2, e);
      for (let u = 0; u < 4; u++) m.b(x, y(9 + u), 8 - u * 2, 1, 1, 3, e); m.b(x, y(13), 0, 1, 1, 3, e);
    }
    m.massa(-13, -6, 5, 13, 12, 9, c, 0.1, 0.6); m.massa(0, -4, 5, 8, 8, 6, corEsc(c, 1.15), 0.1, 0.4);
    for (const [x, y, h] of [[-9, -3, 5], [-7, 1, 7], [-11, 2, 4]]) { m.luz(x, y, 13, 2, 2, h - 1, '#c9a8ff'); m.luz(x, y, 12 + h, 1, 1, 1, '#ffffff'); }
    for (const [y, z] of [[-3, 8], [-1, 9], [1, 9], [3, 8], [-2, 7], [2, 7]]) m.luz(7, y, z, 1, 1, 1, '#ff7a9a');
    m.b(8, -2, 4, 1, 1, 3, '#f4ecff'); m.b(8, 2, 4, 1, 1, 3, '#f4ecff');
    return m;
  },
  golem(c, f, atq, ch, mid, luz) {
    const m = new Vox(44, 46), e = corEsc(c, 0.8), a = atq ? 4 : 0;
    const nuc = luz || { golem: '#ffd75e', sentinela: '#d8f6ff', guardiao: '#eaffff', troll: '#ff7a2a', colosso: '#7ee6f2' }[mid] || '#ffd75e';
    for (const [y, s] of [[-6, f], [2, -f]]) m.massa(-3 + s, y, 0, 6, 5, 8, e, 0.12, 0.3, 3);
    m.massa(-5, -8, 7, 9, 16, 13, c, 0.12, 0.4, 5); m.massa(-6, -9, 16, 11, 18, 5, corEsc(c, 1.1), 0.12, 0.4, 7);
    m.b(3, -5, 9, 1, 3, 2, e); m.luz(4, -2, 12, 1, 4, 4, nuc); m.luz(5, -1, 13, 1, 2, 2, '#ffffff');
    m.massa(-3 + (f >> 1), -14, 5, 7, 6, 15, c, 0.12, 0.35, 9); m.massa(-3 + a - (f >> 1), 8, 5 + a, 7, 6, 15, c, 0.12, 0.35, 11);
    m.massa(-3, -5, 21, 9, 10, 8, corEsc(c, 1.08), 0.1, 0.25, 13);
    for (const y of [-4, 1]) m.luz(5, y, 24, 1, 3, 2, nuc);
    if (mid === 'troll') { if (luz) for (const [y, h] of [[-8, 9], [5, 7]]) { m.b(-8, y, 18, 3, 3, h, '#4a4450'); m.luz(-7, y + 1, 18 + h, 1, 1, 2, luz); } for (const y of [-4, 3]) m.b(6, y, 21, 1, 1, 4, '#fff0d0'); m.b(-3, -4, 29, 6, 8, 2, '#5a2a1c'); m.b(-2, -9, 21, 6, 3, 2, '#4a3a30'); m.b(4 + a, 10, 3 + a, 3, 3, 20, '#5a3a24'); m.massa(2 + a, 8, 20 + a, 7, 7, 9, '#6a4630', 0.12, 0.3); m.luz(8 + a, 10, 23 + a, 1, 3, 3, '#ff7a2a'); }
    else if (ch) {
      const k1 = luz || (mid === 'guardiao' ? '#5ef0d8' : '#8fe0ff'), k2 = luz ? '#8a5aff' : mid === 'guardiao' ? '#c79bff' : '#ffffff';
      for (const [x, y, z, h, k] of [[-5, -13, 20, 9, k1], [-3, -11, 20, 6, k2], [-5, 10, 20, 9, k1], [-3, 9, 20, 6, k2], [-7, -3, 20, 14, k1], [-7, 1, 20, 11, k2], [-2, -1, 29, 6, k1]]) { m.luz(x, y, z, 3, 3, h - 2, k); m.luz(x + 1, y + 1, z + h - 2, 1, 1, 3, '#ffffff'); }
    } else if (mid === 'colosso') { const o = '#ffd75e'; m.b(-6, -9, 20, 11, 18, 1, o); m.b(-4, -6, 28, 9, 12, 2, o); for (const y of [-5, -1, 3]) m.b(3, y, 30, 1, 2, 3, o); m.b(-5, -8, 8, 9, 16, 1, o); }
    else { m.b(-6, -8, 21, 6, 4, 1, '#5a9a5a'); m.b(-4, 3, 21, 5, 5, 1, '#5a9a5a'); m.b(-3, -5, 29, 5, 4, 1, '#5a9a5a'); m.luz(-4, 5, 21, 2, 2, 4, '#b48cff'); }
    return m;
  },
};
function spriteMob(m, passo, atq, q) {
  const esc = m.d.escala || 1, d = m.d, mid = d.mod || m.mid;
  return spriteVox(`M${mid}${d.forma}${d.cor}${passo}${atq ? 1 : 0}${m.chefe ? 'c' : ''}`, () => MODELO_MOB[d.forma](d.cor, passo, atq, m.chefe, mid, d.luz), q, (d.forma === 'golem' ? 1.25 : 1.45) * (esc > 1 ? esc * 0.85 : 1), true);
}

// ---------------------------------------------------------------------
//  Natureza
// ---------------------------------------------------------------------
function spriteArvore(rid, v, cor, vivo) {
  const n = (v * 4) | 0, frut = rid === 'arvore1' && v > 0.7;
  return spriteVox(`A${rid}${n}${vivo ? 1 : 0}${frut ? 1 : 0}`, () => {
    const m = new Vox(24, 34), alt = 6 + n % 3, tr = { arvore1: '#7a4e30', arvore2: '#3d3a5c', arvore3: '#2c2028', arvore4: '#f0e8e0' }[rid] || RECURSOS[rid].tronco || '#7a4e30';
    m.b(-2, -2, 0, 4, 4, 1, tr, 0.12); m.b(-1, -1, 1, 3, 3, vivo ? alt + 2 : 5, tr, 0.12); m.b(2, 0, 0, 1, 2, 1, tr); m.b(-3, -1, 0, 1, 1, 1, tr);
    if (!vivo) { m.b(-1, -1, 5, 3, 3, 1, '#d9a870', 0.06); return m; }
    const alta = RECURSOS[rid].copa;
    if (alta && alta !== 'copa') { COPA_ALTA[alta](m, alt, n, RECURSOS[rid]); return m; }
    if (rid === 'arvore2') { // pinheiro sombrio com pontas de cristal
      const c = '#2c6f8a';
      [[14, 4], [11, 4], [8, 4], [5, 4], [2, 3]].forEach(([w, h], k) => { m.massa(-(w >> 1), -(w >> 1), alt - 2 + k * 4, w, w, h, corEsc(c, 0.85 + k * 0.09), 0.13, 0.6, n + k); });
      m.massa(-4, -4, alt + 9, 8, 8, 1, '#a9dff0', 0.08, 0.6, n); m.luz(0, 0, alt + 17, 1, 1, 3, '#c9a8ff');
      return m;
    }
    if (rid === 'arvore3') { // árvore de brasa
      m.b(2, -1, alt, 4, 2, 2, tr); m.b(-5, 0, alt + 1, 4, 2, 2, tr); m.luz(0, 1, 3, 1, 1, 4, '#ff7a2a');
      m.massa(-6, -5, alt + 3, 11, 11, 5, '#a8301f', 0.16, 0.6, n); m.massa(-4, -4, alt + 8, 9, 8, 4, '#d9531f', 0.16, 0.6, n + 3); m.massa(-2, -2, alt + 12, 5, 5, 2, '#ffa23a', 0.1, 0.5, n);
      for (const [x, y, z] of [[4, -2, 5], [4, 3, 6], [-3, 5, 4], [2, 5, 6], [4, 1, 9]]) m.luz(x, y, alt + z, 1, 1, 1, '#ffe07a');
      return m;
    }
    const c = (alta ? [0.92, 1.05, 0.82, 1.15].map((f) => corEsc(cor, f)) : rid === 'arvore4' ? ['#f0a83a', '#e8883a', '#f4c04a', '#e87a5a'] : ['#2b7d38', '#33883a', '#237048', '#3f9440'])[n];
    m.massa(-6, -6, alt, 12, 12, 7, corEsc(c, 0.9), 0.24, 0.6, n); m.massa(-7 + n, -5, alt + 2, 5, 10, 4, c, 0.24, 0.6, n + 2);
    m.massa(-4, -5, alt + 7, 9, 9, 4, c, 0.24, 0.6, n + 5); m.massa(-3 + (n % 2), -3, alt + 11, 5, 5, 2, corEsc(c, 1.18), 0.12, 0.5, n);
    if (frut) for (const [x, y, z] of [[5, -3, 2], [5, 2, 4], [-3, 5, 3], [2, 5, 1], [4, 0, 8], [-1, 3, 9]]) { m.b(x, y, alt + z, 1, 1, 1, '#ff4a5e', 0.03); }
    return m;
  }, 0, 2, true);
}
function spriteRocha(rid, v, cheia) {
  const n = (v * 3) | 0;
  return spriteVox(`R${rid}${n}${cheia ? 1 : 0}`, () => {
    const m = new Vox(24, 18), c = { rocha1: '#7f88a6', rocha2: '#6d7898', rocha3: '#4a4260', rocha4: '#d8d0e0' }[rid] || RECURSOS[rid].pedra || '#7f88a6', o = { rocha1: '#ff9d4d', rocha2: '#dbe8ff', rocha3: '#a56bff', rocha4: '#ffc21a' }[rid] || RECURSOS[rid].cor;
    if (!cheia) { m.massa(-5, -4, 0, 6, 6, 3, c, 0.12, 0.5, n); m.massa(2, 1, 0, 4, 4, 2, c, 0.12, 0.5, n + 1); m.massa(-1, 4, 0, 3, 3, 2, c, 0.12, 0.3); return m; }
    m.massa(-7, -6, 0, 13, 12, 6, c, 0.12, 0.5, n); m.massa(-5, -5 + n, 6, 8, 8, 4, corEsc(c, 1.1), 0.12, 0.5, n + 2); m.massa(-3, -3 + n, 10, 4, 4, 2, corEsc(c, 1.2), 0.1, 0.4); m.massa(4, 3, 0, 4, 5, 3, corEsc(c, 0.9), 0.12, 0.4);
    for (const [x, y, z, w, d, h] of [[5, -4, 2, 1, 2, 2], [5, 0, 3, 1, 3, 1], [-4, 5, 2, 3, 1, 2], [1, 5, 3, 2, 1, 1], [-3, 0, 10 - 1, 2, 2, 1], [2, -3, 6, 1, 2, 2]]) m.luz(x, y, z, w, d, h, o);
    return m;
  }, 0, 1.9, true);
}
function prismas(m, lista, c1, c2) {
  for (const [x, y, z, w, h] of lista) { m.luz(x, y, z, w, w, h, c1); if (w > 1) m.luz(x, y, z + h, w - 1, w - 1, 2, c2); if (w > 2) m.luz(x, y, z + h + 2, 1, 1, 2, '#ffffff'); m.luz(x + w - 1, y + w - 1, z, 1, 1, h, c2); }
}
function spriteCristal(tipo, v) { // tipo: 'aurora' (coleta) ou 'violeta' (enfeite)
  const n = (v * 3) | 0, au = tipo === 'aurora';
  return spriteVox(`C${tipo}${n}`, () => {
    const m = new Vox(20, 30), a = au ? '#2fd8c4' : ['#8a4dff', '#b04dff', '#5a6bff'][n], b = au ? '#a8fff0' : '#dcb8ff';
    m.massa(-5, -5, 0, 10, 10, 2, '#4a4668', 0.12, 0.6, n);
    prismas(m, au ? [[-2, -2, 1, 4, 15], [2, -4, 1, 3, 8], [-5, 1, 1, 3, 10], [2, 2, 1, 2, 6]] : [[-2, -2, 1, 3, 6 + n * 2], [2, 0, 1, 2, 4], [-3, 2, 1, 2, 3 + n]], a, b);
    return m;
  }, 0, au ? 1.8 : 1.6, true);
}
function spriteEnfeite(e, cores, abismo) {
  const n = (e.v * 4) | 0, k = `E${e.tipo}${n}${cores.grama[0]}${abismo ? 1 : 0}`;
  return spriteVox(k, () => {
    const m = new Vox(18, 14), g = cores.grama[0];
    if (e.tipo === 'arbusto') {
      m.massa(-5, -4, 0, 9, 8, 4, corEsc(g, 0.78), 0.16, 0.6, n); m.massa(-3, -3, 4, 6, 6, 2, corEsc(g, 0.98), 0.14, 0.6, n + 1);
      if (n > 1) for (const [x, y, z] of [[3, -2, 2], [3, 2, 3], [-2, 3, 2], [1, 3, 1], [0, 0, 6]]) m.b(x, y, z, 1, 1, 1, cores.flores[n % cores.flores.length], 0.02);
    } else if (e.tipo === 'capim') {
      for (let t = 0; t < 9; t++) { const x = ((hashVox(t, n, 1) * 9) | 0) - 4, y = ((hashVox(t, n, 2) * 9) | 0) - 4; m.b(x, y, 0, 1, 1, 2 + ((hashVox(t, n, 3) * 4) | 0), corEsc(g, 0.8 + hashVox(t, n, 4) * 0.45), 0.05); }
      if (n === 3) { m.b(0, 0, 0, 1, 1, 4, corEsc(g, 0.7)); m.b(-1, -1, 4, 3, 3, 1, cores.flores[0], 0.05); m.b(0, 0, 5, 1, 1, 1, '#ffd23a', 0); }
    } else if (e.tipo === 'cogumelo') {
      const c = abismo ? '#a06bff' : n > 1 ? '#e8405a' : '#e08a3a';
      for (const [x, y, s] of [[-2, -2, 1], [2, 1, 0]]) { m.b(x, y, 0, 2, 2, 2 + s * 2, '#f6ead0'); m.b(x - 1, y - 1, 2 + s * 2, 4, 4, 2, c, 0.08, abismo); m.b(x, y, 4 + s * 2, 1, 1, 1, '#ffffff'); m.b(x + 2, y, 3 + s * 2, 1, 1, 1, '#ffffff', 0); }
    } else if (e.tipo === 'pedrinha') { m.massa(-3, -3, 0, 5, 5, 3, '#8790ab', 0.12, 0.6, n); m.massa(2, 1, 0, 3, 3, 1, '#747d99', 0.12, 0.3); }
    else { m.b(-1, -2, 0, 3, 4, 1, n > 1 ? '#ffc4d0' : '#fff4e4'); m.b(-1, -1, 1, 2, 2, 1, '#ffffff'); }
    return m;
  }, 0, 1.5, false);
}

// ---------------------------------------------------------------------
//  Prédios e cenário
// ---------------------------------------------------------------------
function telhadoVox(m, x, y, z, w, d, cor) { // duas águas, cumeeira ao longo de x
  for (let k = 0; k * 2 < d; k++) { const c = corEsc(cor, 0.88 + (k % 2) * 0.14); m.b(x, y + k, z + k, w, Math.max(1, d - k * 2), 1, c, 0.1); }
}
// casas de Solara: paredes claras, telhado colorido; v muda a frente
function casaVox(cor, alt, v) {
  const m = new Vox(44, 48), par = '#f6efe0', ouro = '#e8b04a', H1 = alt + 5;
  m.b(-11, -10, 0, 21, 20, 1, '#b8b0c8', 0.1); m.b(-10, -9, 1, 19, 18, 2, '#c8c0d4', 0.12); m.b(-10, -9, 3, 19, 18, H1 - 2, par, 0.05);
  for (let k = 0; k < 9; k++) m.b(-10, -9 + k, H1 + 1 + k, 19, 18 - k * 2, 1, par, 0.05);
  for (const y of [-9, 8]) m.b(8, y, 3, 1, 1, H1 - 2, ouro, 0.05); m.b(-10, 8, 3, 1, 1, H1 - 2, ouro, 0.05); m.b(-10, -9, H1, 19, 18, 1, ouro, 0.05);
  telhadoVox(m, -12, -12, H1, 23, 24, cor);
  m.b(9, -2, 1, 1, 5, 8, '#6a4228'); m.b(9, -1, 2, 1, 3, 6, cor); for (const y of [-7, 5]) m.luz(9, y, 5, 1, 2, 3, '#ffe6a0');
  for (const x of [-7, 2]) { m.luz(x, 9, 5, 3, 1, 4, '#ffe6a0'); m.b(x - 1, 9, 4, 5, 2, 1, ouro); if (v !== 1) m.b(x, 10, 5, 3, 1, 1, v ? '#ff7a9a' : '#ffffff'); }
  if (v === 1) { m.b(-3, -3, H1 + 11, 6, 6, 7, par, 0.05); m.luz(3, -1, H1 + 13, 1, 2, 3, '#ffe6a0'); m.luz(-1, 3, H1 + 13, 2, 1, 3, '#ffe6a0'); for (let k = 0; k < 4; k++) m.b(-4 + k, -4 + k, H1 + 18 + k, 8 - k * 2, 8 - k * 2, 1, cor); m.luz(0, 0, H1 + 22, 1, 1, 3, '#ffffff'); }
  else m.b(-7, -6, H1 + 5, 4, 4, 8, '#b8b0c8', 0.12);
  return m;
}
const MODELO_PREDIO = {
  forja() {
    const m = new Vox(44, 44), p = '#7c86a6';
    m.b(-12, -11, 0, 23, 21, 1, '#5a607c', 0.12);
    const cal = '#ecd9ae', viga = '#5a3626';
    m.b(-11, -10, 1, 20, 18, 5, p, 0.16); m.b(-11, -10, 6, 20, 18, 7, cal, 0.06);
    for (let k = 0; k < 9; k++) m.b(-11, -10 + k, 13 + k, 20, 18 - k * 2, 1, cal, 0.06);
    // vigas de madeira aparentes
    m.b(-11, -10, 6, 20, 18, 1, viga); m.b(-11, -10, 12, 20, 18, 1, viga);
    for (const y of [-10, -2, 1, 7]) m.b(8, y, 6, 1, 1, 7, viga); for (const x of [-11, 3, 8]) m.b(x, 7, 6, 1, 1, 7, viga);
    m.b(8, -1, 13, 1, 1, 8, viga); for (let k = 0; k < 5; k++) { m.b(8, -7 + k, 13 + k, 1, 1, 1, viga); m.b(8, 5 - k, 13 + k, 1, 1, 1, viga); }
    telhadoVox(m, -13, -13, 12, 24, 24, '#d2512e');
    // fornalha na parede da esquerda e porta na da direita
    m.b(-7, 8, 1, 9, 1, 9, '#4a4668'); m.luz(-5, 8, 2, 5, 1, 5, '#ff8a2a'); m.luz(-4, 8, 2, 3, 1, 3, '#ffe07a');
    m.b(9, -3, 1, 1, 6, 9, '#5a3a2a'); m.b(9, -2, 2, 1, 4, 7, '#7a4e30'); m.luz(9, 4, 5, 1, 2, 3, '#ffd98a');
    // chaminé
    m.b(-8, -6, 18, 5, 5, 13, '#5a607c', 0.14); m.b(-9, -7, 30, 7, 7, 2, '#4a4e68'); m.luz(-7, -5, 32, 3, 3, 1, '#ff8a2a');
    // bigorna
    m.b(12, 10, 0, 4, 4, 3, '#5a3a2a'); m.b(11, 11, 3, 7, 3, 2, '#3a4058'); m.b(12, 10, 5, 5, 5, 1, '#6a7494');
    return m;
  },
  mercador() {
    const m = new Vox(44, 34), w = '#a06a3c';
    m.b(-12, -11, 0, 24, 22, 1, '#8a6244', 0.12);
    m.b(-11, -10, 1, 6, 20, 16, w, 0.12); m.b(-5, -10, 1, 13, 1, 16, w, 0.12);
    m.b(6, -9, 1, 3, 18, 6, '#8a5630', 0.12); m.b(5, -10, 7, 5, 20, 1, '#c98d54'); m.b(-5, 7, 1, 11, 3, 6, '#8a5630'); m.b(-5, 6, 7, 11, 5, 1, '#c98d54');
    m.b(9, 9, 1, 1, 1, 16, '#6a4228'); m.b(9, -10, 1, 1, 1, 16, '#6a4228');
    // toldo listrado
    for (let y = -13; y < 13; y++) { const c = ((y + 13) >> 2) % 2 ? '#f4f0ff' : '#7a3fe0'; for (let k = 0; k < 6; k++) m.b(-12 + k * 4, y, 22 - k, 4, 1, 1, c, 0.05); m.b(12, y, 15, 1, 1, 2, c, 0.05); }
    for (let x = -12; x < 12; x++) m.b(x, 13, 20 - ((x + 12) >> 2), 1, 1, 2, ((x + 12) >> 2) % 2 ? '#f4f0ff' : '#7a3fe0', 0.05);
    // mercadorias
    m.b(6, -7, 8, 3, 3, 3, '#ff5e6e'); m.b(6, -2, 8, 3, 2, 4, '#5ac8ff'); m.luz(7, 3, 8, 2, 2, 4, '#c79bff'); m.b(-2, 7, 8, 3, 3, 2, '#ffd23a'); m.b(2, 7, 8, 3, 2, 3, '#6ad98a');
    m.b(12, 12, 0, 6, 6, 6, '#a8743f', 0.12); m.b(12, 12, 5, 6, 6, 1, '#6a4228'); m.b(13, 13, 6, 4, 4, 1, '#ffd23a', 0.12, true);
    return m;
  },
  barco() {
    const m = new Vox(50, 48), c = '#8a5630';
    for (let k = 0; k < 5; k++) { const e = 4 - k; m.b(-13 + e, -5 + (e >> 1), k, 26 - e * 2, 10 - (e >> 1) * 2, 1, c, 0.12); }
    m.b(13, -3, 3, 3, 6, 3, c); m.b(16, -1, 5, 3, 2, 3, '#e8b04a');
    m.b(-13, -5, 5, 26, 10, 2, '#a06a3c', 0.1); m.tira(-12, -4, 5, 24, 8, 2); m.b(-12, -4, 4, 24, 8, 1, '#c98d54', 0.1);
    m.b(0, -1, 5, 2, 2, 28, '#6a4228');
    for (let k = 0; k < 18; k++) { const l = Math.round(9 - Math.abs(k - 7) * 0.3), f = Math.round(Math.sin(k / 18 * Math.PI) * 3); m.b(2 + f, -l, 12 + k, 1, l * 2, 1, k % 8 < 2 ? '#7a3fe0' : '#f4f0ff', 0.04); }
    m.luz(5, -2, 18, 1, 4, 5, '#7ee6f2'); m.b(-6, -1, 31, 6, 1, 3, '#ff4a6a');
    m.b(-9, -3, 5, 4, 4, 4, '#a8743f'); m.luz(-12, 3, 7, 1, 1, 3, '#ffd98a');
    return m;
  },
  casa1() { return casaVox('#3a7ac8', 7, 0); },
  casa2() { return casaVox('#d8a83a', 11, 1); },
  casa3() { return casaVox('#c85a7a', 8, 2); },
  fonte() {
    const m = new Vox(40, 34), p = '#dcd8ea';
    for (let z = 0; z < 5; z++) for (let y = -13; y < 13; y++) { const l = Math.floor(Math.sqrt(169 - (y + 0.5) * (y + 0.5))); if (l > 0) m.b(-l, y, z, l * 2, 1, 1, z === 4 ? corEsc(p, 1.1) : p, 0.1); }
    for (let y = -10; y < 10; y++) { const l = Math.floor(Math.sqrt(100 - (y + 0.5) * (y + 0.5))); if (l > 0) m.luz(-l, y, 4, l * 2, 1, 1, '#5ac8f0'); }
    m.b(-2, -2, 4, 4, 4, 11, p, 0.1); m.massa(-5, -5, 14, 10, 10, 2, corEsc(p, 1.05), 0.08, 0.3); m.luz(-4, -4, 15, 8, 8, 1, '#7ee6f2');
    m.b(-1, -1, 16, 2, 2, 4, '#e8b04a'); m.luz(-1, -1, 20, 3, 3, 5, '#ffe07a'); m.luz(0, 0, 25, 1, 1, 2, '#ffffff');
    return m;
  },
  bau() {
    const m = new Vox(24, 20), w = '#9a5a2c', o = '#e8b04a';
    m.b(-5, -8, 0, 10, 16, 7, w, 0.12); m.b(-5, -8, 7, 10, 16, 1, '#4a2c1c'); m.b(-5, -8, 8, 10, 16, 3, corEsc(w, 1.12), 0.12); m.b(-4, -8, 11, 8, 16, 1, corEsc(w, 1.2), 0.12);
    for (const y of [-8, 6]) { m.b(-5, y, 0, 10, 2, 11, o, 0.05); m.b(-4, y, 11, 8, 2, 1, o, 0.05); m.b(5, y, 0, 1, 2, 10, o, 0.05); }
    m.b(5, -2, 5, 1, 4, 4, o, 0.05); m.luz(6, -1, 6, 1, 2, 2, '#7ee6f2');
    return m;
  },
  fogueira() {
    const m = new Vox(34, 12);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; m.massa(Math.round(Math.cos(a) * 8) - 1, Math.round(Math.sin(a) * 8) - 1, 0, 3, 3, 2 + (k % 2), k % 2 ? '#8790ab' : '#6d7694', 0.12, 0.3, k); }
    m.b(-5, -1, 0, 10, 2, 2, '#6a4228'); m.b(-1, -5, 1, 2, 10, 2, '#7a4e30'); m.luz(-2, -2, 1, 4, 4, 1, '#ff8a2a');
    m.b(-4, 13, 0, 9, 3, 3, '#7a4e30'); m.b(-4, 13, 3, 9, 3, 1, '#a06a3c'); m.b(13, -5, 0, 3, 9, 3, '#7a4e30'); m.b(13, -5, 3, 3, 9, 1, '#a06a3c');
    return m;
  },
  lampiao() {
    const m = new Vox(18, 32);
    m.b(-2, -2, 0, 4, 4, 2, '#5a607c'); m.b(-1, -1, 2, 2, 2, 17, '#3d3a5c'); m.b(-2, -2, 19, 4, 4, 1, '#e8b04a');
    m.luz(-1, -1, 20, 2, 2, 4, '#c79bff'); m.luz(-1, -1, 24, 1, 1, 2, '#ffffff'); for (const [x, y] of [[-2, -2], [1, -2], [-2, 1], [1, 1]]) m.b(x, y, 20, 1, 1, 4, '#3d3a5c'); m.b(-2, -2, 26, 4, 4, 1, '#3d3a5c'); m.b(-1, -1, 27, 2, 2, 1, '#e8b04a');
    return m;
  },
  portal() {
    const m = new Vox(40, 42), p = '#6a6690';
    m.b(-6, -13, 0, 12, 26, 2, '#4a4668', 0.12);
    for (const y of [-12, 8]) { m.b(-3, y, 2, 6, 4, 22, p, 0.14); m.b(-4, y - 0, 22, 8, 4, 3, corEsc(p, 1.15), 0.12); m.luz(3, y + 1, 8, 1, 2, 6, '#c79bff'); m.luz(-2, y + 1, 25, 2, 2, 6, '#9a5cff'); }
    m.b(-3, -8, 25, 6, 16, 4, p, 0.14); m.b(-3, -4, 29, 6, 8, 3, corEsc(p, 1.1), 0.14); m.luz(-2, -2, 32, 4, 4, 5, '#7ee6f2');
    return m;
  },
};
const spritePredio = (tipo, q) => spriteVox('P' + tipo, MODELO_PREDIO[tipo], q || 0, { bau: 1.5, fonte: 1.7, fogueira: 1.6, lampiao: 1.6, barco: 1.9, portal: 1.6 }[tipo] || 1.8, true);
function spriteChama(k) {
  return spriteVox('F' + k, () => {
    const m = new Vox(16, 26);
    for (const [w, h, c, z] of [[7, 9, '#ff6a2a', 0], [5, 14, '#ff9a3a', 0], [3, 17, '#ffd75e', 0], [2, 8, '#fff6c8', 0]]) for (let t = z; t < h; t++) {
      const l = Math.max(1, Math.round(w * (1 - (t / h) * 0.8))), d = Math.round(Math.sin(t * 0.7 + k * 1.57) * (t / h) * 1.8);
      if (hashVox(t, k, w) > 0.12) m.luz(-(l >> 1) + d, -(l >> 1), t, l, l, 1, c);
    }
    return m;
  }, 0, 1.6, false);
}
// ilhota flutuante com ruínas e cristais, enfeite do horizonte
function spriteIlhota(n, cores, lava) {
  return spriteVox(`I${n}${cores.grama[0]}`, () => {
    const m = new Vox(48, 62), g = cores.grama[0], t = cores.borda, B = 26;
    for (let k = 0; k < 20; k++) { const w = Math.round(5 + Math.pow(k / 19, 0.7) * (22 + n * 2)); m.massa(-(w >> 1) + (k % 5 === 0 ? 1 : 0), -(w >> 1), B - 20 + k, w, w, 1, k > 15 ? t : corEsc('#5d6184', 0.72 + k * 0.018), 0.16, 0.9, k + n); }
    const L = 24 + n * 2; m.massa(-(L >> 1), -(L >> 1), B, L, L, 2, g, 0.14, 0.9, n);
    prismas(m, [[-3, 4, B - 12, 2, 6], [5, 0, B - 9, 2, 5]], '#8a4dff', '#dcb8ff');
    const p = '#8f93b8';
    if (n === 0) { // arco em ruínas
      m.b(-4, -8, B + 2, 4, 4, 16, p, 0.14); m.b(-4, 4, B + 2, 4, 4, 16, p, 0.14); m.b(-5, -9, B + 18, 6, 18, 3, corEsc(p, 1.1), 0.14); m.tira(-5, 1, B + 19, 6, 4, 2); m.b(-3, -7, B + 21, 3, 5, 2, p);
      prismas(m, [[4, 5, B + 2, 3, 9], [7, 2, B + 2, 2, 5]], '#8a4dff', '#dcb8ff');
    } else if (n === 1) { // colunas quebradas
      for (const [x, y, h] of [[-9, -8, 14], [-9, 5, 8], [4, -9, 10], [5, 6, 4]]) { m.b(x - 1, y - 1, B + 2, 6, 6, 1, corEsc(p, 0.9)); m.b(x, y, B + 3, 4, 4, h, p, 0.14); if (h > 9) m.b(x - 1, y - 1, B + 3 + h, 6, 6, 2, corEsc(p, 1.12)); }
      prismas(m, [[-2, -2, B + 2, 4, 14], [2, 1, B + 2, 3, 8], [-5, 1, B + 2, 2, 6]], '#5a6bff', '#bfe6ff');
    } else { // bosque
      for (const [x, y, h] of [[-7, -6, 6], [4, 3, 8]]) { m.b(x, y, B + 2, 2, 2, h, '#7a4e30'); const c = lava ? '#c2461f' : '#7a4fd0'; m.massa(x - 4, y - 4, B + 2 + h, 10, 10, 5, c, 0.16, 0.6, h); m.massa(x - 2, y - 2, B + 7 + h, 6, 6, 3, corEsc(c, 1.2), 0.14, 0.6, h); }
      prismas(m, [[5, -8, B + 2, 3, 6]], '#8a4dff', '#dcb8ff');
    }
    return m;
  }, 0, 2, true);
}
