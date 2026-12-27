'use strict';
// =====================================================================
//  Itens em blocos: o mesmo motor de voxel.js desenha os equipamentos,
//  os materiais e as comidas que aparecem na mochila, no baú, na forja,
//  no mercador e nos textos que sobem na tela.
//  - icItem(item), icTipo(tipo, tier) e icMat(id) devolvem o <img> pronto
//  - para um material novo, basta uma linha em MODELO_MAT
// =====================================================================

// ---------------------------------------------------------------------
//  Ferramentas de modelagem
// ---------------------------------------------------------------------
// Peça chata de frente para a câmera. fn(u, v) recebe a posição na tela
// (u para a direita, v para cima) e devolve [cor, espessura, brilha] ou nada.
function chapaVox(m, fn, y0, v0) {
  const R = m.c - 1, base = v0 == null ? 14 : v0;
  for (let z = 0; z < m.h; z++) for (let x = -R; x < R; x++) {
    const r = fn(x + 0.5, z * 1.2247 - (x + 0.5) * 0.5 - base);
    if (r) { const p = r[1] || 2; m.b(x, (y0 || 0) - (p >> 1), z, 1, p, 1, r[0], 0.07, !!r[2]); }
  }
  return m;
}
// igual à chapa, mas na diagonal: t anda do cabo (embaixo) para a ponta (em cima)
const diagonalVox = (m, fn) => chapaVox(m, (u, v) => fn((u + v) * 0.7071, (u - v) * 0.7071));
// desenho em texto: cada letra é um bloco da paleta
function arteVox(m, linhas, pal, prof, z0) {
  linhas.forEach((l, k) => { for (let i = 0; i < l.length; i++) { const c = pal[l[i]]; if (c) m.b(i - (l.length >> 1), -(prof >> 1), (z0 || 0) + linhas.length - 1 - k, 1, prof, 1, c.luz || c, 0.07, !!c.luz); } });
  return m;
}
const luzDe = (c) => ({ luz: c });
// cilindro deitado ao longo de x, com os anéis da madeira na ponta
function toraVox(m, x, y, z, comp, r, casca, miolo) {
  for (let j = -r; j < r; j++) for (let k = -r; k < r; k++) {
    const d = Math.hypot(j + 0.5, k + 0.5);
    if (d > r + 0.1) continue;
    m.b(x, y + j, z + r + k, comp, 1, 1, casca, 0.16);
    if (d < r - 0.7) m.b(x + comp - 1, y + j, z + r + k, 1, 1, 1, d < 1 || (d > 1.9 && d < 2.6) ? corEsc(miolo, 0.8) : miolo, 0.05);
  }
}
function bolaVox(m, x, y, z, r, cor, luz) { // esfera apoiada em z
  for (let k = 0; k < r * 2; k++) discoVox(m, x, y, z + k, Math.sqrt(Math.max(0.3, r * r - (k + 0.5 - r) * (k + 0.5 - r))), 1, corEsc(cor, 0.86 + k * 0.28 / (r * 2)), 0.06, luz);
}
const elipse = (u, v, a, b) => (u * u) / (a * a) + (v * v) / (b * b);

// ---------------------------------------------------------------------
//  Equipamentos: o metal vem do tier, o brilho da raridade, e a cada
//  poucos tiers a peça ganha enfeites (n vai de 0 a 3)
// ---------------------------------------------------------------------
const BRILHO_TIER = { 1: '#ffc890', 2: '#ffffff', 3: '#b48cff', 4: '#fff0a0' };
const TRONCO_TIER = { 1: '#8a5a34', 2: '#4a4670', 3: '#6a2c24', 4: '#c99a4a' };
for (const a of ILHAS_ALTAS) { BRILHO_TIER[a.tier] = a.metal.brilho; TRONCO_TIER[a.tier] = a.madeira.tronco; }
function tintasItem(tier, rar, conj) {
  const n = tier >= 12 ? 3 : tier >= 8 ? 2 : tier >= 4 ? 1 : 0;
  const c = conj ? '#35c9a6' : METAL[tier];
  return { n: conj ? Math.max(2, n) : n, c, esc: corEsc(c, 0.66), cla: corEsc(c, 1.28), pau: conj ? '#4a3a8a' : TRONCO_TIER[tier], ouro: conj ? '#e8fff8' : tier === 4 || tier === 14 ? '#c98a2e' : '#e8b04a',
    luz: conj ? '#a8fff0' : BRILHO_TIER[tier], gema: rar ? (conj ? '#c79bff' : RARIDADES[rar].cor) : BRILHO_TIER[tier], rar };
}
const MODELO_EQUIP = {
  espada(o) {
    const L = 18 + o.n, w = 1.9 + (o.n > 1 ? 0.6 : 0);
    return diagonalVox(new Vox(44, 46), (t, s) => {
      const a = Math.abs(s);
      if (t < -14 || t > L) return null;
      if (t < -11.5) return a < 1.9 ? [t < -12.4 ? o.ouro : o.gema, 3, t >= -12.4] : null;
      if (t < -6.5) return a < 1.1 ? [Math.floor(t + 20) % 2 ? '#5a3626' : '#7a4c34', 2] : null;
      const g = 4.4 + o.n * 0.9;
      if (t < -4 + (o.n && a > g - 2 ? 2.2 : 0) && a < g) return a < 1.5 ? [o.gema, 3, true] : [o.ouro, 2];
      if (t < -4) return null;
      const f = t > L - 4.5 ? w * (L - t) / 4.5 : w + (o.n > 2 && Math.floor(t) % 5 === 0 ? 1 : 0);
      if (a > f) return null;
      if (a < 0.6 && (o.rar || o.n) && t < L - 5) return [o.rar ? o.gema : o.luz, 1, true];
      return [s < 0 ? o.cla : o.c, 1];
    });
  },
  cajado(o) {
    return diagonalVox(new Vox(44, 48), (t, s) => {
      const a = Math.abs(s), h = t - 11, d = Math.hypot(h, s), r = 3 + o.n * 0.4;
      if (d < r) return [d < 1.3 ? '#ffffff' : o.gema, 5, true];
      if (o.n > 1 && d > r + 1.4 && d < r + 2.7 && h < 3.4) return [o.ouro, 3];
      if (o.n < 2 && d > r + 0.2 && d < r + 1.8 && h < 1.5 && (a > 1.6 || h < 0)) return [o.pau, 3];
      if (o.n > 2 && a < 1 && h > r && h < r + 4) return [o.luz, 2, true];
      if (t < -15 || t > 9) return null;
      if (t > 3.6 && t < 5.6) return a < 2 ? [o.ouro, 4] : null;
      if (t < -13) return a < 1.4 ? [o.ouro, 3] : null;
      return a < 1.15 ? [Math.floor(t + 30) % 6 === 0 ? o.c : o.pau, 2] : null;
    });
  },
  arco(o) {
    return diagonalVox(new Vox(48, 50), (s, t) => {
      const H = 14 + o.n * 0.6, c = 8 * (1 - (t * t) / (H * H)), a = Math.abs(t);
      if (a <= H) {
        const g = 1.1 + (1 - a / H) * 0.8, d = Math.abs(s - c);
        if (d < g) return a < 2.2 ? [o.gema, 4, !!o.rar] : a > H - 2.4 ? [o.luz, 3, true] : [Math.floor(a) % 5 === 4 ? o.ouro : o.pau, 3];
        if (o.n > 1 && a > 4 && a < 8 && s > c && s - c < 3.4 - Math.abs(a - 6) * 1.4) return [o.c, 2];
        if (Math.abs(s + 0.4) < 0.6) return ['#f5f0dc', 1];
      }
      return null;
    });
  },
  maca(o) {
    return diagonalVox(new Vox(44, 48), (t, s) => {
      const a = Math.abs(s), h = t - 9, d = Math.hypot(h, s), r = 5 + o.n * 0.35;
      if (d < 1.8) return [o.gema, 9, true];
      if (d < r) return [Math.abs(a - Math.abs(h)) < 0.9 ? o.esc : s < 0 ? o.cla : o.c, 7];
      if (d < r + 2.4 && (a < 1.1 || Math.abs(h) < 1.1)) return [o.ouro, 3];
      if (o.n > 1 && d < r + 1.8 && Math.abs(a - Math.abs(h)) < 1) return [o.luz, 3, true];
      if (t < -15 || t > 4) return null;
      if (t > 1.4) return a < 2 ? [o.ouro, 4] : null;
      if (t < -13) return a < 1.7 ? [o.ouro, 4] : null;
      return a < 1.15 ? [t < -7 && Math.floor(t + 30) % 2 ? '#5a3626' : o.pau, 2] : null;
    });
  },
  elmo(o) {
    const m = new Vox(36, 36), f = '#0c1024';
    m.b(-6, -6, 1, 12, 12, 9, o.c, 0.06); m.b(-6, -5, 10, 11, 10, 2, o.c, 0.06); m.b(-5, -4, 12, 9, 8, 1, o.cla, 0.05);
    m.b(-6, -6, 1, 12, 12, 1, o.esc); m.b(-7, -6, 0, 2, 12, 3, o.esc);
    m.b(5, -4, 5, 1, 8, 3, f, 0); m.b(5, -1, 1, 1, 2, 5, f, 0); // abertura em T
    m.b(6, -5, 8, 1, 10, 1, o.ouro); m.b(6, -1, 6, 1, 2, 3, o.ouro); m.b(5, -5, 1, 1, 1, 7, o.cla); m.b(5, 4, 1, 1, 1, 7, o.cla);
    m.b(-5, -1, 13, 10, 2, 1, o.ouro); m.luz(6, -1, 9, 1, 2, 3, o.gema);
    if (o.n === 1) { m.b(-6, -1, 14, 10, 2, 4, '#e23a4e'); m.b(-8, -1, 6, 2, 2, 11, '#c22a40'); }
    if (o.n > 1) for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const y = 6 + Math.min(k, 3); m.b(-1, s > 0 ? y : -y - 2, 6 + k * 1.4, 3, 2, 2, k > 4 ? o.luz : o.ouro, 0.05, k > 4); }
    if (o.n > 2) for (const y of [-4, -1, 2]) m.luz(3, y, 13, 2, 2, y === -1 ? 6 : 3, o.gema);
    return m.gira(1);
  },
  peito(o) {
    const pal = { c: o.c, l: o.cla, e: o.esc, o: o.ouro, g: luzDe(o.gema), b: '#5a3626', z: o.n > 1 ? luzDe(o.luz) : o.ouro, t: o.n ? o.ouro : o.c };
    const m = arteVox(new Vox(38, 38), ['...oo......oo...', '..llll....llll..', 'llllllt..tllllll', 'llllccttttccllll', 'zllzcclccccezllz', 'eeeecllccccceeee', '...tcllcggccct..', '...tclccggccet..', '...tccccccccet..', '....tcccccceet..', '....eccccccee...', '....bbbooobbb...', '....ecceeccee...', '...cccceecccce..', '...ccce..eccce..'], pal, 6);
    // peito saltado e ombreiras mais grossas
    m.b(-4, 3, 7, 4, 1, 4, o.cla, 0.05); m.b(1, 3, 9, 4, 1, 2, o.cla, 0.05); m.luz(0, 3, 7, 2, 2, 2, o.gema);
    for (const x of [-8, 4]) { m.b(x, -4, 10, 4, 8, 3, o.cla, 0.06); m.b(x, -4, 10, 4, 8, 1, o.ouro, 0.05); }
    if (o.n > 1) for (const x of [-8, 6]) { m.b(x, -2, 13, 2, 4, 1, o.ouro, 0.05); m.luz(x, -1, 14, 2, 2, 2, o.luz); }
    if (o.n > 2) for (const x of [-8, 4]) m.luz(x, 4, 11, 4, 1, 1, o.luz);
    return m;
  },
  luvas(o) {
    const pal = { c: o.c, l: o.cla, e: o.esc, o: o.ouro, g: luzDe(o.gema), z: o.n > 1 ? luzDe(o.luz) : o.cla };
    const m = arteVox(new Vox(38, 38), ['....zz.zz......', '.zz.ll.ll.zz...', '.ll.ll.ll.ll...', '.ll.ll.ll.ll...', '.cc.cc.cc.cc...', '.lllllllllll...', '.cccccccccce.zz', '.ccccggcccce.ll', '.cccggggccceccl', '.ccccggcccceccc', '.ccccccccccccc.', '..cccccccccee..', '..eeeeeeeeee...', '.oooooooooooo..', '.lccccccccccl..', 'llcccccccccccl.', 'oooooooooooooo.'], pal, 5);
    m.b(-6, -3, 3, 12, 6, 1, o.ouro); m.b(-7, -4, 0, 14, 8, 1, o.ouro); m.b(-7, -3, 1, 13, 6, 2, o.c);
    if (o.n) m.b(-6, 3, 11, 11, 1, 1, o.ouro);
    if (o.n > 1) for (const x of [-6, -3, 0, 3]) m.luz(x, 3, 11, 2, 2, 1, o.luz);
    return m;
  },
  botas(o) {
    const m = new Vox(40, 30);
    for (const [y, x] of [[-9, -6], [2, -1]]) {
      m.b(x - 4, y, 0, 14, 7, 2, '#3a2a30'); m.massa(x - 4, y, 2, 13, 7, 4, o.c, 0.07, 0.4, y + 9); m.b(x + 6, y + 1, 2, 4, 5, 2, o.cla);
      m.b(x - 4, y, 5, 7, 7, 8, o.c, 0.08); m.b(x - 5, y - 1, 12, 9, 9, 3, o.esc); m.b(x - 5, y - 1, 14, 9, 9, 1, o.ouro);
      m.b(x + 3, y + 2, 6, 1, 3, 5, o.cla); m.luz(x + 4, y + 2, 12, 1, 3, 2, o.gema);
      if (o.n) m.b(x - 4, y, 7, 8, 7, 1, o.ouro);
      if (o.n > 1) for (let k = 0; k < 4; k++) m.b(x - 6 - k, y + 7, 8 + k * 2, 4, 1, 2, k > 1 ? o.luz : '#ffffff', 0.04, k > 1); // asinhas
    }
    return m.gira(1);
  },
  anel(o) {
    return chapaVox(new Vox(36, 38), (u, v) => {
      const d = Math.hypot(u, v + 3), g = Math.abs(u) + Math.abs(v - 7) * 0.85, G = 4.2 + o.n * 0.5;
      if (g < G) return [g < 1.6 ? '#ffffff' : u + v < 6 ? corEsc(o.gema, 0.8) : o.gema, 6, true];
      if (g < G + 1.5 && v < 7) return [o.ouro, 5];
      if (d < 9 && d > 5.8) return [o.n > 1 && Math.floor(Math.atan2(v + 3, u) * 5 + 30) % 4 === 0 ? o.luz : u < -1 ? o.cla : o.c, 4, o.n > 1 && Math.floor(Math.atan2(v + 3, u) * 5 + 30) % 4 === 0];
      return null;
    }, 0, 12);
  },
  amuleto(o) {
    return chapaVox(new Vox(40, 42), (u, v) => {
      const w = v + 5, r = 4.6 + o.n * 0.5, g = Math.hypot(u, w), e = elipse(u, v - 6, 9.5, 8.5);
      if (g < r - 1.6) return [g < 1.2 ? '#ffffff' : o.gema, 5, true];
      if (g < r) return [u < 0 ? o.cla : o.c, 5];
      if (o.n && w < 0 && w > -r - 3.4 && Math.abs(u) < 1.4) return [o.luz, 3, true];
      if (o.n > 1 && Math.abs(w) < 1.2 && g < r + 2.6) return [o.ouro, 3];
      if (o.n > 2 && w > 0 && Math.abs(Math.abs(u) - w) < 1 && g < r + 2.6) return [o.luz, 3, true];
      if (e < 1.12 && e > 0.74 && v > -2) return [Math.floor(Math.atan2(v - 6, u) * 6 + 40) % 2 ? o.ouro : corEsc(o.ouro, 0.7), 2];
      return null;
    }, 0, 16);
  },
};

