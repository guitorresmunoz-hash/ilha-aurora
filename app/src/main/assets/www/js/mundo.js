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
  const def = defIlha(idx);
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
  if (!def.abismo) {
    colocarPredio('forja', doca.x - 3, doca.y - 1);
    colocarPredio('mercador', doca.x - 1, doca.y - 3);
  }
  colocarPredio('fogueira', doca.x - 3, doca.y - 4);
  if (!def.abismo) colocarPredio('npc', doca.x + 1, doca.y - 3);
  // lampiões (decoração, não bloqueiam)
  ilha.decor = [];
  for (const [dx, dy] of [[-1, 0], [0, -1], [-2, -2], [-4, -2], [-2, -5]]) {
    const i = doca.x + dx, j = doca.y + dy;
    if (terra(i, j) && !bloqueio[j * N + i]) ilha.decor.push({ tipo: 'lampiao', x: i, y: j });
  }
  // trilhas de terra da doca até os prédios
  ilha.trilha = new Uint8Array(N * N);
  for (const p of ilha.predios) {
    if (p.tipo === 'barco') continue;
    let x = doca.x, y = doca.y;
    while (x !== p.x || y !== p.y) {
      ilha.trilha[y * N + x] = 1;
      if (x !== p.x && (Math.abs(p.x - x) >= Math.abs(p.y - y) || y === p.y)) x += Math.sign(p.x - x); else y += Math.sign(p.y - y);
    }
  }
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
    if (!terra(i, j) || bloqueio[j * N + i] || ilha.trilha[j * N + i] || distDoca(i, j) < 6 || Math.hypot(i - chefe.x, j - chefe.y) < 3) continue;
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
      ilha.spawns.push({ mid, x: i + 0.5, y: j + 0.5, def: def.defs && def.defs[mid] }); feitos++;
    }
  });
  ilha.spawns.push({ mid: def.chefe, x: chefe.x + 0.5, y: chefe.y + 0.5, chefe: true, def: def.defs && def.defs[def.chefe] });
  gerarEnfeites(ilha);
  return ilha;
}

