'use strict';
// =====================================================================
//  Mundo: geração das ilhas, coordenadas isométricas, caminhos e desenho
// =====================================================================

const TW = 64, TH = 32;           // tamanho do losango (tile) isométrico
const iso = (x, y) => ({ x: (x - y) * TW / 2, y: (x + y) * TH / 2 });
const deIso = (sx, sy) => ({ x: (sx / (TW / 2) + sy / (TH / 2)) / 2, y: (sy / (TH / 2) - sx / (TW / 2)) / 2 });

function rngSemente(s) { // mulberry32
  return function () {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function ruido(N, passo, r) { // ruído suave (value noise)
  const g = Math.ceil(N / passo) + 2, v = [];
  for (let i = 0; i < g * g; i++) v.push(r());
  const sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const gx = x / passo, gy = y / passo, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = sm(gx - x0), fy = sm(gy - y0);
    const a = v[y0 * g + x0], b = v[y0 * g + x0 + 1], c = v[(y0 + 1) * g + x0], d = v[(y0 + 1) * g + x0 + 1];
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
  };
}

// ---------------------------------------------------------------------
//  Geração da ilha
// ---------------------------------------------------------------------
const AGUA = 0, AREIA = 1, GRAMA = 2;

function gerarIlha(idx) {
  const def = ILHAS[idx];
  const N = 44, r = rngSemente(def.semente);
  const n1 = ruido(N, 7, r), n2 = ruido(N, 5, r);
  const terreno = new Uint8Array(N * N), bloqueio = new Uint8Array(N * N);
  const c = N / 2;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const d = Math.hypot(i + 0.5 - c, j + 0.5 - c) / (N / 2);
    const v = d + (n1(i, j) - 0.5) * 0.5;
    terreno[j * N + i] = v < 0.70 ? GRAMA : v < 0.80 ? AREIA : AGUA;
    if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) terreno[j * N + i] = AGUA;
  }
  // mantém só a parte de terra ligada ao centro
  const ligado = inundar(N, (i, j) => terreno[j * N + i] !== AGUA, Math.floor(c), Math.floor(c));
  for (let k = 0; k < N * N; k++) if (!ligado[k]) terreno[k] = AGUA;

  const ilha = { idx, def, N, terreno, bloqueio, recursos: [], predios: [], spawns: [], mobs: [], efeitos: [] };
  const terra = (i, j) => i >= 0 && j >= 0 && i < N && j < N && terreno[j * N + i] !== AGUA;
  ilha.terra = terra;

  // doca: ponto de terra mais "para baixo" na tela, perto da diagonal
  let doca = null;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (terra(i, j) && Math.abs(i - j) <= 2 && (!doca || i + j > doca.x + doca.y)) doca = { x: i, y: j };
  }
  ilha.doca = doca;
  const livreProximo = (x, y) => { // procura o tile de terra livre mais próximo
    for (let rr = 0; rr < 6; rr++) for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) {
      const i = x + dx, j = y + dy;
      if (terra(i, j) && !bloqueio[j * N + i] && !(i === doca.x && j === doca.y)) return { x: i, y: j };
    }
    return null;
  };
  const colocarPredio = (tipo, x, y) => { const p = livreProximo(x, y); if (p) { ilha.predios.push({ tipo, x: p.x, y: p.y }); bloqueio[p.y * N + p.x] = 1; } };
  colocarPredio('forja', doca.x - 3, doca.y - 1);
  colocarPredio('mercador', doca.x - 1, doca.y - 3);
  // barco na água ao lado da doca
  for (const [dx, dy] of [[1, 1], [1, 0], [0, 1], [2, 1], [1, 2]]) {
    if (!terra(doca.x + dx, doca.y + dy)) { ilha.predios.push({ tipo: 'barco', x: doca.x + dx, y: doca.y + dy }); break; }
  }

  const distDoca = (i, j) => Math.hypot(i - doca.x, j - doca.y);
  let maxD = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (terra(i, j)) maxD = Math.max(maxD, distDoca(i, j));
  ilha.maxD = maxD;

  // chefe: no ponto de terra mais distante da doca
  let chefe = null;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (terra(i, j) && (!chefe || distDoca(i, j) > distDoca(chefe.x, chefe.y))) chefe = { x: i, y: j };
  // puxa um pouco para dentro da ilha
  chefe.x = Math.round(chefe.x + (c - chefe.x) * 0.15); chefe.y = Math.round(chefe.y + (c - chefe.y) * 0.15);
  ilha.chefe = chefe;

  // recursos
  const R = def.recursos;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (!terra(i, j) || bloqueio[j * N + i] || distDoca(i, j) < 5 || Math.hypot(i - chefe.x, j - chefe.y) < 3) continue;
    const t = terreno[j * N + i];
    let rid = null;
    if (t === GRAMA && n2(i, j) > 0.6 && r() < 0.42) rid = R.arvore;
    else if (r() < (t === AREIA ? 0.012 : 0.022)) rid = R.rocha;
    if (rid) addRecurso(ilha, rid, i, j);
  }
  // pontos de pesca na água junto à costa
  let pescas = 0;
  for (let k = 0; k < 4000 && pescas < 8; k++) {
    const i = (r() * N) | 0, j = (r() * N) | 0;
    if (terra(i, j)) continue;
    if (!(terra(i + 1, j) || terra(i - 1, j) || terra(i, j + 1) || terra(i, j - 1))) continue;
    if (ilha.recursos.some((o) => o.forma === 'pesca' && Math.hypot(o.x - i, o.y - j) < 5)) continue;
    if (ilha.predios.some((p) => Math.hypot(p.x - i, p.y - j) < 3)) continue;
    addRecurso(ilha, R.pesca, i, j); pescas++;
  }

  garantirAcesso(ilha);

  // pontos de surgimento de monstros por zona (mais longe da doca = mais forte)
  const zonas = [[0.18, 0.5], [0.4, 0.78], [0.62, 0.97]];
  def.monstros.forEach(([mid, qtd], zi) => {
    let feitos = 0;
    for (let k = 0; k < 5000 && feitos < qtd; k++) {
      const i = (r() * N) | 0, j = (r() * N) | 0, q = distDoca(i, j) / maxD;
      if (!andavel(ilha, i, j) || q < zonas[zi][0] || q > zonas[zi][1]) continue;
      ilha.spawns.push({ mid, x: i + 0.5, y: j + 0.5 }); feitos++;
    }
  });
  ilha.spawns.push({ mid: def.chefe, x: chefe.x + 0.5, y: chefe.y + 0.5, chefe: true });
  return ilha;
}