// ---------------------------------------------------------------------
//  Materiais: famílias de modelos
// ---------------------------------------------------------------------
const FAMILIA = {
  tora(casca, miolo, extra) {
    const m = new Vox(36, 28);
    toraVox(m, -9, -5, 0, 17, 4, casca, miolo); toraVox(m, -8, 4, 0, 17, 4, corEsc(casca, 0.92), miolo); toraVox(m, -9, 0, 7, 16, 4, corEsc(casca, 1.1), miolo);
    if (extra) extra(m);
    return m;
  },
  // pedra bruta com veios
  minerio(pedra, veio, luz) {
    const m = new Vox(30, 26);
    m.massa(-8, -7, 0, 15, 14, 7, pedra, 0.12, 0.6, 1); m.massa(-6, -6, 7, 11, 11, 4, corEsc(pedra, 1.12), 0.12, 0.6, 3); m.massa(-4, -4, 11, 6, 6, 2, corEsc(pedra, 1.2), 0.1, 0.5);
    for (const [x, y, z, w, d, h] of [[5, -5, 2, 3, 4, 4], [-5, 5, 1, 5, 3, 4], [3, 4, 2, 4, 3, 3], [1, 2, 9, 4, 4, 4], [-5, -4, 10, 3, 3, 3], [2, -5, 9, 3, 2, 3]]) {
      m.b(x, y, z, w, d, h, veio, 0.1); m.b(x, y, z + h - 1, w, d, 1, corEsc(veio, 1.2), 0.05); if (luz) m.luz(x + w - 1, y + d - 1, z + h - 1, 1, 1, 1, luz);
    }
    return m;
  },
  cristais(c1, c2, pedra) {
    const m = new Vox(30, 34);
    if (pedra) m.massa(-7, -7, 0, 14, 14, 3, pedra, 0.12, 0.6, 2);
    prismas(m, [[-3, -3, 1, 5, 15], [3, -4, 1, 4, 9], [-6, 2, 1, 4, 10], [2, 3, 1, 3, 6]], c1, c2);
    return m;
  },
  // pedra lapidada
  gema(c, luz, dentro) {
    return chapaVox(new Vox(34, 34), (u, v) => {
      const a = Math.abs(u), topo = v > 2;
      if (v > 7 || (topo ? a > 10 - (v - 2) * 0.8 : a > (v + 9) * 0.92)) return null;
      if (dentro && elipse(u + 0.5, v + 1, 1.6, 2.8) < 1) return ['#4a2410', 4];
      const f = topo ? (a < 4.5 ? 1.25 : 1.05) : u < -3 - v * 0.1 ? 1.08 : u > 3 ? 0.72 : 0.92;
      return [v > 5.4 && a < 6 ? luz : corEsc(c, f), a < 6 ? 4 : 2, v > 5.4 && a < 6];
    }, 0, 12);
  },
  lingote(c, luz) {
    const m = new Vox(32, 24), barra = (x, y, z, f) => { m.b(x, y, z, 14, 7, 4, corEsc(c, f), 0.07); m.b(x + 1, y + 1, z + 4, 12, 5, 1, corEsc(c, f * 1.2), 0.05); for (const i of [2, 11]) m.luz(x + i, y + 7 - 1, z + 1, 1, 1, 2, luz); };
    barra(-7, -8, 0, 0.92); barra(-7, 1, 0, 1); barra(-7, -4, 5, 1.12);
    return m;
  },
  // couro ou pele esticada
  pele(c, c2, marca) {
    const P2 = { a: c, b: corEsc(c, 0.8), c: c2, d: marca || c2 };
    return arteVox(new Vox(30, 24), ['.aa.......aa.', 'aaaa.aaa.aaaa', '.aaaaaaaaaaa.', '..accccccca..', '..accdccdca..', '.aaccccccca..', '..accdcccaaa.', '..acccccdca..', '..acccccca...', '.aaaccccaaaa.', 'aaab.aa..baaa', '.bb...a...bb.'], P2, 2);
  },
  concha(c, c2) { // casca ou placa em leque
    return chapaVox(new Vox(34, 34), (u, v) => {
      const d = Math.hypot(u, v + 8), t = Math.atan2(u, v + 8);
      if (v < -8) return Math.abs(u) < 3 && v > -10.5 ? [c2, 4] : null;
      if (d > 16 - Math.abs(Math.sin(t * 6)) * -1.4 || Math.abs(t) > 1.15) return null;
      return [Math.abs(Math.sin(t * 6)) < 0.3 ? c2 : corEsc(c, 0.85 + d * 0.025), d > 14 ? 2 : 5];
    }, 0, 12);
  },
  escamas(c, luz) {
    return chapaVox(new Vox(34, 34), (u, v) => {
      for (const [x, y, f] of [[-4, -5, 1.15], [4.5, -4, 1], [0, 4, 0.85]]) {
        const a = u - x, b = v - y;
        if (b < 4 && Math.abs(a) < 5.4 && Math.hypot(a, Math.min(0, b)) < 5.4 && b > -5.4) return [Math.abs(a) < 0.7 && b < 2 ? luz : corEsc(c, f - (b < -3 ? 0.18 : 0)), y > 0 ? 2 : 4, Math.abs(a) < 0.7 && b < 2];
      }
      return null;
    }, 0, 12);
  },
  presa(c, raiz, ponta) {
    return chapaVox(new Vox(34, 36), (u, v) => {
      const k = (v + 10) / 20; // 0 na raiz de baixo, 1 na ponta
      if (k < 0 || k > 1) return null;
      const cx = -4 + k * k * 9, w = 4.8 * (1 - k * 0.92);
      if (Math.abs(u - cx) > w) return null;
      return k < 0.2 ? [raiz, 6] : k > 0.72 && ponta ? [ponta, 3, true] : [u < cx - w * 0.3 ? corEsc(c, 1.08) : u > cx + w * 0.4 ? corEsc(c, 0.8) : c, k > 0.6 ? 3 : 5];
    }, 0, 13);
  },
  osso(c, luz) {
    return diagonalVox(new Vox(40, 42), (t, s) => {
      const a = Math.abs(t), p = Math.hypot(a - 10.5, Math.abs(s) - 2.6);
      if (p < 3.2) return [s < 0 ? corEsc(c, 1.05) : corEsc(c, 0.88), 4];
      if (a < 9.5 && Math.abs(s) < 1.9) return luz && a < 1.8 ? [luz, 5, true] : [s < 0 ? c : corEsc(c, 0.82), 4];
      return null;
    });
  },
  pluma(c, ponta, luz) {
    return diagonalVox(new Vox(44, 46), (t, s) => {
      if (t < -15 || t > 15) return null;
      if (Math.abs(s) < 0.75 && t < 13) return [luz || '#ffffff', 2, !!luz];
      if (t < -7) return null;
      const w = 5.4 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 2) / 13, 2)));
      if (Math.abs(s) > w || (Math.floor(t + Math.abs(s) + 40) % 6 === 0 && Math.abs(s) > w - 2.4)) return null;
      return [t + Math.abs(s) > 9 ? ponta : s < 0 ? c : corEsc(c, 0.84), 2];
    });
  },
  // cogumelo
  cogu(c, pinta, c2) {
    const m = new Vox(34, 30), um = (x, y, r, h) => {
      m.b(x - (r >> 2) - 1, y - (r >> 2) - 1, 0, (r >> 2) * 2 + 2, (r >> 2) * 2 + 2, h, '#f0e4cc', 0.06);
      for (let k = 0; k < r - 1; k++) discoVox(m, x, y, h + k, r * Math.sqrt(1 - Math.pow(k / r, 2)), 1, corEsc(c, 0.9 + k * 0.05), 0.07);
      m.luz(x + 1, y + 1, h + r - 2, 2, 2, 1, pinta); m.luz(x + r - 3, y - 2, h + 2, 2, 2, 2, pinta); m.luz(x - 2, y + r - 3, h + 2, 2, 2, 2, pinta); m.luz(x + r - 4, y + 3, h + 1, 2, 2, 2, pinta);
    };
    if (c2) m.massa(-9, -9, 0, 18, 18, 2, c2, 0.14, 0.8, 1);
    um(-3, -3, 8, 8); um(6, 5, 5, 4);
    return m;
  },
  frasco(liq, luz, rolha) {
    const m = new Vox(28, 34);
    for (let k = 0; k < 14; k++) { const r = k < 11 ? Math.sqrt(Math.max(9, 56 - Math.pow(k - 6, 2) * 1.35)) : 3; discoVox(m, 0, 0, k, r, 1, k > 9 ? '#d5e6ff' : corEsc(liq, 0.85 + k * 0.035), 0.05, k <= 9); }
    discoVox(m, 0, 0, 14, 2.6, 4, '#d5e6ff', 0.04); discoVox(m, 0, 0, 17, 3.4, 1, '#ffffff', 0.03); discoVox(m, 0, 0, 18, 2.4, 4, rolha || '#a8743e', 0.1);
    m.luz(5, -2, 6, 3, 2, 3, '#ffffff'); m.luz(-3, 6, 3, 2, 2, 2, luz); m.luz(2, 6, 6, 1, 2, 1, luz); m.luz(5, 3, 2, 2, 2, 2, luz);
    return m;
  },
  // cubo com núcleo aceso
  nucleo(c, luz) {
    const m = new Vox(30, 26);
    m.massa(-8, -8, 0, 16, 16, 16, c, 0.13, 0.5, 4); m.luz(7, -4, 4, 1, 8, 8, luz); m.luz(-4, 7, 4, 8, 1, 8, luz); m.luz(-4, -4, 15, 8, 8, 1, luz);
    for (const [x, y, z] of [[7, -1, 7], [-1, 7, 7], [-1, -1, 15]]) m.luz(x, y, z, x === 7 ? 1 : 2, y === 7 ? 1 : 2, z === 15 ? 1 : 2, '#ffffff');
    for (const [x, y, z, w, d, h] of [[7, -8, 11, 1, 4, 1], [-8, 7, 3, 4, 1, 1], [4, 7, 12, 1, 1, 3], [7, 5, 1, 1, 1, 3]]) m.b(x, y, z, w, d, h, corEsc(c, 0.5));
    return m;
  },
  medalha(c, luz, fita) {
    return chapaVox(new Vox(34, 40), (u, v) => {
      const d = Math.hypot(u, v + 4), t = Math.atan2(v + 4, u);
      if (d < 2.4) return [luz, 6, true];
      if (d < 5.6) return [u - v < 3 ? corEsc(c, 1.15) : corEsc(c, 0.88), 5];
      if (d < 8.4 + (Math.cos(t * 8) > 0 ? 1 : -1)) return [corEsc(c, 0.75), 4];
      if (v > 2 && v < 13 && Math.abs(Math.abs(u) - (v - 2) * 0.42) < 2.4) return [u < 0 ? fita : corEsc(fita, 0.75), 2];
      return null;
    }, 0, 15);
  },
  // tudo que é peixe: corpo oval, cauda e olho
  peixe(c, barriga, nad, o) {
    o = o || {};
    const L = o.longo ? 13 : 9.5, H = o.gordo ? 7 : o.longo ? 3.2 : 5.4, m = new Vox(46, 44);
    return chapaVox(m, (u0, v0) => {
      const u = u0 - 2, v = v0 - (o.longo ? Math.sin(u0 / 3.2) * 2.6 : 0), e = elipse(u, v, L, H);
      if (o.lanterna) { if (Math.hypot(u - 10, v - 8) < 1.9) return [o.lanterna, 4, true]; if (v > 4 && v < 9 && Math.abs(u - 5 - (v - 5) * 1.1) < 0.8) return [nad, 1]; }
      if (e < 1) {
        if (Math.hypot(u - L * 0.62, v - 1.2) < 1.5) return [Math.hypot(u - L * 0.62 - 0.4, v - 1.2) < 0.85 ? '#10142c' : '#ffffff', 6];
        if (o.listra && u < L * 0.35 && Math.floor(u + 40) % 4 < 1.5 && v > -H * 0.4) return [o.listra, 5, !!o.listraLuz];
        if (Math.abs(u - L * 0.3) < 0.6 && Math.abs(v) < H * 0.55) return [corEsc(c, 0.7), 5];
        return [v < -H * 0.35 ? barriga : v > H * 0.45 ? corEsc(c, 0.86) : c, e < 0.45 ? 5 : 3];
      }
      if (u < -L + 1.2 && u > -L - 5 && Math.abs(v) < 1 + (-L + 1.2 - u) * 0.95 && (u > -L - 3 || Math.abs(v) > 1.4)) return [nad, 2];
      if (o.espeto && Math.abs(v + 0.4) < 0.8 && u0 > -19 && u0 < 17) return ['#e8c890', 1];
      if (o.asa && u > -5 && u < 4 && v > H * 0.5 && v < H + 6 - Math.abs(u + 2) * 0.9) return [Math.floor(u + 40) % 2 ? o.asa : corEsc(o.asa, 0.8), 1];
      if (v > 0 && v < H + 2.6 && u > -5 && u < 3 && v < H + 2.6 - Math.abs(u) * 0.35) return [nad, 2];
      if (v < 0 && v > -H - 2 && u > -3 && u < 1.5) return [nad, 2];
      if (o.bigode && u > L - 3 && u < L + 3 && Math.abs(v + 1.8 + (u - L) * 0.5) < 0.6) return [nad, 1];
      return null;
    }, 0, 14);
  },
  // pratos prontos: prato ou tigela com a comida em cima
  prato(borda, comida) {
    const m = new Vox(36, 26);
    discoVox(m, 0, 0, 0, 6, 1, corEsc(borda, 0.7), 0.04); discoVox(m, 0, 0, 1, 10, 1, borda, 0.03); discoVox(m, 0, 0, 2, 11.4, 1, borda, 0.03); discoVox(m, 0, 0, 2, 9, 1, corEsc(borda, 0.88), 0.03);
    comida(m); return m;
  },
  tigela(c, caldo, cobertura, luz) {
    const m = new Vox(34, 28);
    for (let k = 0; k < 9; k++) discoVox(m, 0, 0, k, 5.5 + Math.sqrt(k) * 1.7, 1, corEsc(c, 0.8 + k * 0.03), 0.06);
    discoVox(m, 0, 0, 7, 10.6, 1, '#e8b04a', 0.05); discoVox(m, 0, 0, 9, 10.6, 1, c, 0.05); discoVox(m, 0, 0, 9, 9, 1, caldo, 0.08, !!luz);
    cobertura(m); return m;
  },
  espeto(partes) {
    return diagonalVox(new Vox(42, 44), (t, s) => {
      const a = Math.abs(s);
      for (const [t0, t1, w, c, p] of partes) if (t >= t0 && t < t1) { const q = Math.min(t - t0, t1 - t); if (a < Math.min(w, 1.8 + q * 1.3)) return [Math.floor(t + s + 40) % 4 === 0 ? corEsc(c, 0.66) : s < 0 ? corEsc(c, 1.1) : c, p || 6]; }
      return a < 0.8 && t > -15 && t < 15 ? ['#d9b27a', 1] : null;
    });
  },
  engrenagem(c, eixo, dentes, luz) {
    return chapaVox(new Vox(34, 36), (u, v) => {
      const d = Math.hypot(u, v), t = Math.atan2(v, u);
      if (d < 2.6) return luz ? [luz, 2, true] : null;
      if (d < 4.4) return [eixo, 5];
      return d < 8 || (d < 10.8 && Math.cos(t * dentes) > 0.05) ? [u - v < 0 ? corEsc(c, 1.12) : corEsc(c, 0.84), 4] : null;
    }, 0, 13);
  },
};
// comidas que vão em cima do prato
function peixeNoPrato(m, c, listra, z) {
  z = z || 3;
  m.massa(-6, -3, z, 11, 6, 3, c, 0.08, 0.6, 2); m.b(5, -2, z, 2, 4, 2, c); m.b(-8, -3, z, 2, 6, 2, corEsc(c, 0.85)); m.b(-9, -4, z, 1, 3, 2, corEsc(c, 0.8)); m.b(-9, 1, z, 1, 3, 2, corEsc(c, 0.8));
  for (const x of [-4, -1, 2]) m.b(x, -3, z + 2, 1, 6, 1, listra); m.b(4, 1, z + 2, 1, 1, 1, '#10142c', 0);
}
const folhas = (m, l, c) => { for (const [x, y, z] of l) { m.b(x, y, z, 3, 2, 1, c || '#4fb35a', 0.14); m.b(x + 1, y, z + 1, 1, 2, 1, corEsc(c || '#4fb35a', 1.2)); } };
const pingos = (m, l, w, h, c, luz) => { for (const [x, y, z] of l) m.b(x, y, z, w, w, h, c, 0.05, luz); };