// arbustos, capim alto, cogumelos e pedrinhas: só enfeite, não bloqueiam
function gerarEnfeites(ilha) {
  const N = ilha.N, r = rngSemente(ilha.def.semente + 99), n = ruido(N, 6, r);
  ilha.enfeites = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (!andavel(ilha, i, j) || (ilha.trilha && ilha.trilha[j * N + i])) continue;
    if (Math.hypot(i - ilha.doca.x, j - ilha.doca.y) < 3) continue;
    const t = ilha.terreno[j * N + i], v = n(i, j), q = r();
    let tipo = null;
    if (t === GRAMA) {
      if (q < 0.05 + v * 0.06) tipo = 'arbusto';
      else if (q < 0.13 + v * 0.1) tipo = 'capim';
      else if (q < 0.16) tipo = 'cogumelo';
      else if (q < 0.18) tipo = 'pedrinha';
    } else if (q < 0.06) tipo = r() < 0.5 ? 'pedrinha' : 'concha';
    if (tipo) ilha.enfeites.push({ tipo, x: i + 0.25 + r() * 0.5, y: j + 0.25 + r() * 0.5, v: r() });
  }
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
function rgb(a) { return `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`; }
function prerenderChao(ilha) {
  const N = ilha.N, cor = ilha.def.cores;
  const cv = document.createElement('canvas');
  const larg = N * TW, alt = N * TH + 60;
  cv.width = larg; cv.height = alt;
  const g = cv.getContext('2d');
  const ox = larg / 2;
  const r = rngSemente(ilha.def.semente + 7);
  const losango = (sx, sy, c, esc) => {
    const e = esc || 1;
    g.fillStyle = c;
    g.beginPath(); g.moveTo(sx, sy + TH / 2 * (1 - e)); g.lineTo(sx + TW / 2 * e, sy + TH / 2); g.lineTo(sx, sy + TH / 2 * (1 + e)); g.lineTo(sx - TW / 2 * e, sy + TH / 2); g.closePath(); g.fill();
  };
  // distância até a terra (água mais clara perto da praia)
  const distTerra = new Float32Array(N * N).fill(99);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (ilha.terra(i, j)) {
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
      const a = i + dx, b = j + dy;
      if (a >= 0 && b >= 0 && a < N && b < N) distTerra[b * N + a] = Math.min(distTerra[b * N + a], Math.hypot(dx, dy));
    }
  }
  ilha.costa = [];
  g.fillStyle = rgb(cor.agua.map((v) => v * 0.72)); g.fillRect(0, 0, larg, alt);
  for (let s = 0; s < 2 * N; s++) for (let i = 0; i <= s; i++) {
    const j = s - i;
    if (i >= N || j >= N || ilha.terreno[j * N + i] !== AGUA) continue;
    const p = iso(i, j), d = distTerra[j * N + i];
    const f = Math.max(0.72, 1.25 - d * 0.1);
    losango(p.x + ox, p.y, rgb(cor.agua.map((v) => Math.min(255, v * f + (d < 1.6 ? 25 : 0)))));
    if (d < 1.5) ilha.costa.push({ x: i, y: j, f: r() * 6 });
  }
  // terra: penhascos nas bordas viradas para a câmera + topo com cor suave
  const nCor = ruido(N, 6, rngSemente(ilha.def.semente + 11)), nFino = ruido(N, 2.5, rngSemente(ilha.def.semente + 12));
  const hex = (h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
  const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
  const esc = (a, f) => a.map((v) => Math.min(255, v * f));
  const gA = hex(cor.grama[0]), gB = hex(cor.grama[1]), areia = hex(cor.areia), borda = hex(cor.borda);
  const ALT = 18;
  const agua = (i, j) => !ilha.terra(i, j);
  for (let s = 0; s < 2 * N; s++) for (let i = 0; i <= s; i++) {
    const j = s - i;
    if (i >= N || j >= N) continue;
    const t = ilha.terreno[j * N + i];
    if (t === AGUA) continue;
    const p = iso(i, j), sx = p.x + ox, sy = p.y;
    // penhasco: face esquerda (vizinho j+1 é água) e direita (vizinho i+1 é água)
    const faceE = agua(i, j + 1), faceD = agua(i + 1, j);
    const L = [sx - TW / 2, sy + TH / 2], B = [sx, sy + TH], R = [sx + TW / 2, sy + TH / 2];
    const face = (a2, b2, c) => {
      g.fillStyle = rgb(c);
      g.beginPath(); g.moveTo(a2[0], a2[1]); g.lineTo(b2[0], b2[1]); g.lineTo(b2[0], b2[1] + ALT); g.lineTo(a2[0], a2[1] + ALT); g.closePath(); g.fill();
      // camadas de rocha e linha d'água
      g.strokeStyle = rgb(esc(c, 0.8)); g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(a2[0], a2[1] + ALT * 0.45); g.lineTo(b2[0], b2[1] + ALT * 0.45); g.stroke();
      g.fillStyle = rgb(esc(c, 0.65)); g.beginPath(); g.moveTo(a2[0], a2[1] + ALT - 4); g.lineTo(b2[0], b2[1] + ALT - 4); g.lineTo(b2[0], b2[1] + ALT); g.lineTo(a2[0], a2[1] + ALT); g.closePath(); g.fill();
    };
    if (faceE) face(L, B, esc(borda, 0.85));
    if (faceD) face(B, R, borda);
    if (faceE || faceD) { g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2; g.beginPath(); if (faceE) { g.moveTo(L[0], L[1] + ALT); g.lineTo(B[0], B[1] + ALT); } if (faceD) { g.moveTo(B[0], B[1] + ALT); g.lineTo(R[0], R[1] + ALT); } g.stroke(); }
    // topo
    let base;
    if (ilha.trilha && ilha.trilha[j * N + i]) base = mix([201, 164, 107], [184, 146, 92], nFino(i, j));
    else if (t === AREIA) base = esc(areia, 0.96 + nFino(i, j) * 0.08);
    else {
      base = mix(gA, gB, Math.min(1, Math.max(0, nCor(i, j) * 1.6 - 0.3)));
      base = esc(base, 0.93 + nFino(i, j) * 0.12);
      // grama mais clara perto da areia
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => ilha.terreno[(j + dy) * N + i + dx] === AREIA)) base = mix(base, areia, 0.25);
    }
    losango(sx, sy, rgb(base), 1.03);
    // borda iluminada no topo dos penhascos
    if (faceE || faceD) {
      g.strokeStyle = 'rgba(255,255,230,0.25)'; g.lineWidth = 2; g.beginPath();
      if (faceE) { g.moveTo(L[0], L[1]); g.lineTo(B[0], B[1]); }
      if (faceD) { g.moveTo(B[0], B[1]); g.lineTo(R[0], R[1]); }
      g.stroke();
    }
  }
  // sombra suave (oclusão) embaixo de árvores, rochas e prédios
  const ao = (x, y, rx) => {
    const p = iso(x + 0.5, y + 0.5), gr = g.createRadialGradient(p.x + ox, p.y, 2, p.x + ox, p.y, rx);
    gr.addColorStop(0, 'rgba(20,30,10,0.28)'); gr.addColorStop(1, 'rgba(20,30,10,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(p.x + ox, p.y, rx, rx / 2, 0, 0, Math.PI * 2); g.fill();
  };
  for (const o of ilha.recursos) if (o.forma === 'arvore') ao(o.x, o.y, 34); else if (o.forma === 'rocha') ao(o.x, o.y, 24);
  for (const pr of ilha.predios) if (pr.tipo !== 'barco') ao(pr.x, pr.y, 44);
  // detalhes: flores, tufos, pedrinhas, conchas
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const t = ilha.terreno[j * N + i];
    if (t === AGUA || (ilha.trilha && ilha.trilha[j * N + i])) continue;
    const p = iso(i + 0.5, j + 0.5), cx = p.x + ox, cy = p.y;
    if (t === GRAMA) {
      for (let k = 0; k < 3; k++) {
        if (r() < 0.45) { // tufo de grama
          const gx = cx + (r() - 0.5) * 40, gy = cy + (r() - 0.5) * 18;
          g.strokeStyle = 'rgba(40,80,30,0.35)'; g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(gx - 3, gy); g.lineTo(gx - 4, gy - 5); g.moveTo(gx, gy); g.lineTo(gx, gy - 7); g.moveTo(gx + 3, gy); g.lineTo(gx + 4, gy - 5); g.stroke();
        }
      }
      if (r() < 0.22) { // florzinhas
        const n = 1 + ((r() * 3) | 0);
        for (let k = 0; k < n; k++) {
          const fx = cx + (r() - 0.5) * 36, fy = cy + (r() - 0.5) * 14;
          g.fillStyle = cor.flores[(r() * cor.flores.length) | 0];
          for (let a = 0; a < 5; a++) { g.beginPath(); g.arc(fx + Math.cos(a * 1.26) * 2.2, fy + Math.sin(a * 1.26) * 1.4, 1.6, 0, Math.PI * 2); g.fill(); }
          g.fillStyle = '#facc15'; g.beginPath(); g.arc(fx, fy, 1.1, 0, Math.PI * 2); g.fill();
        }
      }
    } else if (r() < 0.12) { // conchinhas / pedrinhas na areia
      g.fillStyle = r() < 0.5 ? '#fff7ed' : '#a8a29e';
      g.beginPath(); g.ellipse(cx + (r() - 0.5) * 30, cy + (r() - 0.5) * 12, 2.5, 1.6, 0, 0, Math.PI * 2); g.fill();
    }
  }
  // doca de madeira
  const d = iso(ilha.doca.x, ilha.doca.y), dx = d.x + ox;
  losango(dx, d.y + 4, '#6b4423');
  losango(dx, d.y, '#a0703f');
  g.strokeStyle = '#7a5230'; g.lineWidth = 1.5;
  for (let k = 1; k < 5; k++) { const t = k / 5; g.beginPath(); g.moveTo(dx - TW / 2 + t * TW / 2, d.y + TH / 2 - t * TH / 2); g.lineTo(dx + t * TW / 2, d.y + TH - t * TH / 2); g.stroke(); }
  ilha.chao = { cv, ox };
}