function addRecurso(ilha, rid, i, j) {
  const d = RECURSOS[rid];
  const o = { rid, forma: d.forma, x: i, y: j, cargas: rndInt(d.cargas[0], d.cargas[1]), volta: 0, var: Math.random() };
  ilha.recursos.push(o);
  if (d.forma !== 'pesca') ilha.bloqueio[j * ilha.N + i] = 1;
  return o;
}

function andavel(ilha, i, j) {
  const N = ilha.N;
  return i >= 0 && j >= 0 && i < N && j < N && ilha.terreno[j * N + i] !== AGUA && !ilha.bloqueio[j * N + i];
}

function inundar(N, pode, sx, sy) {
  const vis = new Uint8Array(N * N), fila = [[sx, sy]];
  if (!pode(sx, sy)) return vis;
  vis[sy * N + sx] = 1;
  while (fila.length) {
    const [x, y] = fila.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = x + dx, j = y + dy;
      if (i < 0 || j < 0 || i >= N || j >= N || vis[j * N + i] || !pode(i, j)) continue;
      vis[j * N + i] = 1; fila.push([i, j]);
    }
  }
  return vis;
}

// Remove árvores/rochas que isolam pedaços da ilha
function garantirAcesso(ilha) {
  const N = ilha.N;
  for (let volta = 0; volta < 40; volta++) {
    const alc = inundar(N, (i, j) => andavel(ilha, i, j), ilha.doca.x, ilha.doca.y);
    let faltando = false;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (andavel(ilha, i, j) && !alc[j * N + i]) faltando = true;
    // o chefe também precisa ser alcançável
    if (!faltando) return;
    const remover = ilha.recursos.filter((o) => {
      if (o.forma === 'pesca') return false;
      const viz = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [o.x + dx, o.y + dy]);
      return viz.some(([i, j]) => alc[j * N + i]) && viz.some(([i, j]) => andavel(ilha, i, j) && !alc[j * N + i]);
    });
    if (!remover.length) return;
    for (const o of remover) { ilha.bloqueio[o.y * N + o.x] = 0; ilha.recursos.splice(ilha.recursos.indexOf(o), 1); }
  }
}