const RAIO = ['.....aaaa', '....aaaa.', '...aaaa..', '..aaaa...', '.aaaaaaa.', 'aaaaaaa..', '...aaaa..', '..aaaa...', '..aaa....', '.aaa.....', '.aa......', 'aa.......'];
const CORACAO = ['..aaa...aaa..', '.aaaaa.aaaab.', 'awwaaaaaaaabb', 'awaaaaaaaaabb', 'aaaaaaaaaaabb', 'aaaaaaaaaabbb', '.aaaaaaaabbb.', '..aaaaaabbb..', '...aaaabbb...', '....aabbb....', '.....abb.....', '......b......'];
const ESCUDO = ['ooooooooooooo', 'oaaaaaobbbbbo', 'oaaaaaobbbbbo', 'oaaaaasbbbbbo', 'oaaaassssbbbo', 'oaasssssssbbo', 'oaaaassssbbbo', 'oaaaassssbbbo', '.oaasaobsbbo.', '.oaaaaobbbbo.', '..oaaaobbbo..', '...oaaobbo...', '....ooooo....', '.....ooo.....'];
const estrelaFn = (c, luz) => (u, v) => { const d = Math.hypot(u, v), t = Math.atan2(v, u) - Math.PI / 2, r = 5.2 + 5.6 * Math.pow(Math.abs(Math.cos(t * 2.5)), 2.2); return d < r ? [d < 3 ? luz : u < 0 ? corEsc(c, 1.05) : corEsc(c, 0.84), d < 3 ? 7 : 4, d < 3] : null; };

