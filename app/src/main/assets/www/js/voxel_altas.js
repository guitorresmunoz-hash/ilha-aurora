'use strict';
// =====================================================================
//  Modelos de blocos das ilhas altas: monstros e copas de árvore novos.
//  Mesmos eixos de voxel.js: frente = +x, para cima = +z.
//  Assinatura: (cor, passo, atacando, chefe, modelo, cor da luz)
// =====================================================================

// disco cheio de raio r na altura z
function discoVox(m, cx, cy, z, r, a, cor, v, luz) {
  for (let y = -Math.ceil(r); y < Math.ceil(r); y++) { const l = Math.floor(Math.sqrt(Math.max(0, r * r - (y + 0.5) * (y + 0.5)))); if (l) m.b(cx - l, cy + y, z, l * 2, 1, a, cor, v, luz); }
}

Object.assign(MODELO_MOB, {
  // cogumelo que anda
  fungo(c, f, atq, ch, mid, luz) {
    const m = new Vox(36, 34), t = '#efe2c8', a = atq ? 2 : 0;
    for (const [y, s] of [[-4, f], [1, -f]]) m.b(-1 + s, y, 0, 4, 3, 3, corEsc(t, 0.8));
    m.massa(-4, -5, 3, 9, 10, 9, t, 0.07, 0.4); m.b(-1 + a, -7, 5, 3, 2, 4, t); m.b(-1 + a, 5, 5, 3, 2, 4, t);
    for (const y of [-4, 2]) { m.b(5, y, 7, 1, 2, 3, '#1c1830', 0); m.b(5, y + 1, 9, 1, 1, 1, '#ffffff', 0); } m.b(5, -1, 5, 1, 2, 1, '#8a3a3a', 0);
    discoVox(m, 0, 0, 11, 9, 1, corEsc(c, 0.6), 0.1); // lamelas
    for (let z = 0; z < 8; z++) discoVox(m, 0, 0, 12 + z, 11 * Math.sqrt(1 - Math.pow(z / 8.6, 2)), 1, corEsc(c, 0.9 + z * 0.04), 0.08);
    for (const [x, y, z, w] of [[7, -4, 14, 3], [8, 3, 13, 2], [2, 7, 15, 3], [2, -2, 19, 3], [-4, 5, 17, 2], [4, -8, 14, 2]]) m.b(x, y, z, w, w, 2, luz, 0.03, true);
    return m;
  },
  // planta carnívora
  planta(c, f, atq, ch, mid, luz) {
    const m = new Vox(48, 46), v = '#2f7a3a', b = atq ? 3 : 0, ab = atq ? 1 : 0;
    for (let k = 0; k < 6; k++) { const t = k / 6 * Math.PI * 2 + 0.3; for (let u = 3; u < 11; u++) m.b(Math.round(Math.cos(t) * u) - 1, Math.round(Math.sin(t) * u) - 1, Math.max(0, (u < 7 ? 3 : 10 - u) + ((k + f) % 2 ? 0 : 1)), 3, 3, 2, corEsc(v, 0.75 + (u % 3) * 0.12)); }
    m.massa(-4, -4, 0, 8, 8, 4, corEsc(v, 0.7), 0.12, 0.5);
    for (let z = 3; z < 17; z++) m.b(-1 + Math.round(Math.sin(z / 5 + f * 0.2) * 1.6) + (z > 12 ? b : 0), -1, z, 3, 3, 1, corEsc(v, 0.9 + (z % 3) * 0.08));
    const z0 = 16; // cabeça: duas mandíbulas
    m.massa(-6 + b, -7, z0, 14, 14, 5, c, 0.1, 0.5, 2); m.b(-3 + b, -5, z0 + 5, 10, 10, 1, '#5a1030');
    m.massa(-7 + b - ab, -7, z0 + 7 + ab * 2, 13 + (ab ? 0 : 2), 14, 6, corEsc(c, 1.12), 0.1, 0.5, 4); m.b(-7 + b, -6, z0 + 4, 4, 12, 5, corEsc(c, 0.85));
    for (let y = -6; y < 6; y += 3) { m.b(7 + b, y + 1, z0 + 5, 1, 1, 2, '#fff6e0', 0); m.b(6 + b, y, z0 + 5 + ab * 2, 1, 1, 2, '#fff6e0', 0); }
    for (const [x, y] of [[-3, -5], [1, 2], [-5, 3], [2, -3]]) m.luz(x + b, y, z0 + 12 + ab * 2, 2, 2, 1, luz);
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) m.b(-4 + b - (k >> 1), s > 0 ? 7 + k : -8 - k, z0 + 3 + Math.round(Math.sin(k / 6 * 3.1) * 3), 5, 1, 2, k % 2 ? v : corEsc(v, 1.25));
    if (ch) { for (let k = 0; k < 9; k++) { const t = k / 9 * Math.PI * 2; for (let u = 0; u < 5; u++) m.b(-2 + b + Math.round(Math.cos(t) * (5 + u)), Math.round(Math.sin(t) * (6 + u)) - 1, z0 + 11 + (u >> 1), 2, 3, 2, u === 4 ? '#ffd0f0' : '#ff7ac8'); } m.luz(-2 + b, -2, z0 + 13, 4, 4, 5, luz); m.luz(-1 + b, -1, z0 + 18, 2, 2, 2, '#ffffff'); }
    return m;
  },
  // serpente enrolada, com capelo
  serpente(c, f, atq, ch, mid, luz) {
    const m = new Vox(46, 48), cl = corEsc(c, 1.35), a = atq ? 5 : 0;
    for (const [r, z, e] of [[9, 0, 4], [7, 4, 4], [5, 8, 3]]) for (let k = 0; k < 40; k++) { const t = k / 40 * Math.PI * 2 + z; m.b(Math.round(Math.cos(t) * r) - 2, Math.round(Math.sin(t) * r) - 2, z, 4, 4, e, k % 10 < 2 ? luz : corEsc(c, 0.85 + (k % 4) * 0.07), 0.08); }
    for (let k = 0; k < 6; k++) m.b(-12 - k, 4 - (k >> 1) + (f > 0 ? 1 : 0), k > 3 ? 1 : 0, 2, k > 3 ? 2 : 3, 2, corEsc(c, 0.9)); // ponta da cauda
    for (let z = 9; z < 23; z++) { const x = Math.round(Math.sin((z - 9) / 14 * 3.1) * -2 + (z > 18 ? (z - 18) * 0.5 + a * (z - 18) / 5 : 0)) + (f >> 1); m.b(x - 2, -3, z, 5, 6, 1, c, 0.08); m.b(x + 3, -2, z, 1, 4, 1, z % 3 ? cl : corEsc(cl, 0.8), 0.05); if (z > 13 && z < 22) { const l = Math.round(Math.sin((z - 13) / 9 * 3.1) * 5); m.b(x - 1, -3 - l, z, 2, 6 + l * 2, 1, corEsc(c, 0.75), 0.1); if (l > 3) for (const s of [-1, 1]) m.luz(x + 1, s > 0 ? 4 : -6, z, 1, 2, 1, luz); } }
    const x = a + (f >> 1);
    m.massa(x - 3, -4, 22, 10, 8, 6, c, 0.08, 0.35); m.b(x + 6, -3, 22, 3, 6, 3, corEsc(c, 1.12));
    for (const y of [-4, 2]) m.luz(x + 5, y, 25, 2, 2, 2, luz);
    m.b(x + 8, -2, 20, 1, 1, 3, '#ffffff', 0); m.b(x + 8, 1, 20, 1, 1, 3, '#ffffff', 0); if (atq) { m.b(x + 9, -1, 22, 4, 1, 1, '#ff3a5a', 0); m.b(x + 13, -2, 22, 1, 3, 1, '#ff3a5a', 0); }
    if (ch) { for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { m.b(x - 2 - k, s > 0 ? 4 + (k >> 1) : -5 - (k >> 1), 26 + k, 3, 1, 2, '#e8f0ff'); if (k < 7) m.b(x - 4 - (k >> 1), s > 0 ? 4 + k : -5 - k, 23 + (k >> 1), 2, 1, 5 - (k >> 1), k % 2 ? luz : corEsc(c, 1.3), 0.05); } for (let k = 0; k < 5; k++) m.luz(x - 3 + k * 2, -1, 28, 1, 2, 3 + (k === 2 ? 3 : 0), luz); }
    return m;
  },
  escorpiao(c, f, atq, ch, mid, luz) {
    const m = new Vox(54, 42), e = corEsc(c, 0.7), a = atq ? 3 : 0;
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const d = ((k + (s > 0 ? 0 : 1)) % 2 ? f : -f) >> 1, x = 4 - k * 4 + d, y = (v) => (s > 0 ? v : -v - 1); for (let u = 0; u < 4; u++) m.b(x, y(5 + u), 4 + (u < 2 ? u : 3 - u), 2, 1, 2, e); m.b(x, y(9), 0, 2, 1, 4, e); }
    m.massa(-10, -5, 3, 12, 10, 5, c, 0.1, 0.5); for (let k = 0; k < 4; k++) m.b(-9 + k * 3, -4, 8, 2, 8, 1, corEsc(c, 1.2)); m.massa(1, -6, 3, 8, 12, 5, corEsc(c, 1.12), 0.1, 0.4);
    for (const y of [-3, 2]) m.luz(8, y, 6, 1, 1, 2, luz); m.b(9, -2, 3, 1, 4, 2, '#fff0d8');
    for (const s of [-1, 1]) { const y = s > 0 ? 6 : -9; m.b(6, y, 4, 5, 3, 3, e); m.massa(10 + a, s > 0 ? 6 : -11, 3, 7, 5, 5, c, 0.09, 0.4, s); m.b(17 + a, s > 0 ? 6 : -7, 4, 4, 1, 3, corEsc(c, 1.2)); m.b(17 + a, s > 0 ? 10 : -11, 4, 4, 1, 3, corEsc(c, 1.2)); }
    // cauda em arco com o ferrão
    for (let k = 0; k <= 9; k++) { const t = k / 9 * 2.7, x = Math.round(-11 - Math.sin(t) * 7 + (k > 5 ? (k - 5) * (1.6 + a * 0.6) : 0)), z = Math.round(6 + (1 - Math.cos(t)) * 9.5); m.massa(x - 2, -2, z, 5, 4, 4, k % 2 ? c : corEsc(c, 0.85), 0.08, 0.3); if (k === 9) { m.massa(x, -3, z + 1, 6, 6, 5, corEsc(c, 1.15), 0.08, 0.5); m.luz(x + 5, -1, z - 2, 2, 2, 5, luz); m.luz(x + 6, -1, z - 4, 1, 1, 3, '#ffffff'); } }
    if (ch) { m.b(1, -5, 8, 7, 10, 2, '#f2c14a', 0.06); for (const [x, y] of [[1, -5], [7, -5], [1, 4], [7, 4], [4, -5], [4, 4], [7, -1]]) m.b(x, y, 10, 1, 1, 3, '#f2c14a'); m.luz(8, -1, 9, 1, 2, 2, luz); for (const [x, y] of [[-8, -5], [-4, 3], [-9, 2]]) m.luz(x, y, 8, 2, 2, 4, luz); }
    return m;
  },
  // fantasma de manto rasgado; o chefe usa coroa e cajado
  espectro(c, f, atq, ch, mid, luz) {
    const m = new Vox(48, 52), e = corEsc(c, 0.7), a = atq ? 4 : 0;
    for (let z = 0; z < 12; z++) { const r = 2 + z * 0.34; for (let y = -Math.ceil(r); y < r; y++) if (z > 5 || hashVox(y, z >> 1, 3) < 0.3 + z * 0.13) m.b(-Math.round(r) + Math.round(Math.sin(z / 3 + f) * (12 - z) * 0.14), y, z + 2, Math.round(r * 2), 1, 1, corEsc(c, 0.6 + z * 0.035), 0.12); }
    m.b(-4, -6, 14, 8, 12, 9, c, 0.1); m.b(4, -1, 14, 1, 2, 9, e); m.massa(-5, -7, 21, 9, 14, 4, corEsc(c, 1.12), 0.1, 0.5);
    for (const s of [-1, 1]) { const y = s > 0 ? 6 : -9; m.b(-2 + (s > 0 ? a : 0), y, 14, 5, 3, 8, e); m.b(3 + (s > 0 ? a : 0), y, 15, 5, 3, 4, c); m.luz(8 + (s > 0 ? a : 0), y, 16, 2, 3, 2, luz); }
    m.massa(-5, -5, 24, 10, 10, 10, c, 0.1, 0.4); m.b(-7, -3, 27, 3, 6, 5, e); m.b(4, -3, 25, 1, 6, 7, '#0a0a1c', 0); for (const y of [-3, 1]) m.luz(5, y, 28, 1, 2, 2, luz);
    if (ch) {
      m.b(-5, -5, 34, 10, 10, 2, '#e8c050', 0.05); for (const [x, y] of [[-5, -5], [4, -5], [-5, 4], [4, 4], [4, -1], [-1, 4], [-1, -5]]) m.b(x, y, 36, 1, 1, 4, '#e8c050'); m.luz(5, -1, 34, 1, 2, 2, luz);
      m.b(-5, -6, 20, 10, 12, 1, '#e8c050'); m.luz(4, -1, 18, 2, 2, 2, luz);
      const x = 9 + a; m.b(x, 7, 2, 1, 1, 30, '#5a4a6a'); m.massa(x - 2, 5, 32, 5, 5, 5, '#eef0dc', 0.05, 0.3); m.luz(x + 3, 5, 34, 1, 1, 2, luz); m.luz(x + 3, 8, 34, 1, 1, 2, luz); m.luz(x - 1, 6, 38, 3, 3, 4, luz);
    } else if (mid === 'ceifador') { // foice do Ceifador
      const x = 9 + a; m.b(x, 7, 3, 1, 1, 30, '#6a5040'); for (let k = 0; k < 12; k++) m.b(x + 1 + k, 7, 32 - ((k * k) >> 4), 1, 1, 4 - (k >> 2), k % 4 === 3 ? luz : '#d8e0f4', 0.03);
    } else for (const [x, y, z] of [[7, -11, 26], [-6, 9, 31], [-8, -9, 20], [6, 11, 11]]) m.luz(x, y, z, 2, 2, 2, luz);
    return m;
  },
  // núcleo de cristal com pedaços em órbita
  elemental(c, f, atq, ch, mid, luz) {
    const m = new Vox(44, 42), a = atq ? 3 : 0;
    for (let z = 0; z < 22; z++) { const r = z < 9 ? 1 + z * 0.66 : 7 - (z - 9) * 0.5; discoVox(m, a >> 1, 0, 6 + z, Math.max(1, r), 1, corEsc(c, 0.75 + z * 0.028), 0.12); }
    m.b(5 + (a >> 1), -3, 16, 2, 6, 5, corEsc(c, 0.5)); for (const y of [-3, 1]) m.luz(7 + (a >> 1), y, 18, 1, 2, 2, luz); m.luz(6 + (a >> 1), -1, 11, 1, 2, 3, '#ffffff');
    for (let k = 0; k < 5; k++) { const t = k / 5 * Math.PI * 2 + f * 0.35, x = Math.round(Math.cos(t) * 13), y = Math.round(Math.sin(t) * 13), z = 11 + (k * 5) % 9; m.luz(x - 1, y - 1, z, 3, 3, 5, k % 2 ? luz : corEsc(c, 1.25)); m.luz(x, y, z + 5, 1, 1, 2, '#ffffff'); m.luz(x, y, z - 2, 1, 1, 2, luz); }
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) m.b(a + k, s > 0 ? 7 + (k >> 1) : -9 - (k >> 1), 15 - (atq ? 0 : k), 3, 2, 3, corEsc(c, 1 + k * 0.07));
    for (const [x, y, h] of [[-3, -3, 5], [-2, 2, 7], [1, -1, 6]]) { m.luz(x, y, 27, 2, 2, h - 2, corEsc(c, 1.3)); m.luz(x, y, 25 + h, 1, 1, 2, luz); }
    return m;
  },
  // dragão de pé, com asas abertas
  dragao(c, f, atq, ch, mid, luz) {
    const m = new Vox(66, 58), e = corEsc(c, 0.72), b = '#f4e8d0', a = atq ? 3 : 0;
    for (let k = 0; k < 13; k++) { const w = Math.max(1, 6 - (k >> 1)); m.b(-9 - k, -(w >> 1) + Math.round(Math.sin(k / 3 + f * 0.3) * 2), 3 + (k > 8 ? k - 8 : 0), 2, w, Math.max(2, 5 - (k >> 2)), c); if (k % 3 === 0) m.luz(-9 - k, Math.round(Math.sin(k / 3 + f * 0.3) * 2), 8 - (k >> 2) + (k > 8 ? k - 8 : 0), 1, 1, 2, luz); }
    for (const [y, s] of [[-7, f], [3, -f]]) { m.massa(-6 + s, y, 0, 7, 4, 9, e, 0.1, 0.3); m.b(0 + s, y, 0, 4, 4, 2, e); for (const d of [0, 2]) m.b(4 + s, y + d, 0, 1, 1, 1, '#ffffff', 0); }
    m.massa(-8, -6, 6, 13, 12, 14, c, 0.1, 0.4, 3); for (let z = 7; z < 19; z++) m.b(5, -3, z, 1, 6, 1, z % 3 ? b : corEsc(b, 0.8), 0.04);
    for (const s of [-1, 1]) { m.b(3 + a, s > 0 ? 6 : -8, 12, 5, 2, 3, e); m.b(8 + a, s > 0 ? 6 : -8, 11, 1, 2, 2, '#ffffff', 0); }
    for (let z = 0; z < 9; z++) { m.b(-2 + Math.round(z * 0.6) + (z > 5 ? a : 0), -3, 19 + z, 6, 6, 1, c, 0.08); m.luz(-3 + Math.round(z * 0.6), -1, 19 + z, 1, 2, z % 3 ? 1 : 2, luz); }
    const x = 3 + a; // cabeça
    m.massa(x, -5, 27, 9, 10, 7, c, 0.08, 0.3, 7); m.b(x + 8, -3, 27, 6, 6, 4, corEsc(c, 1.12)); m.b(x + 8, -3, 26, 5, 6, 1, b); for (const y of [-3, 2]) m.b(x + 13, y, 25, 1, 1, 2, '#ffffff', 0);
    for (const y of [-5, 3]) { m.luz(x + 7, y, 31, 2, 2, 2, luz); for (let k = 0; k < 6; k++) m.b(x + 1 - k, y + (y < 0 ? 0 : 1), 33 + k, 2, 1, 2, k > 3 ? luz : b, 0.04); }
    if (atq) { m.luz(x + 14, -2, 26, 4, 4, 3, luz); m.luz(x + 18, -1, 27, 3, 2, 1, '#ffffff'); }
    const n = ch ? 21 : 16; // asas
    for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const y = s > 0 ? 6 + k : -7 - k, z = 20 + Math.round(Math.sin(k / n * 2.2) * 9 + k * f * 0.16); m.b(-6, y, z, 3, 1, 2, e); const h = Math.round((k % 6 === 5 ? 1.1 : 0.85) * (13 - k * 0.42)); m.b(-7 - (k >> 3), y, z - h, 1, 1, h, k % 6 === 5 ? e : corEsc(luz, 0.62 + (k % 6) * 0.05), 0.08); if (k === n - 1) m.luz(-5, y, z + 2, 1, 1, 3, '#ffffff'); }
    if (ch) for (const [px, y, h] of [[-6, -5, 6], [-6, 3, 6], [-3, -6, 4], [-3, 5, 4]]) { m.luz(px, y, 19, 2, 2, h, luz); m.luz(px, y, 19 + h, 1, 1, 2, '#ffffff'); }
    return m;
  },
});