// ---------------------------------------------------------------------
//  Caminho (A*) em 8 direções, sem cortar quinas
// ---------------------------------------------------------------------
function acharCaminho(ilha, sx, sy, tx, ty) {
  const N = ilha.N;
  if (!andavel(ilha, tx, ty)) return null;
  const k = (i, j) => j * N + i;
  const g = new Float32Array(N * N).fill(1e9), veio = new Int32Array(N * N).fill(-1), fechado = new Uint8Array(N * N);
  const aberto = [k(sx, sy)];
  g[k(sx, sy)] = 0;
  const h = (i, j) => Math.hypot(i - tx, j - ty);
  let passos = 0;
  while (aberto.length && passos++ < 4000) {
    let bi = 0, bf = 1e9;
    for (let a = 0; a < aberto.length; a++) {
      const n = aberto[a], f = g[n] + h(n % N, (n / N) | 0);
      if (f < bf) { bf = f; bi = a; }
    }
    const cur = aberto.splice(bi, 1)[0];
    const ci = cur % N, cj = (cur / N) | 0;
    if (ci === tx && cj === ty) {
      const cam = [];
      let n = cur;
      while (n !== k(sx, sy) && n >= 0) { cam.push({ x: (n % N) + 0.5, y: ((n / N) | 0) + 0.5 }); n = veio[n]; }
      return cam.reverse();
    }
    fechado[cur] = 1;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const i = ci + dx, j = cj + dy;
      if (!andavel(ilha, i, j) || fechado[k(i, j)]) continue;
      if (dx && dy && (!andavel(ilha, ci + dx, cj) || !andavel(ilha, ci, cj + dy))) continue;
      const ng = g[cur] + (dx && dy ? 1.414 : 1);
      if (ng < g[k(i, j)]) {
        if (g[k(i, j)] === 1e9) aberto.push(k(i, j));
        g[k(i, j)] = ng; veio[k(i, j)] = cur;
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------------
//  Desenho do chão (pré-renderizado uma vez por ilha)
// ---------------------------------------------------------------------
function rgb(a) { return `rgb(${a[0]},${a[1]},${a[2]})`; }
function prerenderChao(ilha) {
  const N = ilha.N, cor = ilha.def.cores;
  const cv = document.createElement('canvas');
  const larg = N * TW, alt = N * TH + 40;
  cv.width = larg; cv.height = alt;
  const g = cv.getContext('2d');
  const ox = larg / 2; // deslocamento para caber o x negativo
  const r = rngSemente(ilha.def.semente + 7);
  const losango = (sx, sy, cor) => {
    g.fillStyle = cor;
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + TW / 2, sy + TH / 2); g.lineTo(sx, sy + TH); g.lineTo(sx - TW / 2, sy + TH / 2); g.closePath(); g.fill();
  };
  // água: mais escura longe da costa
  const distTerra = new Float32Array(N * N).fill(99);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (ilha.terra(i, j)) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const a = i + dx, b = j + dy;
      if (a >= 0 && b >= 0 && a < N && b < N) distTerra[b * N + a] = Math.min(distTerra[b * N + a], Math.hypot(dx, dy));
    }
  }
  g.fillStyle = rgb(cor.agua.map((v) => v * 0.6)); g.fillRect(0, 0, larg, alt);
  for (let s = 0; s < 2 * N; s++) for (let i = 0; i <= s; i++) {
    const j = s - i;
    if (i >= N || j >= N) continue;
    const p = iso(i, j), sx = p.x + ox, sy = p.y;
    const t = ilha.terreno[j * N + i];
    if (t === AGUA) {
      const f = Math.max(0.6, 1.15 - distTerra[j * N + i] * 0.12);
      losango(sx, sy, rgb(cor.agua.map((v) => Math.min(255, v * f))));
    }
  }
  for (let s = 0; s < 2 * N; s++) for (let i = 0; i <= s; i++) {
    const j = s - i;
    if (i >= N || j >= N) continue;
    const t = ilha.terreno[j * N + i];
    if (t === AGUA) continue;
    const p = iso(i, j), sx = p.x + ox, sy = p.y;
    losango(sx, sy + 10, cor.borda); // lateral (dá volume à ilha)
    const base = t === AREIA ? cor.areia : cor.grama[(i + j) & 1];
    losango(sx, sy, base);
    if (t === GRAMA && r() < 0.35) { // tufos
      g.fillStyle = 'rgba(255,255,255,0.08)';
      const gx = sx + (r() - 0.5) * 30, gy = sy + TH / 2 + (r() - 0.5) * 10;
      g.fillRect(gx, gy, 2, 5); g.fillRect(gx + 4, gy + 1, 2, 4);
    }
  }
  // tábuas da doca
  const d = iso(ilha.doca.x, ilha.doca.y);
  losango(d.x + ox, d.y, '#8b5a2b');
  g.strokeStyle = '#5c3a1a'; g.lineWidth = 2;
  for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(d.x + ox - 20 + k * 6, d.y + 8 + k * 3 + 6); g.lineTo(d.x + ox + 4 + k * 6, d.y + 20 + k * 3 + 6 - 12); g.stroke(); }
  ilha.chao = { cv, ox };
}