const MODELO_MAT = {
  // madeiras
  madeira: () => FAMILIA.tora('#7a4e30', '#d9a870'),
  madeiraS: () => FAMILIA.tora('#3d3a5c', '#8f8ac0', (m) => { m.luz(-4, 7, 3, 3, 1, 1, '#b48cff'); m.luz(2, 3, 10, 1, 1, 2, '#b48cff'); }),
  madeiraB: () => FAMILIA.tora('#3a2228', '#ff9a3a', (m) => { for (const [x, y, z, w] of [[-6, 7, 3, 5], [2, 7, 5, 4], [-5, 3, 11, 6], [0, 3, 9, 3], [-7, 0, 14, 4], [0, 1, 14, 5]]) m.luz(x, y, z, w, 1, 1, '#ff7a2a'); m.luz(8, -5, 3, 1, 1, 2, '#ffe07a'); m.luz(8, 4, 3, 1, 1, 2, '#ffe07a'); }),
  madeiraC: () => FAMILIA.tora('#d9a83a', '#fff0b8', (m) => { for (const x of [-6, 0, 5]) m.b(x, 3, 9, 1, 1, 5, '#fff6d0'); }),
  mogno: () => FAMILIA.tora('#7a3626', '#e08a5a', (m) => { m.massa(-9, 0, 14, 9, 4, 2, '#3f9a4a', 0.16, 0.7, 2); folhas(m, [[0, 7, 7], [-6, 7, 6], [3, 2, 15]]); }),
  palmeira: () => FAMILIA.tora('#a87848', '#f0d8a0', (m) => { for (const x of [-7, -3, 1, 5]) { m.b(x, -4, 14, 1, 8, 1, '#7a5230'); m.b(x, 7, 2, 1, 1, 4, '#7a5230'); m.b(x, 3, 9, 1, 1, 5, '#7a5230'); } folhas(m, [[-9, 0, 15], [-7, -3, 15]], '#4a9a3e'); }),
  pinhoGelo: () => FAMILIA.tora('#5a4a5c', '#cfe4f4', (m) => { m.massa(-9, -4, 14, 14, 8, 2, '#f4faff', 0.04, 0.7, 2); m.massa(-6, 5, 7, 9, 3, 1, '#f4faff', 0.04, 0.7); for (const x of [-7, -3, 2]) m.luz(x, 8, 1, 1, 1, 4, '#a9e4ff'); }),
  algaDura: () => FAMILIA.tora('#2a6a5a', '#7ae0b0', (m) => { for (const [x, h] of [[-8, 6], [-4, 9], [1, 7], [5, 5]]) for (let k = 0; k < h; k++) m.b(x + (k % 4 < 2 ? 0 : 1), -1, 14 + k, 2, 2, 1, corEsc('#3fc08a', 0.85 + k * 0.05)); pingos(m, [[0, 7, 5], [-6, 7, 3]], 2, 2, '#a8fff0', true); }),
  carvalhoFerro: () => FAMILIA.tora('#5a525c', '#c08a5a', (m) => { for (const x of [-7, 4]) { m.b(x, -5, 7, 2, 10, 9, '#8d95ad', 0.06); m.b(x, 5, 0, 2, 3, 8, '#8d95ad', 0.06); m.b(x, 4, 11, 2, 1, 2, '#e8ecff'); } }),
  micelio: () => FAMILIA.tora('#d8cce0', '#f6eefa', (m) => { for (const [x, y, z, r] of [[-5, 0, 15, 4], [3, 1, 15, 3], [0, 8, 5, 3]]) { m.b(x - 1, y - 1, z - 1, 2, 2, 3, '#f0e4f4'); discoVox(m, x, y, z + 2, r, 1, '#a84ad0'); discoVox(m, x, y, z + 3, r - 1, 1, '#c86af0'); m.luz(x, y, z + 4, 1, 1, 1, '#ffd0ff'); } }),
  teixo: () => FAMILIA.tora('#3c384c', '#8a94c0', (m) => { m.b(-6, 0, 14, 2, 2, 6, '#3c384c'); m.b(-8, 0, 18, 3, 1, 2, '#3c384c'); m.b(2, -2, 14, 2, 2, 4, '#3c384c'); m.b(3, -2, 17, 4, 1, 2, '#3c384c'); for (const x of [-3, 1]) m.luz(x, 7, 4, 2, 1, 2, '#c8d8ff'); }),
  cedroRaio: () => FAMILIA.tora('#5a4a48', '#e8c890', (m) => { let x = -8, z = 12; for (let k = 0; k < 14; k++) { m.luz(x, 3 + (z < 8 ? 4 : 0), z, 2, 1, 1, '#fff27a'); x += 1; z += k % 4 < 2 ? -1 : 1; } m.luz(-2, -1, 15, 5, 1, 1, '#fff27a'); m.luz(2, 0, 15, 1, 3, 1, '#fff27a'); }),
  cristalVivo: () => { const m = new Vox(34, 36); for (let k = 0; k < 20; k++) m.b(-7 + (k * 0.6 | 0), -2, k, 4, 4, 1, corEsc('#4a3a78', 0.9 + k * 0.02), 0.12); prismas(m, [[2, -2, 14, 4, 10], [-6, 2, 8, 3, 8], [-9, -3, 12, 3, 6], [6, 1, 9, 3, 5]], '#8a4dff', '#ffb0f4'); return m; },
  freixoCeu: () => FAMILIA.tora('#f4ecff', '#ffc8f0', (m) => { for (const [x, c] of [[-7, '#7effea'], [-2, '#f0a0e0'], [3, '#c79bff']]) { m.luz(x, -3, 14, 2, 6, 1, c); m.luz(x, 7, 2, 2, 1, 4, c); } folhas(m, [[-5, 1, 15], [5, 0, 15]], '#f0a0e0'); }),
  // minérios
  cobre: () => FAMILIA.minerio('#7f88a6', '#d9813e', '#ffd0a0'),
  ferro: () => FAMILIA.minerio('#6d7898', '#cfdaf0', '#ffffff'),
  obsidiana: () => { const m = FAMILIA.cristais('#2c2448', '#8a5ae0', '#4a4260'); return m; },
  solarita: () => FAMILIA.minerio('#d8d0e0', '#ffc21a', '#ffffff'),
  jade: () => FAMILIA.gema('#45b87a', '#c8ffe0'),
  ambar: () => FAMILIA.gema('#f0962e', '#ffe9a8', true),
  criolita: () => FAMILIA.cristais('#8fd6f5', '#ffffff', '#e8f6ff'),
  coral: () => { const m = new Vox(34, 34), c = '#ff6a7a'; m.massa(-6, -6, 0, 12, 12, 3, '#a8607c', 0.12, 0.6); const ramo = (x, y, z, h, dx, dy) => { for (let k = 0; k < h; k++) m.b(x + Math.round(dx * k), y + Math.round(dy * k), z + k, 3, 3, 1, corEsc(c, 0.85 + k * 0.03), 0.08); m.luz(x + Math.round(dx * h), y + Math.round(dy * h), z + h, 3, 3, 2, '#ffc0c8'); }; ramo(-1, -1, 2, 18, 0, 0); ramo(1, 0, 5, 8, 0.8, 0); ramo(-1, 1, 7, 8, 0, 0.8); ramo(-2, -1, 9, 7, -0.8, 0); ramo(0, -2, 4, 9, 0.2, -0.8); return m; },
  acoVapor: () => FAMILIA.lingote('#b08a5a', '#ffd8a0'),
  onix: () => FAMILIA.cristais('#4a2f7a', '#c86aff', '#4a4058'),
  prataLunar: () => chapaVox(new Vox(34, 34), (u, v) => { const d = Math.hypot(u, v), f = Math.hypot(u - 4.5, v - 2.5); if (Math.hypot(u - 5, v - 3) < 1.7) return ['#ffffff', 3, true]; return d < 10 && f > 7.6 ? [d > 8.6 ? '#ffffff' : u < -5 ? '#dfe8ff' : '#aebbe8', 5, d > 8.6] : null; }, 0, 12),
  tempestita: () => { const m = FAMILIA.minerio('#4c587c', '#6aa0ff', '#fff27a'); let y = -5, z = 13; for (let k = 0; k < 11; k++) { m.luz(2, y, z, 6, 1, 1, '#fff27a'); y += 1; if (k % 3) z -= 1; } return m; },
  vazita: () => { const m = new Vox(36, 34); m.massa(-5, -5, 7, 11, 11, 11, '#3a1f7a', 0.12, 0.6, 2); m.luz(5, -3, 9, 1, 7, 7, '#ff5ae0'); m.luz(-3, 5, 9, 7, 1, 7, '#c03ae0'); m.b(5, -1, 11, 1, 3, 3, '#12082c', 0); m.b(-1, 5, 11, 3, 1, 3, '#12082c', 0); for (let k = 0; k < 26; k++) { const a = k / 26 * Math.PI * 2; m.luz(Math.round(Math.cos(a) * 12), Math.round(Math.sin(a) * 12), 12, 2, 2, 1, k % 5 ? '#8a4dff' : '#ffffff'); } pingos(m, [[-2, -2, 22], [4, 3, 1], [-7, 6, 3]], 2, 2, '#ff5ae0', true); return m; },
  estelar: () => chapaVox(new Vox(36, 36), estrelaFn('#ffe9b0', '#7effea'), 0, 13),
  // drops das primeiras ilhas
  couro: () => FAMILIA.pele('#8a5a38', '#b98352', '#a06c42'),
  casca: () => FAMILIA.concha('#f07a3a', '#a83f22'),
  gel: () => { const m = new Vox(32, 24), c = '#3fd06a'; discoVox(m, 0, 0, 0, 11, 1, corEsc(c, 0.75), 0.06); for (let k = 1; k < 13; k++) discoVox(m, 0, 0, k, 9.4 * Math.sqrt(1 - Math.pow(k / 13.4, 2)), 1, corEsc(c, 0.86 + k * 0.03), 0.05); m.luz(1, 1, 11, 3, 3, 1, '#f0fff0'); m.luz(6, 2, 6, 2, 2, 3, '#c8ffd0'); m.luz(-1, 8, 3, 2, 1, 2, '#a8f8b8'); m.luz(4, 6, 3, 2, 2, 2, '#a8f8b8'); m.b(8, -9, 0, 4, 4, 2, c); return m; },
  seda: () => chapaVox(new Vox(36, 36), (u, v) => { const d = Math.hypot(u, v), t = Math.atan2(v, u), k = Math.abs(((t / (Math.PI / 4)) % 1 + 1) % 1 - 0.5); if (d < 1.8) return ['#c79bff', 4, true]; if (d < 11.5 && k > 0.5 - 0.75 / d) return ['#ffffff', 2]; const q = d * (1 + (0.5 - k) * -0.16); return [4, 7, 10].some((r) => Math.abs(q - r) < 0.62) ? ['#c9d3ee', 1] : null; }, 0, 13),
  osso: () => FAMILIA.osso('#efe8d4'),
  nucleo: () => FAMILIA.nucleo('#7d86a2', '#7ee6f2'),
  escama: () => FAMILIA.escamas('#d8412e', '#ffb04a'),
  presa: () => FAMILIA.presa('#f6ecd2', '#a8604a'),
  cinza: () => { const m = new Vox(32, 24); for (let k = 0; k < 9; k++) discoVox(m, 0, 0, k, 11 - k * 1.2, 1, corEsc('#8a8496', 0.85 + k * 0.04), 0.16); pingos(m, [[6, 3, 2], [2, 7, 2], [-3, 4, 5], [4, -2, 5], [0, 0, 9]], 2, 1, '#ff8a3a', true); pingos(m, [[-2, -3, 13], [3, 2, 16], [-4, 3, 18]], 2, 2, '#c4bcd4'); return m; },
  pluma: () => FAMILIA.pluma('#7cc4f0', '#ffffff'),
  insignia: () => FAMILIA.medalha('#e8b84a', '#ff5a6a', '#3a6ad0'),
  marmore: () => { const m = new Vox(28, 32), c = '#ece8f4'; m.b(-8, -8, 0, 16, 16, 3, c, 0.05); discoVox(m, 0, 0, 3, 6.4, 14, c, 0.06); for (const k of [-4, 0, 4]) { m.b(4, k, 3, 3, 1, 14, corEsc(c, 0.72)); m.b(k, 4, 3, 1, 3, 14, corEsc(c, 0.72)); } m.massa(-8, -8, 17, 16, 16, 3, c, 0.05, 0.5, 2); m.tira(2, 2, 18, 6, 6, 2); for (const [x, y, z] of [[7, -6, 0], [7, 1, 1], [-3, 7, 1], [4, 7, 18]]) m.b(x, y, z, 1, 3, 1, '#e8b04a'); return m; },
  essencia: () => { const m = chapaVox(new Vox(36, 38), (u, v) => { const a = Math.abs(u), b = Math.abs(v), q = Math.sqrt(a) + Math.sqrt(b); if (q < 2.1) return ['#ffffff', 5, true]; if (q < 3.35) return [q < 2.75 ? '#dcb8ff' : '#a56bff', 3, true]; for (const [x, y] of [[-7.5, 6.5], [7.5, -6.5]]) if (Math.sqrt(Math.abs(u - x)) + Math.sqrt(Math.abs(v - y)) < 1.8) return ['#7ee6f2', 2, true]; return null; }, 0, 14); return m; },
  cristal: () => FAMILIA.cristais('#2fd8c4', '#d0fff8'),
  poEstelar: () => { const m = new Vox(34, 34); m.massa(-9, -9, 0, 18, 18, 3, '#d9a02e', 0.2, 0.8, 1); m.massa(-6, -6, 3, 12, 12, 3, '#ffd75e', 0.2, 0.8, 2); m.massa(-3, -3, 6, 7, 7, 3, '#ffe9a0', 0.16, 0.8, 3); for (const [x, y, z, c] of [[-7, 4, 9, '#ffffff'], [6, -5, 13, '#fff2b0'], [0, 0, 16, '#ffffff'], [5, 6, 8, '#a8f0ff'], [-5, -6, 15, '#ffd0f4']]) { m.luz(x - 1, y, z, 3, 1, 1, c); m.luz(x, y - 1, z, 1, 3, 1, c); m.luz(x, y, z - 1, 1, 1, 3, c); } return m; },
  // drops das ilhas altas
  esporos: () => FAMILIA.cogu('#4fae4a', '#d8ff9a', '#3a6a3a'),
  cipo: () => { const m = chapaVox(new Vox(36, 36), (u, v) => { const d = Math.hypot(u, v), t = Math.atan2(v, u); if (d > 5 && d < 10 + Math.sin(t * 9) * 0.6) return [Math.floor(d * 1.1 + t * 1.6 + 20) % 3 === 0 ? '#2a6a34' : '#4c9e48', 5]; if (Math.abs(u - 9) < 3 && Math.abs(v + 9 + (u - 9) * 0.4) < 1.8) return ['#7ed65a', 2]; if (Math.abs(u + 8) < 3 && Math.abs(v - 9 + (u + 8) * -0.4) < 1.8) return ['#7ed65a', 2]; return null; }, 0, 14); return m; },
  peleJade: () => FAMILIA.pele('#2fae6a', '#7fe0a4', '#1f7a4c'),
  ferrao: () => FAMILIA.presa('#c2641e', '#6a3214', '#ffe07a'),
  pelo: () => FAMILIA.pele('#d9a850', '#f2d48a', '#b07a34'),
  tabuleta: () => arteVox(new Vox(32, 28), ['..aaaaaaaaaa..', '.aaaaaaaaaaaa.', 'aaggaagaaggaaa', 'aagaaaggaagaaa', 'aaaaaaaaaaaaaa', 'aagggaagaaggaa', 'aaagaaagaagaaa', 'aaaaaaaaaaaaaa', 'aaggaaggaaagaa', 'aagaagaaagggaa', 'aaaaaaaaaaaaaa', 'aaggagggaagaaa', 'aaaaaaaaaaaa..', '.aaaaaaaaaa...'], { a: '#dcb476', g: luzDe('#7a4a22') }, 4),
  peleGelo: () => FAMILIA.pele('#a9cdf0', '#eaf6ff', '#7ad4ff'),
  suspiro: () => chapaVox(new Vox(36, 38), (u, v) => { const d = Math.hypot(u, v); let t = Math.atan2(v, u) + Math.PI / 6; t = Math.abs(((t % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6); const a = d * Math.cos(t), b = d * Math.sin(t); if (d < 2.4) return ['#ffffff', 5, true]; if (a > 12) return null; if (b < 0.95) return ['#d8f4ff', 3, true]; return (a > 6 && a < 10 && Math.abs(b - (a - 6) * 0.9) < 0.9) ? ['#8fd6f5', 2, true] : null; }, 0, 15),
  nucleoGelo: () => FAMILIA.nucleo('#7ab8e8', '#e8fbff'),
  placaCoral: () => FAMILIA.concha('#ff7a86', '#b03a5a'),
  escamaNaga: () => FAMILIA.escamas('#1f9ab0', '#7ef0e0'),
  perola: () => { const m = new Vox(36, 34); for (let k = 0; k < 5; k++) discoVox(m, 0, 0, k, 7 + k * 0.9, 1, corEsc('#c98ab0', 0.85 + k * 0.05), 0.07); discoVox(m, 0, 0, 4, 9, 1, '#ffd8ea', 0.04); for (let k = 0; k < 12; k++) m.b(-10 + (k >> 2), -8 + (k >> 2), 5 + k, 2, 16 - (k >> 2) * 2 - (k > 9 ? 4 : 0), 1, k % 4 === 3 ? '#a86a94' : '#d99ac0', 0.06); bolaVox(m, 1, 0, 5, 4, '#fdfbff'); m.luz(3, -1, 11, 1, 2, 1, '#ffffff'); return m; },
  molas: () => { const m = new Vox(28, 36); for (let k = 0; k < 88; k++) { const a = k / 88 * Math.PI * 2 * 4.5; m.b(Math.round(Math.cos(a) * 6) - 1, Math.round(Math.sin(a) * 6) - 1, 2 + k * 0.23, 3, 3, 2, Math.sin(a - 0.8) > 0 ? '#e8b860' : '#b8803a', 0.05); } discoVox(m, 0, 0, 0, 7.5, 2, '#8a5a2e'); discoVox(m, 0, 0, 23, 7.5, 2, '#c9964a'); return m; },
  engrenagem: () => FAMILIA.engrenagem('#d9a24a', '#8a5a2e', 8),
  caldeira: () => { const m = new Vox(32, 34); discoVox(m, 0, 0, 0, 8, 2, '#5a3a2a'); for (let k = 2; k < 16; k++) discoVox(m, 0, 0, k, 8.4, 1, k === 5 || k === 13 ? '#e8b860' : '#b8683a', 0.06); discoVox(m, 0, 0, 16, 7, 2, '#c97a48'); discoVox(m, 0, 0, 18, 3, 5, '#7a7488'); m.b(7, -3, 7, 3, 6, 5, '#f4ecd8', 0.02); m.b(9, 0, 9, 1, 1, 2, '#e23a4e', 0); m.luz(-3, 7, 6, 6, 2, 5, '#ff9a3a'); m.b(-1, 8, 6, 1, 1, 5, '#5a3a2a'); pingos(m, [[-2, -2, 25], [1, 0, 28]], 4, 2, '#f0f4ff'); return m; },
  toxina: () => FAMILIA.frasco('#8ae02e', '#f0ff9a', '#4a3a5a'),
  chapeuFungo: () => { const m = new Vox(34, 26); discoVox(m, 0, 0, 0, 11, 1, '#e8d0f0', 0.1); for (let k = 0; k < 11; k++) discoVox(m, 0, 0, 1 + k, 12.4 * Math.sqrt(1 - Math.pow(k / 11.4, 2)), 1, corEsc('#8a35b8', 0.88 + k * 0.04), 0.08); pingos(m, [[7, -4, 5], [3, 6, 6], [-5, 6, 4], [1, 0, 11], [8, 3, 2], [-6, -3, 10]], 3, 2, '#f4c0ff', true); return m; },
  presaVibora: () => FAMILIA.presa('#e8f0d0', '#6a2a7a', '#9aff4a'),
  coleira: () => chapaVox(new Vox(36, 38), (u, v) => { const d = Math.hypot(u, v), t = Math.atan2(v, u); if (d > 6.4 && d < 9.4) return [Math.floor(t * 4 + 40) % 5 === 0 ? '#c0c8dc' : u - v < 0 ? '#96583c' : '#74402c', 5]; if (d >= 9.4 && d < 13 && Math.cos(t * 8) > 0.55 + (d - 9.4) * 0.1) return ['#d5dcec', 3]; if (Math.hypot(u, v + 11.5) < 2.6 && Math.hypot(u, v + 11.5) > 1) return ['#e8b04a', 3]; return null; }, 0, 15),
  ossoReal: () => { const m = FAMILIA.osso('#f4eee0', '#8fa8ff'); return m; },
  mortalha: () => arteVox(new Vox(34, 32), ['...aaaaaaa...', '..aabbbbbaa..', '.aabbbbbbbaa.', '.aabgbbbgbaa.', '.aabgbbbgbaa.', '.aabbbbbbbaa.', 'aaaabbbbbaaaa', 'aacaaaaaaacaa', 'aacaaacaaacaa', 'aacaaacaaacaa', 'aacaaacaaacaa', 'aacaaacaaacaa', 'aa.aaacaaa.aa', 'a..aa.a.aa..a', '...a..a..a...'], { a: '#4a4a78', b: '#12122a', c: '#33335a', g: luzDe('#a8c8ff') }, 4),
  plumaTrovao: () => FAMILIA.pluma('#4a78d0', '#fff27a', '#fff6b0'),
  escamaRaio: () => FAMILIA.escamas('#3a6ad0', '#fff27a'),
  centelha: () => arteVox(new Vox(28, 28), RAIO.map((l) => l.replace(/^(\.*)a/, '$1w').replace(/a(\.*)$/, 'b$1')), { a: luzDe('#fff27a'), b: luzDe('#e0b030'), w: luzDe('#ffffff') }, 4, 1),
  garraVazio: () => FAMILIA.presa('#4a3a78', '#241a40', '#ff5ae0'),
  estilhaco: () => FAMILIA.cristais('#241a40', '#ff5ae0'),
  olhoVazio: () => chapaVox(new Vox(36, 36), (u, v) => { const d = Math.hypot(u, v), e = Math.abs(v) - 7.4 * (1 - (u * u) / 150); if (Math.abs(u) > 12 || e > 1.5) return null; if (e > 0) return ['#4a2a8a', 5]; if (Math.abs(u) < 1.3 && Math.abs(v) < 4.6) return ['#0c0620', 7]; if (d < 5.4) return [d > 4.2 ? '#8a4dff' : '#ff5ae0', 6, true]; return ['#efe6ff', 5]; }, 0, 13),
  brasao: () => arteVox(new Vox(32, 30), ESCUDO, { o: '#e8b84a', a: '#5a68d0', b: '#3f4ba8', s: luzDe('#fff6c0') }, 3),
  escamaCosmica: () => FAMILIA.escamas('#6a3ac0', '#7effea'),
  coracaoAstral: () => arteVox(new Vox(32, 28), CORACAO, { a: luzDe('#ff6ab8'), b: luzDe('#c03a9a'), w: luzDe('#ffffff') }, 5),
  // peixes
  peixe: () => FAMILIA.peixe('#4a9ae0', '#dff0ff', '#2f6cc0'),
  truta: () => FAMILIA.peixe('#b8845a', '#ffe0c0', '#e0705a', { listra: '#7a4c34' }),
  peixeLava: () => FAMILIA.peixe('#d8412e', '#ffb04a', '#5a2428', { gordo: true, listra: '#ffd75e', listraLuz: true }),
  dourado: () => FAMILIA.peixe('#f0b830', '#fff2b0', '#e08a2a'),
  tucunare: () => FAMILIA.peixe('#b8c83a', '#ffe88a', '#e0602e', { listra: '#3a5a2a' }),
  bagre: () => FAMILIA.peixe('#8a7a6a', '#e8dcc0', '#5a4c44', { bigode: true }),
  salmao: () => FAMILIA.peixe('#8a9ec0', '#ffb0a0', '#e07a78'),
  polvo: () => { const m = new Vox(36, 28), c = '#d0507a'; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.2; for (let u = 4; u < 12; u++) m.b(Math.round(Math.cos(a + u * 0.05) * u) - 1, Math.round(Math.sin(a + u * 0.05) * u) - 1, u > 9 ? u - 9 : Math.max(0, 5 - u), 3, 3, 2, corEsc(c, 0.75 + u * 0.03)); } m.massa(-5, -5, 3, 11, 11, 11, c, 0.07, 0.7, 2); m.massa(-3, -3, 14, 7, 7, 2, corEsc(c, 1.15), 0.06, 0.6); for (const y of [-4, 2]) { m.b(6, y, 6, 1, 3, 3, '#ffffff', 0); m.b(6, y + 1, 6, 1, 1, 2, '#10142c', 0); } return m; },
  enguia: () => FAMILIA.peixe('#3a5a8a', '#a8d0e8', '#2a3c64', { longo: true, listra: '#fff27a', listraLuz: true }),
  sapo: () => { const m = new Vox(32, 24), c = '#6ab03a'; m.massa(-7, -6, 0, 13, 12, 7, c, 0.1, 0.5, 1); m.massa(-1, -6, 5, 8, 12, 5, corEsc(c, 1.1), 0.08, 0.5, 2); m.b(6, -5, 3, 1, 10, 3, '#e8f0b0'); m.b(7, -4, 5, 1, 8, 1, '#3a6a24'); for (const y of [-6, 3]) { m.b(2, y, 9, 4, 3, 4, corEsc(c, 1.1)); m.b(6, y, 10, 1, 3, 2, '#ffe07a', 0); m.b(6, y + 1, 10, 1, 1, 2, '#10142c', 0); } for (const y of [-9, 6]) { m.b(-6, y, 0, 8, 3, 4, corEsc(c, 0.85)); m.b(3, y, 0, 5, 3, 1, corEsc(c, 0.85)); } pingos(m, [[-5, -3, 6], [-4, 2, 6]], 2, 1, '#b45cff'); return m; },
  peixeOsso: () => chapaVox(new Vox(44, 40), (u, v) => { const x = u - 1; if (Math.hypot(x - 8, v) < 4.2) return Math.hypot(x - 8.8, v - 1) < 1.3 ? ['#8fa8ff', 3, true] : ['#f0ead8', 4]; if (Math.abs(v) < 0.9 && x > -10 && x < 5) return ['#f0ead8', 3]; if (x > -8 && x < 4 && Math.floor(x + 40) % 3 === 0 && Math.abs(v) < 5.6 - Math.abs(x + 1) * 0.35) return ['#d8d0bc', 2]; if (x <= -9 && x > -14 && Math.abs(v) < (-8 - x) * 0.95 && Math.abs(v) > (-10.5 - x)) return ['#f0ead8', 2]; return null; }, 0, 14),
  voador: () => FAMILIA.peixe('#5a8ae0', '#e8f4ff', '#3a5ab0', { asa: '#bfe6ff' }),
  abissal: () => FAMILIA.peixe('#3a2a6a', '#6a4ab0', '#241a48', { gordo: true, lanterna: '#ff8af0', listra: '#8a4dff', listraLuz: true }),
  carpaEstelar: () => FAMILIA.peixe('#fff4fa', '#ffd0f0', '#f0a0e0', { listra: '#ff8a5a' }),
  // comidas
  peixeAssado: () => FAMILIA.peixe('#c8803a', '#f0c07a', '#8a4a22', { listra: '#6a3418', espeto: true }),
  trutaGrelhada: () => FAMILIA.prato('#e8eefc', (m) => { peixeNoPrato(m, '#d99a5a', '#7a4424'); folhas(m, [[3, 5, 3], [-2, 6, 3], [-6, 5, 3]]); m.b(5, -6, 3, 3, 3, 2, '#ffe04a'); }),
  lavaFlambado: () => FAMILIA.tigela('#5a3440', '#ff7a2a', (m) => { peixeNoPrato(m, '#d8412e', '#ffd75e', 10); for (const [x, y, h] of [[-4, -4, 7], [0, 0, 9], [4, -3, 6], [-3, 4, 6]]) { m.luz(x, y, 12, 3, 3, h - 3, '#ff9a3a'); m.luz(x + 1, y + 1, 12, 1, 1, h, '#ffe98a'); } }, true),
  douradoReal: () => FAMILIA.prato('#f2c14a', (m) => { peixeNoPrato(m, '#ffd24a', '#c9822a'); pingos(m, [[4, 5, 3], [-3, 6, 3], [6, -6, 3]], 3, 2, '#ff6a5a'); folhas(m, [[0, 5, 3], [-6, 4, 3]]); m.luz(-1, -1, 6, 2, 2, 1, '#ffffff'); }),
  tucunareFolha: () => FAMILIA.prato('#b98352', (m) => { m.massa(-10, -6, 3, 20, 12, 1, '#3f9a4a', 0.14, 0.7, 2); m.b(-10, 0, 4, 20, 1, 1, '#7ed65a'); peixeNoPrato(m, '#e0b84a', '#8a6a2a', 4); pingos(m, [[4, 4, 4], [-2, 4, 4]], 2, 2, '#ff5a4a'); }),
  bagreEspeciarias: () => FAMILIA.tigela('#a8623a', '#f0a02e', (m) => { peixeNoPrato(m, '#a8845a', '#5a3a24', 10); pingos(m, [[4, 4, 10], [-5, 4, 10], [3, -6, 10], [-6, -5, 10]], 2, 2, '#e23a2e'); folhas(m, [[-1, 6, 10], [5, -2, 10]]); }),
  salmaoDefumado: () => FAMILIA.prato('#3a4668', (m) => { for (const [x, y] of [[-7, -6], [0, -6], [-7, 2], [0, 2]]) { m.b(x, y, 3, 6, 5, 3, '#ffffff', 0.05); m.b(x, y, 6, 6, 5, 2, '#ff8a6a'); m.b(x + 1, y, 7, 1, 5, 1, '#ffd0c0'); m.b(x + 4, y, 7, 1, 5, 1, '#ffd0c0'); } m.b(7, -1, 3, 2, 3, 3, '#8ad04a'); }),
  polvoGrelhado: () => FAMILIA.espeto([[-10, -4.5, 3.6, '#d0506a'], [-3.5, 2, 3.6, '#e07a5a'], [3, 8.5, 3.4, '#d0506a'], [9, 12, 2.2, '#f0b84a', 4]]),
  enguiaFrita: () => FAMILIA.prato('#d8b080', (m) => { for (const [x, y, z] of [[-5, -4, 3], [4, 1, 3], [-4, 4, 3], [0, 0, 5]]) { discoVox(m, x, y, z, 4.4, 2, '#e8a03a', 0.12); m.b(x - 1, y - 1, z + 1, 2, 2, 1, '#fff0c0'); } folhas(m, [[3, -6, 3], [2, 6, 3]]); }),
  ensopadoRa: () => FAMILIA.tigela('#4a3a5a', '#7ab83a', (m) => { pingos(m, [[-5, -3, 10], [3, 2, 10], [-2, 4, 10]], 3, 2, '#d8e890'); pingos(m, [[2, -5, 10], [-6, 2, 10]], 3, 2, '#c86af0'); folhas(m, [[1, 0, 10], [-3, 0, 10]]); }),
  caldoLunar: () => FAMILIA.tigela('#2c3258', '#9ab8ff', (m) => { for (const x of [-6, -3, 0, 3]) m.b(x, -5, 10, 1, 10, 1, '#f4ecd0'); discoVox(m, 3, 3, 10, 3, 1, '#ffffff', 0.02, true); m.luz(-5, 4, 10, 2, 2, 2, '#e8f0ff'); }, true),
  voadorBrasa: () => FAMILIA.prato('#4a5470', (m) => { pingos(m, [[-7, 3, 3], [2, 5, 3], [5, -5, 3], [-3, -7, 3]], 3, 1, '#ff7a2a', true); peixeNoPrato(m, '#8aa8d8', '#3a4468'); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) m.b(-3, s > 0 ? 3 + k : -4 - k, 5 + k, 5 - k, 1, 1, '#cfe8ff'); }),
  abissalReal: () => FAMILIA.prato('#2a1f4c', (m) => { peixeNoPrato(m, '#6a3ac0', '#ff8af0'); pingos(m, [[4, 5, 3], [-4, 6, 3], [5, -6, 3], [-7, -5, 3]], 2, 3, '#ff5ae0', true); m.luz(7, -1, 5, 2, 2, 2, '#ffffff'); }),
  manjar: () => FAMILIA.prato('#fff4d8', (m) => { [[8, '#f0a0e0'], [7, '#fff4fa'], [6, '#a88aff'], [5, '#fff4fa'], [4, '#7effea']].forEach(([r, c], k) => discoVox(m, 0, 0, 3 + k * 2, r, 2, c, 0.05)); m.luz(-1, -1, 13, 2, 2, 5, '#ffd75e'); m.luz(-1, -3, 15, 2, 6, 1, '#ffd75e'); m.luz(-3, -1, 15, 6, 2, 1, '#ffd75e'); pingos(m, [[7, 0, 5], [1, 7, 5], [5, 5, 5]], 2, 1, '#ff6ab8', true); }),
  queimado: () => FAMILIA.prato('#9aa4be', (m) => { m.massa(-5, -4, 3, 10, 8, 4, '#2a2430', 0.2, 0.6, 2); pingos(m, [[3, 1, 6], [-3, 3, 5]], 1, 1, '#ff6a2a', true); for (const [x, y, z] of [[-1, 0, 10], [0, 0, 13], [-2, 0, 16]]) m.b(x, y, z, 3, 2, 2, '#6a6478'); }),
  pocao: () => FAMILIA.frasco('#ff3d5e', '#ffc0cc'),
};