// Copas das árvores novas: (modelo, altura do tronco, variação, dados do recurso)
const COPA_ALTA = {
  palmeira(m, alt, n, d) {
    const h = alt + 7; for (let z = alt; z < h; z++) m.b(-1 + ((z - alt) >> 2), -1, z, 3, 3, 1, z % 3 ? d.tronco : corEsc(d.tronco, 0.75), 0.08);
    for (let k = 0; k < 8; k++) { const t = k / 8 * Math.PI * 2 + n * 0.3; for (let u = 1; u < 10; u++) m.b(Math.round(Math.cos(t) * u), Math.round(Math.sin(t) * u) - 1, h + Math.round(2 - (u - 3) * (u - 3) * 0.13) + (k % 2), 2, 2, 1, corEsc(d.cor, 0.8 + (u % 3) * 0.13 + k * 0.03), 0.1); }
    m.massa(-2, -2, h, 5, 5, 3, corEsc(d.cor, 0.85), 0.12, 0.5); if (n % 2) for (const [x, y] of [[3, 0], [0, 3], [2, -3]]) m.b(x, y, h - 2, 2, 2, 2, '#c8783a');
  },
  pinheiro(m, alt, n, d) {
    [[14, 4], [11, 4], [8, 4], [5, 4], [2, 3]].forEach(([w, h], k) => { m.massa(-(w >> 1), -(w >> 1), alt - 2 + k * 4, w, w, h, corEsc(d.cor, 0.85 + k * 0.08), 0.13, 0.6, n + k); if (w > 3) m.massa(-(w >> 1) + 1, -(w >> 1) + 1, alt + 1 + k * 4, w - 2, w - 2, 1, d.ponta, 0.05, 0.7, n + k); });
    m.luz(0, 0, alt + 17, 1, 1, 3, d.ponta);
  },
  cogumelo(m, alt, n, d) {
    const h = alt + 6; m.b(-2, -2, 0, 4, 4, h, d.tronco, 0.08); discoVox(m, 0, 0, h - 1, 8, 1, corEsc(d.cor, 0.55), 0.1);
    for (let z = 0; z < 7; z++) discoVox(m, 0, 0, h + z, 10.5 * Math.sqrt(1 - Math.pow(z / 7.6, 2)), 1, corEsc(d.cor, 0.85 + z * 0.06), 0.1);
    for (const [x, y, z] of [[7, -3, 2], [4, 6, 2], [1, -1, 6], [7, 3, 1], [-3, 6, 4]]) m.luz(x, y, h + z, 2, 2, 1, '#e0ff8a');
    m.b(4, 4, 0, 2, 2, 4, d.tronco); m.massa(2, 2, 4, 6, 6, 3, corEsc(d.cor, 1.1), 0.1, 0.5, n);
  },
  seca(m, alt, n, d) {
    m.b(-1, -1, alt, 3, 3, 7, d.tronco, 0.12); const g = (x, y, z, dx, dy, t) => { for (let k = 0; k < t; k++) m.b(x + dx * k, y + dy * k, z + k, 2, 2, 2, corEsc(d.tronco, 1 + k * 0.05), 0.1); };
    g(1, 0, alt + 1, 1, 0, 6); g(-1, 1, alt + 3, 0, 1, 7); g(-1, -1, alt + 5, -1, 0, 6); g(0, -1, alt + 4, 0, -1, 7); g(0, 0, alt + 7, n % 2, 0, 5);
    for (const [x, y, z] of [[7, 0, 7], [-1, 8, 10], [-7, -1, 11], [0, -8, 11], [3, 0, 12]]) if ((x + n) % 3) m.luz(x, y, alt + z, 1, 1, 2, '#a8c8ff');
  },
  cristal(m, alt, n, d) {
    m.b(-1, -1, alt, 3, 3, 4, d.tronco); prismas(m, [[-2, -2, alt + 3, 4, 10], [2, -4, alt + 1, 3, 7], [-5, 1, alt + 1, 3, 8], [2, 2, alt, 3, 6], [-5, -5, alt, 2, 5]], n % 2 ? d.cor : corEsc(d.cor, 1.2), '#ffb8ff');
  },
};
