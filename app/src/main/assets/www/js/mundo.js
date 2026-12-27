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
  const def = defIlha(idx), ermo = !!(def.abismo || def.atlas); // ilhas sem vila
  const N = 44, r = rngSemente(def.semente);
  const n1 = ruido(N, 7, r), n2 = ruido(N, 5, r);
  const terreno = new Uint8Array(N * N), bloqueio = new Uint8Array(N * N);
  const c = N / 2;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const d = Math.hypot(i + 0.5 - c, j + 0.5 - c) / (N / 2);
    const v = d + (n1(i, j) - 0.5) * (def.recorte || 0.5);
    terreno[j * N + i] = v < 0.70 ? GRAMA : v < 0.80 ? AREIA : AGUA;
    if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) terreno[j * N + i] = AGUA;
  }
  // lagos no meio da ilha
  if (def.lagos) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = Math.hypot(i + 0.5 - c, j + 0.5 - c) / (N / 2); if (d > 0.14 && d < 0.62 && n2(i, j) < def.lagos) terreno[j * N + i] = AGUA; }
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
  if (!ermo) {
    colocarPredio('forja', doca.x - 3, doca.y - 1);
    colocarPredio('mercador', doca.x - 1, doca.y - 3);
  }
  colocarPredio('fogueira', doca.x - 3, doca.y - 4);
  if (!ermo) colocarPredio('npc', doca.x + 1, doca.y - 3);
  // baú do jogador e, na Ilha Áurea, a cidade em volta de uma praça
  if (!ermo) colocarPredio('bau', doca.x - 5, doca.y);
  const praca = def.cidade ? { x: doca.x - 8, y: doca.y - 8 } : null;
  const naCidade = (i, j) => praca && Math.hypot(i - praca.x, j - praca.y) < 7.5;
  if (praca) {
    const por = (tipo, x, y, v) => { const n = ilha.predios.length; colocarPredio(tipo, praca.x + x, praca.y + y); if (ilha.predios.length > n) Object.assign(ilha.predios[n], { enfeite: true, v }); };
    por('fonte', 0, 0);
    [[-5, -1], [-1, -5], [-5, -5], [4, -5], [-5, 4]].forEach(([x, y], k) => por('casa', x, y, k % 3 + 1));
  }
  // lampiões (decoração, não bloqueiam)
  ilha.decor = [];
  for (const [dx, dy] of [[-1, 0], [0, -1], [-2, -2], [-4, -2], [-2, -5]]) {
    const i = doca.x + dx, j = doca.y + dy;
    if (terra(i, j) && !bloqueio[j * N + i]) ilha.decor.push({ tipo: 'lampiao', x: i, y: j });
  }
  if (praca) for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) if (terra(praca.x + dx, praca.y + dy) && !bloqueio[(praca.y + dy) * N + praca.x + dx]) ilha.decor.push({ tipo: 'lampiao', x: praca.x + dx, y: praca.y + dy });
  ilha.moradores = praca ? [[1.6, -0.6], [-1.4, 1.8], [-3, -2.6], [3.2, 1.2]].map(([x, y], n) => ({ x: praca.x + x + 0.5, y: praca.y + y + 0.5, n })).filter((m) => terra(Math.floor(m.x), Math.floor(m.y)) && !bloqueio[Math.floor(m.y) * N + Math.floor(m.x)]) : [];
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
  if (praca) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (terra(i, j) && Math.hypot(i - praca.x, j - praca.y) < 3.6) ilha.trilha[j * N + i] = 1;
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
    if (!terra(i, j) || bloqueio[j * N + i] || ilha.trilha[j * N + i] || distDoca(i, j) < 6 || naCidade(i, j) || Math.hypot(i - chefe.x, j - chefe.y) < 3) continue;
    const t = terreno[j * N + i];
    let rid = null;
    if (t === GRAMA && n2(i, j) > (def.mata || 0.6) && r() < 0.42) rid = R.arvore;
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
  // o chefe precisa estar onde dá para chegar a pé: se caiu num lago ou canto fechado, vai para o tile livre mais perto
  const alcance = inundar(N, (i, j) => andavel(ilha, i, j), doca.x, doca.y);
  if (!alcance[chefe.y * N + chefe.x]) {
    let perto = null, md = 1e9;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = Math.hypot(i - chefe.x, j - chefe.y); if (alcance[j * N + i] && d < md) { md = d; perto = { x: i, y: j }; } }
    if (perto) { chefe.x = perto.x; chefe.y = perto.y; }
  }

  // pontos de surgimento de monstros por zona (mais longe da doca = mais forte)
  const zonas = [[0.18, 0.5], [0.4, 0.78], [0.62, 0.97]];
  def.monstros.forEach(([mid, qtd], zi) => {
    let feitos = 0;
    for (let k = 0; k < 5000 && feitos < qtd; k++) {
      const i = (r() * N) | 0, j = (r() * N) | 0, q = distDoca(i, j) / maxD;
      if (!andavel(ilha, i, j) || (praca && Math.hypot(i - praca.x, j - praca.y) < 10) || q < zonas[zi][0] || q > zonas[zi][1]) continue;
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
  // estrada de terra da doca até perto do chefe (só visual)
  ilha.estrada = new Uint8Array(N * N);
  for (const p of acharCaminho(ilha, ilha.doca.x, ilha.doca.y, ilha.chefe.x, ilha.chefe.y) || []) ilha.estrada[Math.floor(p.y) * N + Math.floor(p.x)] = 1;
  ilha.enfeites = ilha.enfeites.filter((e) => !ilha.estrada[Math.floor(e.y) * N + Math.floor(e.x)]);
  // cristais violeta espalhados e ilhotas flutuantes em volta (sorteio próprio, não muda o resto)
  const r2 = rngSemente(ilha.def.semente + 555);
  for (let k = 0, feitos = 0; k < 900 && feitos < 15; k++) {
    const i = (r2() * N) | 0, j = (r2() * N) | 0;
    if (!andavel(ilha, i, j) || ilha.estrada[j * N + i] || (ilha.trilha && ilha.trilha[j * N + i]) || Math.hypot(i - ilha.doca.x, j - ilha.doca.y) < 5) continue;
    if (ilha.enfeites.some((e) => e.tipo === 'cristal' && Math.hypot(e.x - i, e.y - j) < 4)) continue;
    ilha.enfeites.push({ tipo: 'cristal', x: i + 0.5, y: j + 0.5, v: r2() }); feitos++;
  }
  ilha.ilhotas = [];
  const longe = (x, y) => { // nada de terra perto nem logo atrás (o topo da ilhota cobriria a ilha)
    for (let k = -3; k <= 9; k++) for (let l = -4; l <= 4; l++) if (ilha.terra(Math.round(x - k + l), Math.round(y - k - l))) return false;
    return true;
  };
  for (let k = 0; k < 1500 && ilha.ilhotas.length < 11; k++) {
    const x = -7 + r2() * (N + 14), y = -7 + r2() * (N + 14);
    if (!longe(x, y) || ilha.ilhotas.some((e) => Math.hypot(e.x - x, e.y - y) < 8)) continue;
    ilha.ilhotas.push({ x, y, n: ilha.ilhotas.length % 3, f: r2() * 6 });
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
const SUB = 12;                       // cada tile tem SUB × SUB "pixels" de textura
const ALT_PENHASCO = 23;              // altura da borda da ilha, em pixels do mundo
function prerenderChao(ilha) {
  const N = ilha.N, cor = ilha.def.cores, ab = !!ilha.def.abismo, S = SUB, T = N * S;
  const lava = cor.agua[0] > 150;
  const hex = (h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const esc = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
  const u32 = (c, alfa) => { const l = (v) => Math.max(0, Math.min(255, v | 0)); return ((alfa << 24) | (l(c[2]) << 16) | (l(c[1]) << 8) | l(c[0])) >>> 0; };
  const gA = hex(cor.grama[0]), gB = hex(cor.grama[1]), areia = hex(cor.areia), borda = hex(cor.borda), flores = cor.flores.map(hex);
  const nCor = ruido(N, 5, rngSemente(ilha.def.semente + 11)), nFino = ruido(N, 1.6, rngSemente(ilha.def.semente + 12));

  // distância até a terra (água mais clara perto da praia) e limites da ilha na tela
  const dist = new Float32Array(N * N).fill(6);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (ilha.terra(i, j)) {
    const p = iso(i, j); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
      const a = i + dx, b = j + dy;
      if (a >= 0 && b >= 0 && a < N && b < N) dist[b * N + a] = Math.min(dist[b * N + a], Math.hypot(dx, dy));
    }
  }
  x0 -= 180; x1 += 180; y0 -= 90; y1 += 130;
  // sombra no chão embaixo de árvores, rochas e prédios
  const sombraT = new Float32Array(T * T).fill(1);
  const escurece = (x, y, raio, f) => {
    const cx = (x + 0.5) * S, cy = (y + 0.5) * S, R = raio * S;
    for (let v = Math.max(0, cy - R | 0); v < Math.min(T, cy + R); v++) for (let u = Math.max(0, cx - R | 0); u < Math.min(T, cx + R); u++) {
      const d = Math.hypot(u + 0.5 - cx, v + 0.5 - cy) / R; if (d < 1) sombraT[v * T + u] *= 1 - f * (1 - d * d);
    }
  };
  for (const o of ilha.recursos) if (o.forma === 'arvore') escurece(o.x, o.y, 0.95, 0.4); else if (o.forma === 'rocha') escurece(o.x, o.y, 0.7, 0.35);
  for (const pr of ilha.predios) if (pr.tipo !== 'barco') escurece(pr.x, pr.y, 1.2, 0.4);

  // cor de cada pixel de textura: terra e água rasa em tabelas separadas
  const terra = new Uint32Array(T * T), agua = new Uint32Array(T * T);
  const tipo = (i, j) => (i < 0 || j < 0 || i >= N || j >= N ? AGUA : ilha.trilha && ilha.trilha[j * N + i] ? 9 : ilha.estrada[j * N + i] ? 7 : ilha.terreno[j * N + i]);
  const terraBatida = cor.terra ? cor.terra : lava ? [70, 50, 62] : ab ? [58, 46, 96] : ilha.idx === 1 ? [112, 100, 112] : [158, 98, 58];
  const relva = new Uint8Array(T * T); // onde nascem as folhas de grama
  const rasa = lava ? [255, 176, 60] : ab ? [150, 100, 255] : mix(cor.agua, [120, 245, 235], 0.62);
  for (let v = 0; v < T; v++) for (let u = 0; u < T; u++) {
    const i = (u / S) | 0, j = (v / S) | 0, k = v * T + u, h = hashVox(u, v, 1), h2 = hashVox(u, v, 2);
    if (ilha.terreno[j * N + i] === AGUA) {
      const fx = Math.max(0, Math.min(N - 1.001, u / S - 0.5)), fy = Math.max(0, Math.min(N - 1.001, v / S - 0.5)), a = fx | 0, b = fy | 0, p = fx - a, q = fy - b;
      const d = (dist[b * N + a] * (1 - p) + dist[b * N + a + 1] * p) * (1 - q) + (dist[(b + 1) * N + a] * (1 - p) + dist[(b + 1) * N + a + 1] * p) * q;
      const faixa = Math.floor((4.2 - d + (h - 0.5) * 0.5) * 1.6) / 1.6;
      if (faixa > 0) agua[k] = u32(esc(rasa, 0.94 + h2 * 0.12), Math.min(200, faixa * 52));
      continue;
    }
    // bordas irregulares entre grama, areia e trilha
    const vi = Math.floor(u / S + (h - 0.5) * 0.55), vj = Math.floor(v / S + (h2 - 0.5) * 0.55);
    let t = tipo(vi, vj); if (t === AGUA) t = tipo(i, j);
    if (i === ilha.doca.x && j === ilha.doca.y) t = 8;
    let c;
    if (t === 8) { c = esc([176, 122, 74], (v % 3 === 0 ? 0.62 : 0.95) + h * 0.12); if ((u === i * S + 1 || u === i * S + S - 2) && v % 3 === 1) c = [90, 80, 100]; }
    else if (t === 9) { // calçada de pedra
      const lin = (v / 4) | 0, uu = u + (lin % 2) * 2, junta = v % 4 === 0 || uu % 5 === 0;
      const tom = 0.86 + hashVox((uu / 5) | 0, lin, 5) * 0.26;
      c = junta ? esc(mix(gA, [60, 56, 84], 0.6), 0.8) : esc(lava ? [112, 92, 108] : ab ? [104, 92, 150] : [158, 156, 178], tom + h * 0.06);
    } else if (t === 7) { // estrada de terra com pedrinhas
      c = esc(terraBatida, 0.9 + Math.round(nFino(u / S, v / S) * 3) / 3 * 0.18 + (h - 0.5) * 0.14);
      if (hashVox(u >> 1, v >> 1, 8) > 0.972) c = esc([112, 106, 122], 0.8 + h * 0.3);
    } else if (t === AREIA) {
      c = esc(areia, 0.93 + Math.round(nFino(u / S, v / S) * 3) / 3 * 0.1 + (h - 0.5) * 0.07);
      if (h2 < 0.012) c = esc(areia, 0.72); else if (h2 > 0.994) c = [255, 250, 240];
    } else {
      relva[k] = 1;
      const n = Math.max(0, Math.min(1, nCor(u / S, v / S) * 1.7 - 0.35 + (h - 0.5) * 0.22));
      c = esc(mix(gA, gB, Math.round(n * 4) / 4), 0.95 + (h2 - 0.5) * 0.12 + ((i + j) % 2 ? 0.015 : -0.015));
      if (h < 0.035) c = esc(c, 0.8); else if (h > 0.965) c = esc(c, 1.16);
      const tufo = nFino(u / S + 3, v / S); // flores aparecem em grupinhos
      if (tufo > 0.68 && h2 > 0.972) c = flores[(h * 97 | 0) % flores.length];
      else if (ab && h2 > 0.995) c = [126, 230, 242];
    }
    c = esc(c, sombraT[k]);
    terra[k] = u32(c, 255);
  }

  // passa as tabelas para a tela isométrica
  const R = Math.max(1, Math.min(2, DPR * Z)), larg = Math.ceil((x1 - x0) * R), alt = Math.ceil((y1 - y0) * R);
  const novo = () => { const c = document.createElement('canvas'); c.width = larg; c.height = alt; return c; };
  const pinta = (tab) => {
    const c = novo(), g = c.getContext('2d'), im = g.createImageData(larg, alt), px = new Uint32Array(im.data.buffer);
    const du = S / TW / R, dv = -S / TW / R;
    for (let y = 0; y < alt; y++) {
      const p = deIso(x0 + 0.5 / R, y0 + (y + 0.5) / R); let u = p.x * S, v = p.y * S;
      for (let x = 0, o = y * larg; x < larg; x++, o++, u += du, v += dv) if (u >= 0 && v >= 0 && u < T && v < T) px[o] = tab[(v | 0) * T + (u | 0)];
    }
    g.putImageData(im, 0, 0); return c;
  };
  const cv = pinta(agua), g = cv.getContext('2d');
  g.setTransform(R, 0, 0, R, -x0 * R, -y0 * R);
  // penhascos em blocos nas bordas viradas para a câmera
  ilha.costa = [];
  const LIN = 7, hb = ALT_PENHASCO / LIN, cw = TW / 2 / S, ch = TH / 2 / S;
  for (let s = 0; s < 2 * N; s++) for (let i = Math.max(0, s - N + 1); i <= Math.min(s, N - 1); i++) {
    const j = s - i;
    if (!ilha.terra(i, j)) continue;
    const p = iso(i, j), madeira = i === ilha.doca.x && j === ilha.doca.y;
    for (const lado of [0, 1]) { // 0: face esquerda (j + 1), 1: face direita (i + 1)
      if (lado ? ilha.terra(i + 1, j) : ilha.terra(i, j + 1)) continue;
      const ax = lado ? p.x : p.x - TW / 2, ay = lado ? p.y + TH : p.y + TH / 2, sy = lado ? -ch : ch;
      for (let k = 0; k < S; k++) for (let l = 0; l < LIN; l++) {
        const h = hashVox(i * S + k, j * S + lado * 7, l), relva = ilha.terreno[j * N + i] === GRAMA;
        let c, br = false;
        if (madeira) c = k % 4 === 0 ? [96, 62, 44] : l < 2 ? [150, 102, 62] : [58, 40, 48];
        else if (l < 1 || (l < 3 && h < 0.62 - l * 0.22)) c = esc(relva ? gA : areia, 0.95);
        else if (l < 4) c = borda; else c = mix(borda, [70, 74, 112], 0.6);
        if (!madeira && l > 1 && l < 6 && hashVox(i * 3 + (k >> 1), j * 5, (l >> 1) + lado * 9) > 0.972) { c = [178, 110, 255]; br = true; }
        const f = br ? 1.1 - lado * 0.2 : (lado ? 0.62 : 0.86) * (0.9 + h * 0.2) * (l === LIN - 1 ? 0.72 : 1), azul = br || !lado ? 0 : 10;
        g.fillStyle = `rgb(${c[0] * f | 0},${c[1] * f | 0},${c[2] * f + azul | 0})`;
        const X = ax + k * cw, Y = ay + k * sy + l * hb;
        g.beginPath(); g.moveTo(X - 0.2, Y - 0.2); g.lineTo(X + cw + 0.2, Y + sy - 0.2); g.lineTo(X + cw + 0.2, Y + sy + hb + 0.3); g.lineTo(X - 0.2, Y + hb + 0.3); g.fill();
      }
      ilha.costa.push({ x: ax, y: ay + ALT_PENHASCO, x2: ax + TW / 2, y2: ay + ALT_PENHASCO + sy * S, f: hashVox(i, j, lado) * 6 });
    }
  }
  const topo = pinta(terra);
  // folhas de grama alta, em tufos
  const gt = topo.getContext('2d'); gt.setTransform(R, 0, 0, R, -x0 * R, -y0 * R);
  const tons = [0.62, 0.78, 0.95, 1.1, 1.28].map((f) => { const c = esc(mix(gA, gB, 0.45), f); return `rgb(${Math.min(255, c[0]) | 0},${Math.min(255, c[1]) | 0},${Math.min(255, c[2]) | 0})`; });
  for (let s = 0; s < 2 * T; s += 2) for (let u = Math.max(0, s - T + 1); u <= Math.min(s, T - 1); u++) {
    const v = s - u; if (!relva[v * T + u] || sombraT[v * T + u] < 0.72) continue;
    const h = hashVox(u, v, 11), dens = nFino(v / S, u / S + 2);
    if (h > 0.05 + dens * 0.24) continue;
    const q = hashVox(u, v, 12), p = iso(u / S, v / S), a = 3 + q * 4 + dens * 4;
    gt.fillStyle = tons[(hashVox(u, v, 13) * 5) | 0]; gt.fillRect(p.x, p.y - a, 1.6, a + 1);
    if (q > 0.5) gt.fillRect(p.x + (q > 0.75 ? 1.6 : -1.6), p.y - a - 1.4, 1.6, a * 0.5);
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(topo, 0, 0);
  ilha.chao = { cv, x: x0, y: y0, w: larg / R, h: alt / R };
  ilha.mar = texturaMar(cor.agua, lava, ab, R);
}
// água em blocos: 4 quadros de um padrão que se repete a cada 256 × 128
function texturaMar(ag, lava, ab, R) {
  const quadros = [], Q = 4, P2 = 8 * Q;
  const fundo = lava ? [150, 44, 30] : ab ? ag.map((v) => v * 0.6) : [ag[0] * 0.3 + 6, ag[1] * 0.5 + 8, ag[2] * 0.62 + 22];
  for (let f = 0; f < 4; f++) {
    const cv = document.createElement('canvas'), w = Math.round(256 * R), h = Math.round(128 * R); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = deIso((x + 0.5) * 256 / w, (y + 0.5) * 128 / h), u = Math.floor(p.x * Q), v = Math.floor(p.y * Q);
      const a = (((u - v) % P2) + P2) % P2, b = (((u + v) % P2) + P2) % P2;
      const r = hashVox(a, b, 3), onda = Math.sin(a / P2 * Math.PI * 4 + b / P2 * Math.PI * 2 + f * Math.PI / 2) + Math.sin(b / P2 * Math.PI * 6 - f * Math.PI / 2);
      let k = 1 + Math.round(onda) * 0.05 + (r - 0.5) * 0.07;
      if (((r * 4) | 0) === f && hashVox(a, b, 4) > 0.955) k = ab ? 2.6 : lava ? 1.7 : 1.5; // brilhos
      const o = (y * w + x) * 4; d[o] = Math.min(255, fundo[0] * k); d[o + 1] = Math.min(255, fundo[1] * k); d[o + 2] = Math.min(255, fundo[2] * k); d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0); quadros.push(ctx.createPattern(cv, 'repeat'));
  }
  return { quadros, ex: 256 / Math.round(256 * R), ey: 128 / Math.round(128 * R) };
}