// ---------------------------------------------------------------------
//  Outros ícones: moeda e botões da tela
// ---------------------------------------------------------------------
const MODELO_ICONE = {
  moeda: () => chapaVox(new Vox(32, 32), (u, v) => { const d = Math.hypot(u, v); if (d > 9.6) return null; if (d > 7.6) return [u - v < 0 ? '#ffe98a' : '#d08a1e', 4]; const a = Math.abs(u) + Math.abs(v) * 0.75; return a < 4.4 ? [a < 2 ? '#ffffff' : '#fff0a0', 5, true] : ['#f2b52e', 4]; }, 0, 11),
  mochila: () => {
    const c = '#c8453a', e = '#8f2c30', k = '#e8b04a', pal = { c, l: corEsc(c, 1.18), e, k: '#6a3a26', o: k };
    const m = arteVox(new Vox(34, 34), ['......kkkk......', '.....kk..kk.....', '....llllllll....', '..llllllllllll..', '.llllllllllllll.', '.llllllllllllll.', '.llllllllllllll.', '.cccccccccccccc.', '.cccccccccccccc.', '.cccccccccccccc.', '.cccccccccccccc.', '.cccccccccccccc.', '.cccccccccccccc.', '.cccccccccccccc.', '.ecccccccccccce.', '..eeeeeeeeeeee..'], pal, 9);
    m.tira(-3, -5, 14, 6, 2, 2); m.tira(-3, 2, 14, 6, 3, 2); // alça só no meio
    m.b(-7, 5, 8, 14, 1, 5, pal.l, 0.07); m.b(-6, 5, 7, 12, 1, 1, pal.l); m.b(-7, 5, 8, 14, 1, 1, e); // aba
    m.b(-5, 5, 1, 10, 3, 5, c, 0.08); m.b(-5, 5, 5, 10, 3, 1, pal.l); m.b(-1, 8, 3, 2, 1, 2, k); // bolso
    for (const x of [-5, 3]) { m.b(x, 6, 6, 2, 1, 6, '#6a3a26'); m.b(x, 7, 7, 2, 1, 2, k); }
    m.b(7, -3, 1, 2, 6, 6, e); m.b(-9, -3, 1, 2, 6, 6, e);
    return m;
  },
  pergaminho: () => arteVox(new Vox(32, 30), ['.pppppppppppp.', 'pqqqqqqqqqqqqp', '.pppppppppppp.', '..aaaaaaaaaa..', '..attttttaaa..', '..aaaaaaaaaa..', '..attttttta...', '..aaaaaaaaaa..', '..atttttaaaa..', '..aaaaaaarra..', '..attttaarra..', '..aaaaaaaaaa..', '.pppppppppppp.', 'pqqqqqqqqqqqqp', '.pppppppppppp.'], { a: '#f4e2b4', t: '#a07a4a', p: '#c99a5a', q: '#e8c07a', r: luzDe('#ff4a5e') }, 4),
  presente: () => { const m = new Vox(30, 32), c = '#e0405a', f = '#ffd75e'; m.b(-7, -7, 0, 14, 14, 10, c, 0.07); m.b(-8, -8, 10, 16, 16, 4, corEsc(c, 1.15), 0.06); m.b(-2, -8, 0, 4, 16, 14, f, 0.05); m.b(-8, -2, 0, 16, 4, 14, f, 0.05); m.tira(7, -8, 0, 1, 16, 10); m.tira(-8, 7, 0, 16, 1, 10); m.b(6, -2, 0, 1, 4, 10, f, 0.05); m.b(-2, 6, 0, 4, 1, 10, f, 0.05); for (const s of [-1, 1]) { m.massa(-2, s > 0 ? 1 : -7, 14, 4, 6, 5, f, 0.05, 0.5); m.b(1, s > 0 ? 3 : -5, 15, 2, 2, 2, '#c9822a'); } m.b(-2, -1, 14, 4, 2, 4, '#ffe98a'); return m; },
};

// ---------------------------------------------------------------------
//  Do modelo para a imagem: quadrada, com contorno, guardada em cache
// ---------------------------------------------------------------------
const ICONE_LADO = 116, cacheIcVox = new Map();
function iconeVox(chave, fab) {
  let i = cacheIcVox.get(chave);
  if (i) return i;
  const s = comBorda(assarVox(fab(), 1, 3)), cv = document.createElement('canvas');
  cv.width = cv.height = ICONE_LADO;
  const k = (ICONE_LADO - 4) / Math.max(s.cv.width, s.cv.height), w = s.cv.width * k, h = s.cv.height * k, g = cv.getContext('2d');
  g.imageSmoothingQuality = 'high'; g.drawImage(s.cv, (ICONE_LADO - w) / 2, (ICONE_LADO - h) / 2, w, h);
  i = { cv, url: cv.toDataURL() };
  cacheIcVox.set(chave, i);
  if (cacheIcVox.size > 400) cacheIcVox.delete(cacheIcVox.keys().next().value);
  return i;
}
const imgVox = (i, alt) => `<img class="icVx" decoding="sync" draggable="false" alt="${alt || ''}" src="${i.url}">`;
const vxMat = (id) => iconeVox('m' + id, MODELO_MAT[id] || (() => FAMILIA.nucleo('#8a93ad', '#c79bff')));
const vxEquip = (tipo, tier, rar, conj) => iconeVox(`e${tipo}${tier}r${rar}${conj ? 'c' : ''}`, () => MODELO_EQUIP[tipo](tintasItem(tier, rar, conj)));
const vxIcone = (id) => iconeVox('i' + id, MODELO_ICONE[id] || MODELO_PREDIO[id]);
const icMat = (id) => imgVox(vxMat(id), MATERIAIS[id].nome);
const icTipo = (tipo, tier) => imgVox(vxEquip(tipo, tier, 0, false), NOME_BASE[tipo]);
const vxItem = (it) => vxEquip(it.tipo, it.tier, it.raridade, !!it.conjunto);
const icItem = (it) => imgVox(vxItem(it), NOME_BASE[it.tipo]);
const icFixo = (id) => imgVox(vxIcone(id), '');

// adianta os ícones da mochila aos poucos, para ela abrir sem engasgar
function aquecerIcones() {
  const fila = [];
  for (const e of P.inv.concat(P.bau)) fila.push(() => (e.mat ? vxMat(e.mat) : vxItem(e.item)));
  for (const s of SLOTS) if (P.equip[s]) { const it = P.equip[s]; fila.push(() => vxItem(it)); }
  const passo = () => { const f = fila.shift(); if (!f) return; f(); setTimeout(passo, 40); };
  setTimeout(passo, 1500);
}
// troca as moedas de texto pela moeda em blocos
function trocarMoedas(raiz) {
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), l = [];
  while (w.nextNode()) if (w.currentNode.data.includes('🪙')) l.push(w.currentNode);
  for (const no of l) {
    const s = document.createElement('span');
    const partes = no.data.split('🪙'), resto = partes.pop();
    for (const t of partes) { // o valor e a moeda ficam na mesma linha
      const k = t.trimEnd().lastIndexOf(' ') + 1, junto = document.createElement('span');
      junto.style.whiteSpace = 'nowrap'; junto.append(t.slice(k)); junto.insertAdjacentHTML('beforeend', icFixo('moeda'));
      s.append(t.slice(0, k), junto);
    }
    s.append(resto);
    no.replaceWith(...s.childNodes);
  }
}

// parede de pedra pixelada do fundo dos painéis
(function () {
  const n = 32, cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.width = cv.height = n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const fila = y >> 3, bx = (x + (fila % 2) * 8) % n, junta = y % 8 === 7 || bx % 16 === 15, luz = y % 8 === 0 || bx % 16 === 0;
    const f = (junta ? 0.62 : luz ? 1.16 : 1) * (0.93 + hashVox(x, y, 5) * 0.14 + hashVox(bx >> 4, fila, 9) * 0.1);
    g.fillStyle = corEsc('#11204a', f); g.fillRect(x, y, 1, 1);
  }
  document.documentElement.style.setProperty('--pedra', `url(${cv.toDataURL()})`);
})();
