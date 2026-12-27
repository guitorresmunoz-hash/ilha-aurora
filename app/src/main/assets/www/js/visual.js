'use strict';
// =====================================================================
//  Visual: desenho do mundo, ciclo de dia e noite, luzes e partículas
// =====================================================================

const FONTE = '"Jersey 15", system-ui, sans-serif';
const CICLO = 420; // duração de um dia completo, em segundos
let particulas = [], nuvens = [], acumFolha = 0, acumPoeira = 0, acumFaisca = 0;
let escuridao = 0;
let abalo = 0; // tremor de tela (golpes fortes, chefes)

// ---------------------------------------------------------------------
//  Efeitos de combate
// ---------------------------------------------------------------------
function tremerTela(f) { abalo = Math.min(10, Math.max(abalo, f)); }
// faíscas quando um golpe acerta
function efeitoAcerto(x, y, crit, cor) {
  const p = iso(x, y), n = crit ? 12 : 6;
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2, v = (crit ? 90 : 60) + Math.random() * 60;
    particulas.push({ tipo: 'golpe', x: p.x, y: p.y - 16, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 20, t: 0.3, t0: 0.3, cor: cor || (crit ? '253,224,71' : '255,255,255') });
  }
  particulas.push({ tipo: 'anel', x: p.x, y: p.y - 16, vx: 0, vy: 0, t: 0.25, t0: 0.25, r: crit ? 22 : 14, cor: crit ? '253,224,71' : '255,255,255' });
  if (crit) tremerTela(3);
}
// monstro some numa nuvem de fumaça
function efeitoMorte(m) {
  const p = iso(m.x, m.y), esc = m.d.escala || 1;
  for (let k = 0; k < 10 * esc; k++) {
    const a = Math.random() * Math.PI * 2, v = 20 + Math.random() * 40;
    particulas.push({ tipo: 'fumaca', x: p.x + Math.cos(a) * 6 * esc, y: p.y - 12 * esc + Math.sin(a) * 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5 - 15, t: 0.7, t0: 0.7, r: (6 + Math.random() * 6) * esc });
  }
  if (m.chefe) {
    tremerTela(8);
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 120;
      particulas.push({ tipo: 'brilho', x: p.x, y: p.y - 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 60, t: 1.4, t0: 1.4 });
    }
  }
}
// lascas ao coletar (madeira, pedra, água)
function efeitoColeta(o) {
  const p = iso(o.x + 0.5, o.y + 0.5), f = o.forma;
  const cor = f === 'arvore' ? ['#a16207', '#ca8a04', '#78350f'] : f === 'pesca' ? ['#bae6fd', '#ffffff', '#7dd3fc'] : f === 'cristal' ? ['#5eead4', '#ccfbf1'] : ['#9ca3af', '#d1d5db', '#6b7280'];
  for (let k = 0; k < 6; k++) {
    particulas.push({ tipo: 'lasca', x: p.x + (Math.random() - 0.5) * 10, y: p.y - (f === 'arvore' ? 14 : f === 'pesca' ? 0 : 8), vx: (Math.random() - 0.5) * 80, vy: -60 - Math.random() * 50, g: 260, t: 0.6, t0: 0.6, cor: escolher(cor) });
  }
}
// efeito especial de cada habilidade de classe
function efeitoHabilidade(tipo, x, y, raio, extra) {
  const p = iso(x, y), r = raio * TW / 2, ex = extra || {};
  const o = ex.ox != null ? iso(ex.ox, ex.oy) : p;
  const anel = (q, rr, cor, t) => particulas.push({ tipo: 'anel', x: q.x, y: q.y, vx: 0, vy: 0, t: t || 0.35, t0: t || 0.35, r: rr, cor });
  const linha = (cor, larg, t) => particulas.push({ tipo: 'linha', x: o.x, y: o.y - 14, x2: p.x, y2: p.y - 14, vx: 0, vy: 0, t: t || 0.35, t0: t || 0.35, cor, larg });
  const coluna = (q) => { // pilar de luz
    particulas.push({ tipo: 'linha', x: q.x, y: q.y - 190, x2: q.x, y2: q.y, vx: 0, vy: 0, t: 0.45, t0: 0.45, cor: '255,226,130', larg: 22 }, { tipo: 'linha', x: q.x, y: q.y - 190, x2: q.x, y2: q.y, vx: 0, vy: 0, t: 0.3, t0: 0.3, cor: '255,255,255', larg: 9 });
    anel(q, 24, '255,226,130', 0.45);
    for (let k = 0; k < 5; k++) particulas.push({ tipo: 'brilho', x: q.x + (Math.random() - 0.5) * 26, y: q.y - Math.random() * 20, vx: 0, vy: -50, t: 0.7, t0: 0.7 });
  };
  if (temChave(EFEITOS_ALTOS, tipo)) { EFEITOS_ALTOS[tipo](p, o, r, { anel, linha, coluna }); return; }
  if (tipo === 'martelo') { coluna(p); tremerTela(6); return; }
  if (tipo === 'julgamento') { for (const [a, b] of ex.pts || [[x, y]]) coluna(iso(a, b)); tremerTela(5); return; }
  if (tipo === 'luz' || tipo === 'bencao') {
    anel(p, r, '255,226,130', 0.5); anel(p, r * 0.6, '255,255,255', 0.4);
    for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; particulas.push({ tipo: 'brilho', x: p.x + Math.cos(a) * r * 0.7, y: p.y + Math.sin(a) * r * 0.35, vx: 0, vy: -45 - Math.random() * 40, t: 0.9, t0: 0.9 }); }
    return;
  }
  if (tipo === 'investida') {
    for (let k = 0; k <= 8; k++) particulas.push({ tipo: 'fumaca', x: o.x + (p.x - o.x) * k / 8, y: o.y + (p.y - o.y) * k / 8, vx: 0, vy: -10, t: 0.5, t0: 0.5, r: 5 });
    anel({ x: p.x, y: p.y - 10 }, 26, '253,224,71'); tremerTela(5); return;
  }
  if (tipo === 'grito') {
    for (let k = 0; k < 3; k++) particulas.push({ tipo: 'anel', x: p.x, y: p.y - 10, vx: 0, vy: 0, t: 0.4 + k * 0.15, t0: 0.4 + k * 0.15, r: 30 + k * 18, cor: '248,113,113' });
    tremerTela(3); return;
  }
  if (tipo === 'sismico') {
    for (let k = 1; k <= 10; k++) {
      const q = { x: o.x + (p.x - o.x) * k / 10, y: o.y + (p.y - o.y) * k / 10 };
      for (let n = 0; n < 3; n++) particulas.push({ tipo: 'lasca', x: q.x + (Math.random() - 0.5) * 10, y: q.y, vx: (Math.random() - 0.5) * 60, vy: -90 - Math.random() * 60, g: 300, t: 0.6, t0: 0.6, cor: escolher(['#78716c', '#a8a29e', '#57534e']), atraso: k * 0.03 });
      particulas.push({ tipo: 'fumaca', x: q.x, y: q.y, vx: 0, vy: -8, t: 0.6, t0: 0.6, r: 7, atraso: k * 0.03 });
    }
    tremerTela(7); return;
  }
  if (tipo === 'raio') {
    const pts = [[o.x, o.y - 18]].concat((ex.pts || [[x, y]]).map(([a, b]) => { const q = iso(a, b); return [q.x, q.y - 16]; }));
    particulas.push({ tipo: 'relampago', x: 0, y: 0, vx: 0, vy: 0, t: 0.35, t0: 0.35, pts });
    for (const [a, b] of pts.slice(1)) anel({ x: a, y: b }, 14, '191,219,254', 0.3);
    return;
  }
  if (tipo === 'escudo') { anel({ x: p.x, y: p.y - 16 }, 30, '196,181,253', 0.5); return; }
  if (tipo === 'nevasca') { anel(p, r, '191,219,254', 0.5); return; }
  if (tipo === 'perfurante') { linha('254,243,199', 4, 0.3); linha('134,239,172', 9, 0.25); return; }
  if (tipo === 'gelo') {
    anel(p, r, '147,197,253', 0.5);
    for (let k = 0; k < 18; k++) { const a = Math.random() * Math.PI * 2, v = 50 + Math.random() * 80; particulas.push({ tipo: 'lasca', x: p.x, y: p.y - 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5 - 70, g: 220, t: 0.7, t0: 0.7, cor: escolher(['#bfdbfe', '#e0f2fe', '#93c5fd']) }); }
    tremerTela(3); return;
  }
  if (tipo === 'guerreiro') {
    for (let k = 0; k < 3; k++) particulas.push({ tipo: 'corte', x: p.x, y: p.y - 12, vx: 0, vy: 0, t: 0.45, t0: 0.45, r: r * (0.6 + k * 0.2), a: k * 2.1 });
    tremerTela(4);
  } else if (tipo === 'mago') {
    particulas.push({ tipo: 'meteoro', x: p.x - 60, y: p.y - 200, vx: 60 / 0.3, vy: 200 / 0.3, t: 0.3, t0: 0.3 });
    setTimeout(() => {
      tremerTela(7);
      for (let k = 0; k < 24; k++) {
        const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * r;
        particulas.push({ tipo: 'fogo', x: p.x, y: p.y - 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5 - 30, t: 0.6, t0: 0.6, r: 4 + Math.random() * 5 });
      }
    }, 300);
  } else if (tipo === 'arqueiro') {
    for (let k = 0; k < 14; k++) {
      const a = Math.random() * Math.PI * 2, d = Math.random() * r;
      const tx = p.x + Math.cos(a) * d, ty = p.y + Math.sin(a) * d * 0.5, atraso = Math.random() * 0.25;
      particulas.push({ tipo: 'chuva', x: tx + 20, y: ty - 140, vx: -20 / 0.3, vy: 140 / 0.3, t: 0.3 + atraso, t0: 0.3, atraso });
    }
  }
}

// Cor do "filtro" do céu ao longo do dia: [fração do dia, r, g, b, intensidade]
const CEU = [
  [0.00, 255, 205, 175, 0.28],
  [0.08, 255, 255, 255, 0.00],
  [0.50, 255, 255, 255, 0.00],
  [0.58, 255, 185, 125, 0.30],
  [0.64, 190, 120, 165, 0.45],
  [0.70, 55, 70, 145, 0.62],
  [0.92, 55, 70, 145, 0.62],
  [1.00, 255, 205, 175, 0.28],
];
function corCeu() {
  const f = ((P.relogio || 0) % CICLO) / CICLO;
  for (let i = 0; i < CEU.length - 1; i++) {
    const a = CEU[i], b = CEU[i + 1];
    if (f >= a[0] && f <= b[0]) {
      const t = (f - a[0]) / (b[0] - a[0] || 1), l = (k) => a[k] + (b[k] - a[k]) * t;
      return [l(1), l(2), l(3), l(4)];
    }
  }
  return [255, 255, 255, 0];
}
function eNoite() { const f = ((P.relogio || 0) % CICLO) / CICLO; return f > 0.62 && f < 0.95; }

function efeitoNivel() {
  tocarSom('nivel');
  if (!P) return;
  const p = iso(P.x, P.y);
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * Math.PI * 2;
    particulas.push({ tipo: 'brilho', x: p.x + Math.cos(a) * 14, y: p.y - 20 + Math.sin(a) * 7, vx: Math.cos(a) * 30, vy: -40 - Math.random() * 40, t: 1.2, t0: 1.2 });
  }
}

function atualizarVisual(dt) {
  P.relogio = (P.relogio == null ? 60 : P.relogio) + dt;
  const ceu = corCeu();
  escuridao = Math.min(1, ceu[3] / 0.62) * (ceu[2] > ceu[0] ? 1 : 0.4);
  const cx = cam.x, cy = cam.y, vw = W / Z, vh = H / Z;

  // folhas e pétalas durante o dia
  acumFolha += dt;
  if (escuridao < 0.4 && acumFolha > 0.5) {
    acumFolha = 0;
    particulas.push({ tipo: 'folha', x: cx + (Math.random() - 0.7) * vw, y: cy - vh / 2 - 10 + Math.random() * vh * 0.3,
      vx: 18 + Math.random() * 14, vy: 16 + Math.random() * 10, t: 9, t0: 9, f: Math.random() * 6,
      cor: escolher(['#fca5a5', '#fde68a', '#86efac', '#fbcfe8']) });
  }
  // vaga-lumes à noite
  const vagas = particulas.filter((p) => p.tipo === 'vagalume').length;
  if (escuridao > 0.45 && vagas < 22) {
    const vx = cx + (Math.random() - 0.5) * vw, vy = cy + (Math.random() - 0.5) * vh, tt = deIso(vx, vy);
    if (ilha.terra(Math.floor(tt.x), Math.floor(tt.y))) particulas.push({ tipo: 'vagalume', vx: 0, vy: 0, t: 8 + Math.random() * 6, t0: 14, f: Math.random() * 6, x: vx, y: vy });
  }
  // poeira ao andar
  acumPoeira += dt;
  if (jogadorAndando() && acumPoeira > 0.16) {
    acumPoeira = 0;
    const p = iso(P.x, P.y);
    particulas.push({ tipo: 'poeira', x: p.x + (Math.random() - 0.5) * 8, y: p.y, vx: (Math.random() - 0.5) * 10, vy: -8, t: 0.6, t0: 0.6 });
  }
  // faíscas da fogueira
  acumFaisca += dt;
  if (acumFaisca > 0.12) {
    acumFaisca = 0;
    for (const pr of ilha.predios) if (pr.tipo === 'fogueira') {
      const p = iso(pr.x + 0.5, pr.y + 0.5);
      particulas.push({ tipo: 'faisca', x: p.x + (Math.random() - 0.5) * 10, y: p.y - 10, vx: (Math.random() - 0.5) * 14, vy: -30 - Math.random() * 30, t: 1, t0: 1 });
    }
  }
  for (const p of particulas) {
    p.t -= dt;
    if (p.tipo === 'folha') { p.f += dt * 3; p.x += (p.vx + Math.sin(p.f) * 14) * dt; p.y += p.vy * dt; }
    else if (p.tipo === 'vagalume') { p.f += dt; p.vx += (Math.random() - 0.5) * 40 * dt; p.vy += (Math.random() - 0.5) * 40 * dt; p.vx *= 0.97; p.vy *= 0.97; p.x += p.vx * dt; p.y += p.vy * dt; }
    else if (p.atraso > 0) p.atraso -= dt;
    else { p.x += p.vx * dt; p.y += p.vy * dt; if (p.tipo === 'brilho') p.vy += 40 * dt; if (p.g) p.vy += p.g * dt; if (p.tipo === 'golpe' || p.tipo === 'fumaca') { p.vx *= 0.9; p.vy *= 0.9; } }
  }
  particulas = particulas.filter((p) => p.t > 0 && (p.tipo !== 'vagalume' || escuridao > 0.3 || p.t > 7));
  if (particulas.length > 320) particulas.splice(0, particulas.length - 320);

  // sombras de nuvens
  if (!nuvens.length) for (let k = 0; k < 4; k++) nuvens.push({ x: cx + (Math.random() - 0.5) * vw * 2, y: cy + (Math.random() - 0.5) * vh * 1.5, r: 120 + Math.random() * 120 });
  for (const n of nuvens) {
    n.x += 10 * dt; n.y += 4 * dt;
    if (n.x - n.r > cx + vw) { n.x = cx - vw - n.r; n.y = cy + (Math.random() - 0.5) * vh * 1.5; }
    if (Math.abs(n.y - cy) > vh * 1.5) n.y = cy + (Math.random() - 0.5) * vh;
  }
  if (P.tremor) P.tremor = Math.max(0, P.tremor - dt);
  abalo = Math.max(0, abalo - dt * 30);
  for (const z of ilha.zonas || []) particulasZona(z);
}

// ---------------------------------------------------------------------
//  Desenho principal
// ---------------------------------------------------------------------

function desenhar(tr) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const ax = abalo ? (Math.random() - 0.5) * abalo : 0, ay = abalo ? (Math.random() - 0.5) * abalo : 0;
  const mundo = () => ctx.setTransform(DPR * Z, 0, 0, DPR * Z, DPR * (W / 2 - cam.x * Z + ax), DPR * (H / 2 - cam.y * Z + ay));
  mundo();
  ctx.imageSmoothingEnabled = true;
  const vis = { x0: cam.x - W / 2 / Z - 50, x1: cam.x + W / 2 / Z + 50, y0: cam.y - H / 2 / Z - 70, y1: cam.y + H / 2 / Z + 70 };
  const visivel = (x, y) => x > vis.x0 && x < vis.x1 && y > vis.y0 && y < vis.y1;

  // mar em blocos animado, depois a ilha
  const mar = ilha.mar;
  ctx.save(); ctx.scale(mar.ex, mar.ey); ctx.fillStyle = mar.quadros[Math.floor(tr / 420) % 4];
  ctx.fillRect((vis.x0 - 20) / mar.ex, (vis.y0 - 20) / mar.ey, (vis.x1 - vis.x0 + 40) / mar.ex, (vis.y1 - vis.y0 + 40) / mar.ey); ctx.restore();
  ctx.drawImage(ilha.chao.cv, ilha.chao.x, ilha.chao.y, ilha.chao.w, ilha.chao.h);

  // espuma no pé do penhasco
  for (const c of ilha.costa) {
    if (!visivel(c.x, c.y)) continue;
    const a = 0.45 + 0.3 * Math.sin(tr / 650 + c.f), d = 1 + Math.round(1 + Math.sin(tr / 900 + c.f)) * 1.5;
    ctx.strokeStyle = `rgba(225,250,255,${a.toFixed(3)})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(c.x, c.y + d); ctx.lineTo(c.x2, c.y2 + d); ctx.stroke();
  }
  // sombras das nuvens
  if (escuridao < 0.6) for (const n of nuvens) {
    ctx.fillStyle = `rgba(20,30,40,${(0.07 * (1 - escuridao)).toFixed(3)})`;
    ctx.beginPath(); ctx.ellipse(n.x, n.y, n.r, n.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
  }

  // fenda do evento
  if (evento) {
    const p = iso(evento.x, evento.y), pul = 1 + Math.sin(tr / 220) * 0.08;
    const g = ctx.createRadialGradient(p.x, p.y, 5, p.x, p.y, 100 * pul);
    g.addColorStop(0, 'rgba(94,234,212,.55)'); g.addColorStop(1, 'rgba(94,234,212,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, p.y, 120 * pul, 60 * pul, 0, 0, Math.PI * 2); ctx.fill();
  }
  // marca de toque
  if (marcaToque) {
    const p = iso(marcaToque.x, marcaToque.y), k = 1.4 - marcaToque.t;
    ctx.strokeStyle = `rgba(255,255,255,${marcaToque.t})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 15 * k, 7.5 * k, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // zonas no chão
  for (const z of ilha.zonas || []) desenharZona(z, tr);
  // efeitos de habilidade no chão
  for (const e of ilha.efeitos) {
    const p = iso(e.x, e.y), r = e.r * TW / 2 * 1.1;
    const cor = e.tipo === 'mago' ? '251,146,60' : e.tipo === 'arqueiro' ? '134,239,172' : '226,232,240';
    ctx.fillStyle = `rgba(${cor},${(e.t * 0.7).toFixed(3)})`;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r / 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${e.t.toFixed(3)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * (1.2 - e.t * 0.4), r / 2 * (1.2 - e.t * 0.4), 0, 0, Math.PI * 2); ctx.stroke();
  }
  desenharGolpes(tr);
  // poeira (fica no chão, atrás dos personagens)
  for (const p of particulas) if (p.tipo === 'poeira') {
    ctx.fillStyle = `rgba(230,215,180,${(p.t / p.t0 * 0.5).toFixed(3)})`;
    cubinho(p.x, p.y, 2.5 + (1 - p.t / p.t0) * 3);
  }

  // objetos ordenados por profundidade
  const lista = [];
  for (const e of ilha.ilhotas || []) {
    const p = iso(e.x, e.y);
    if (p.x > vis.x0 - 60 && p.x < vis.x1 + 60 && p.y > vis.y0 - 40 && p.y < vis.y1 + 190) lista.push({ z: e.x + e.y, f: () => desenharIlhota(e, p, tr) });
  }
  const dentro = (x, y) => { const p = iso(x, y); return visivel(p.x, p.y + 30); };
  for (const o of ilha.recursos) if (dentro(o.x + 0.5, o.y + 0.5)) lista.push({ z: o.x + o.y + 1, f: () => desenharRecurso(o, tr) });
  for (const pr of ilha.predios) if (dentro(pr.x + 0.5, pr.y + 0.5)) lista.push({ z: pr.x + pr.y + 1, f: () => desenharPredio(pr, tr) });
  for (const e of ilha.enfeites || []) if (dentro(e.x, e.y)) lista.push({ z: e.x + e.y - 0.2, f: () => desenharEnfeite(e, tr) });
  for (const d of ilha.decor || []) if (dentro(d.x + 0.5, d.y + 0.5)) lista.push({ z: d.x + d.y + 1, f: () => desenharLampiao(d, tr) });
  for (const d of ilha.moradores || []) if (dentro(d.x, d.y)) lista.push({ z: d.x + d.y, f: () => desenharMorador(d, tr) });
  for (const m of ilha.mobs) if (!m.morto && dentro(m.x, m.y)) lista.push({ z: m.x + m.y, f: () => desenharMob(m, tr) });
  lista.push({ z: P.x + P.y, f: () => desenharJogador(tr) });
  if (petAtual() && petEnt && petEnt.ilha === ilha) lista.push({ z: petEnt.x + petEnt.y - 0.01, f: () => desenharPet(petEnt, P.petAtivo, petAtual().nv, tr) });
  for (const id in rede.jogadores) {
    const r = rede.jogadores[id];
    if (r.i === ilha.idx && r.x != null && dentro(r.x, r.y)) lista.push({ z: r.x + r.y, f: () => desenharJogador(tr, r) });
    if (r.i === ilha.idx && r.pet && dentro(r.pet.x, r.pet.y)) lista.push({ z: r.pet.x + r.pet.y, f: () => desenharPet(r.pet, r.pet.id, r.pet.nv, tr, r) });
  }
  lista.sort((a, b) => a.z - b.z);
  for (const it of lista) it.f();
  // prédio selecionado: destaque e aviso para tocar de novo
  if (predioSel) {
    const q = iso(predioSel.p.x + 0.5, predioSel.p.y + 0.5), pu = 1 + Math.sin(tr / 160) * 0.08;
    ctx.strokeStyle = `rgba(253,224,71,${(0.6 + Math.sin(tr / 160) * 0.3).toFixed(3)})`; ctx.lineWidth = 3; ctx.setLineDash([8, 5]);
    ctx.beginPath(); ctx.ellipse(q.x, q.y + 4, 36 * pu, 18 * pu, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = `400 16px ${FONTE}`; ctx.textAlign = 'center';
    const txt = '👆 Toque de novo para abrir', w = ctx.measureText(txt).width + 16;
    ctx.fillStyle = 'rgba(60,28,140,.94)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(q.x - w / 2, q.y + 26, w, 20, 4) : ctx.rect(q.x - w / 2, q.y + 26, w, 20); ctx.fill();
    ctx.strokeStyle = '#c79bff'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillText(txt, q.x, q.y + 40);
  }

  // projéteis
  for (const p of projeteis) {
    const s = iso(p.x, p.y);
    if (p.rastro) for (let k = 0; k < p.rastro.length; k++) {
      const q = iso(p.rastro[k][0], p.rastro[k][1]), f = (k + 1) / p.rastro.length;
      if (p.tipo === 'magia') { ctx.fillStyle = `rgba(${p.cor || '196,181,253'},${(0.35 * f).toFixed(3)})`; cubinho(q.x, q.y - 18, 2 + 5 * f); }
      else { ctx.fillStyle = `rgba(255,255,255,${(0.3 * f).toFixed(3)})`; ctx.fillRect(q.x - 1, q.y - 17, 2, 2); }
    }
    if (p.tipo === 'magia') {
      ctx.fillStyle = `rgba(${p.cor || '196,181,253'},.5)`; cubinho(s.x, s.y - 18, 10);
      ctx.fillStyle = '#f5f3ff'; cubinho(s.x, s.y - 18, 5.5);
    } else {
      const t = iso(p.alvo.x, p.alvo.y), an = Math.atan2(t.y - s.y, t.x - s.x);
      ctx.save(); ctx.translate(s.x, s.y - 16); ctx.rotate(an);
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(8, 0); ctx.stroke();
      ctx.fillStyle = '#e5e7eb'; ctx.beginPath(); ctx.moveTo(8, -3); ctx.lineTo(13, 0); ctx.lineTo(8, 3); ctx.fill();
      ctx.restore();
    }
  }
  // folhas
  for (const p of particulas) if (p.tipo === 'folha') {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.f);
    ctx.globalAlpha = Math.min(1, p.t / 2);
    ctx.fillStyle = p.cor; ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // ----- iluminação: escurece o céu e acende as luzes -----
  const ceu = corCeu();
  if (ceu[3] > 0.01) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    const mix = (c) => Math.round(255 - (255 - c) * ceu[3] * 1.12);
    ctx.fillStyle = `rgb(${mix(ceu[0])},${mix(ceu[1])},${mix(ceu[2])})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'screen';
    mundo();
    const luz = (x, y, r, cor, forca) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${cor},${(forca * escuridao).toFixed(3)})`); g.addColorStop(1, `rgba(${cor},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    };
    const fl = 1 + Math.sin(tr / 90) * 0.05 + Math.sin(tr / 37) * 0.04;
    for (const d of ilha.decor || []) { const p = iso(d.x + 0.5, d.y + 0.5); luz(p.x, p.y - 42, 90, '180,130,255', 0.4); }
    for (const pr of ilha.predios) {
      const p = iso(pr.x + 0.5, pr.y + 0.5);
      if (pr.tipo === 'fogueira') luz(p.x, p.y - 10, 140 * fl, '255,140,50', 0.5);
      if (pr.tipo === 'forja') luz(p.x - 10, p.y - 8, 70 * fl, '255,130,40', 0.35);
      if (pr.tipo === 'mercador') luz(p.x, p.y - 10, 60, '255,190,110', 0.22);
    }
    for (const o of ilha.recursos) if (o.forma === 'cristal' && o.cargas > 0) { const p = iso(o.x + 0.5, o.y + 0.5); luz(p.x, p.y - 14, 70, '94,234,212', 0.6); }
    for (const e of ilha.enfeites || []) if (e.tipo === 'cristal') { const p = iso(e.x, e.y); if (visivel(p.x, p.y)) luz(p.x, p.y - 10, 56, '160,90,255', 0.5); }
    if (evento) { const p = iso(evento.x, evento.y); luz(p.x, p.y, 160, '94,234,212', 0.45); }
    const pj = iso(P.x, P.y); luz(pj.x, pj.y - 16, 110, '255,225,180', 0.16);
    for (const id in rede.jogadores) { const r = rede.jogadores[id]; if (r.i === ilha.idx && r.x != null) { const q = iso(r.x, r.y); luz(q.x, q.y - 16, 90, '255,225,180', 0.12); } }
    for (const p of projeteis) { const s = iso(p.x, p.y); luz(s.x, s.y - 18, 40, p.tipo === 'magia' ? p.cor || '196,181,253' : '255,240,200', 0.6); }
    for (const p of particulas) if (p.tipo === 'vagalume') {
      const pis = 0.5 + 0.5 * Math.sin(p.f * 3);
      luz(p.x, p.y, 12, '220,255,140', 0.55 * pis * Math.min(1, p.t));
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  mundo();
  // vaga-lumes (ponto central) e faíscas
  for (const p of particulas) {
    if (p.tipo === 'vagalume' && escuridao > 0.3) {
      ctx.fillStyle = `rgba(236,252,170,${((0.5 + 0.5 * Math.sin(p.f * 3)) * Math.min(1, p.t)).toFixed(3)})`;
      cubinho(p.x, p.y, 1.6);
    } else if (p.tipo === 'faisca') {
      ctx.fillStyle = `rgba(255,200,90,${p.t.toFixed(3)})`; ctx.fillRect(p.x, p.y, 2, 2);
    } else if (p.tipo === 'brilho') {
      ctx.fillStyle = `rgba(253,224,71,${(p.t / p.t0).toFixed(3)})`;
      cubinho(p.x, p.y, 2.2);
    } else desenharParticulaCombate(p);
  }
  // textos flutuantes
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (const t of textos) {
    const p = iso(t.x, t.y);
    ctx.globalAlpha = Math.min(1, t.t * 2);
    const pop = 1 + Math.max(0, t.t - 0.8) * 2.5;
    ctx.font = `400 ${Math.round(20 * t.esc * pop)}px ${FONTE}`;
    ctx.strokeStyle = 'rgba(7,14,34,.95)'; ctx.lineWidth = 3.5; ctx.strokeText(t.txt, p.x, p.y - 36 + t.dy);
    ctx.fillStyle = t.cor; ctx.fillText(t.txt, p.x, p.y - 36 + t.dy);
    if (t.icone) { const l = 26 * t.esc * pop; ctx.drawImage(t.icone.cv, p.x + ctx.measureText(t.txt).width / 2 + 2, p.y - 42 + t.dy - l / 2, l, l); }
  }
  ctx.globalAlpha = 1;
  desenharSetaTutorial(tr);

  // vinheta suave nas bordas
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
  v.addColorStop(0, 'rgba(8,6,40,0)'); v.addColorStop(1, 'rgba(8,6,40,0.5)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  desenharDirecional();
}

function sombra(x, y, r) { ctx.fillStyle = 'rgba(6,10,34,.32)'; ctx.beginPath(); ctx.ellipse(x, y, r, r / 2, 0, 0, Math.PI * 2); ctx.fill(); }
function rotulo(txt, x, y) {
  ctx.font = `400 15px ${FONTE}`; ctx.textAlign = 'center';
  const w = ctx.measureText(txt).width + 12;
  ctx.fillStyle = 'rgba(7,20,38,.82)';
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - 12, w, 16, 3) : ctx.rect(x - w / 2, y - 12, w, 16); ctx.fill();
  ctx.fillStyle = '#f2f5ff'; ctx.fillText(txt, x, y);
}

// ---------------------------------------------------------------------
//  Recursos
// ---------------------------------------------------------------------
function desenharRecurso(o, tr) {
  const d = RECURSOS[o.rid], p = iso(o.x + 0.5, o.y + 0.5);
  const sel = P.alvo && P.alvo.o === o;
  const vibra = sel && P.coleta ? Math.sin(tr / 45) * 0.8 : 0;
  if (d.forma === 'arvore') {
    const s = spriteArvore(o.rid, o.var, d.cor, o.cargas > 0);
    porVox(s, p.x + vibra, p.y, 1, 1, o.cargas > 0 ? Math.sin(tr / 1100 + o.var * 6) * 0.02 : 0);
  } else if (d.forma === 'rocha') {
    porVox(spriteRocha(o.rid, o.var, o.cargas > 0), p.x + vibra, p.y);
    if (o.cargas > 0 && Math.sin(tr / 500 + o.var * 20) > 0.93) cintilar(p.x + 6 - o.var * 14, p.y - 18, 4);
  } else if (d.forma === 'cristal') {
    if (o.cargas <= 0) return;
    brilhoChao(p.x, p.y, 46, '94,234,212', 0.4 + Math.sin(tr / 400) * 0.1);
    porVox(spriteCristal('aurora', o.var), p.x + vibra, p.y);
    if (Math.sin(tr / 300 + o.var * 20) > 0.8) cintilar(p.x, p.y - 34, 5);
  } else if (d.forma === 'pesca') {
    const y = p.y + 8; // a água fica abaixo do nível da ilha
    for (let k = 0; k < 3; k++) {
      const f = ((tr / 1500 + k / 3 + o.var) % 1), r = 5 + Math.round(f * 5) * 3.6;
      ctx.strokeStyle = `rgba(220,250,255,${(0.8 * (1 - f)).toFixed(3)})`; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(p.x, y - r / 2); ctx.lineTo(p.x + r, y); ctx.lineTo(p.x, y + r / 2); ctx.lineTo(p.x - r, y); ctx.closePath(); ctx.stroke();
    }
    const fx = p.x + Math.sin(tr / 600 + o.var * 9) * 7;
    ctx.fillStyle = 'rgba(8,20,50,.55)'; ctx.fillRect(fx - 6, y, 10, 4); ctx.fillRect(fx + 4, y - 1, 3, 6);
    const ciclo = (tr / 1000 + o.var * 7) % 4;
    if (ciclo < 0.5) { // peixinho pulando
      const k = ciclo / 0.5, py = y - Math.sin(k * Math.PI) * 18, px = p.x - 6 + k * 14;
      ctx.fillStyle = '#ffb23a'; ctx.fillRect(px - 4, py - 2, 8, 5); ctx.fillStyle = '#ffe07a'; ctx.fillRect(px - 7, py - 3, 3, 7); ctx.fillStyle = '#10142c'; ctx.fillRect(px + 2, py - 1, 1.5, 1.5);
    }
  }
  if (sel && P.coleta) barraBloco(p.x, p.y - (d.forma === 'arvore' ? 70 : 46), 40, P.coleta.p, '#7ee6f2');
}
// barra de vida ou progresso com moldura azul-noite
function barraBloco(x, y, w, f, cor) {
  ctx.fillStyle = '#071426'; ctx.fillRect(x - w / 2 - 2, y - 2, w + 4, 8);
  ctx.fillStyle = '#26345c'; ctx.fillRect(x - w / 2, y, w, 4);
  ctx.fillStyle = cor; ctx.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, f)), 4);
  ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, f)), 1.3);
}
function cintilar(x, y, r) { ctx.fillStyle = '#fff'; ctx.fillRect(x - r, y - 0.8, r * 2, 1.6); ctx.fillRect(x - 0.8, y - r, 1.6, r * 2); }
function brilhoChao(x, y, r, cor, forca) {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${cor},${forca.toFixed(3)})`); g.addColorStop(1, `rgba(${cor},0)`);
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.5); ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
}
function desenharIlhota(e, p, tr) {
  const alt = 34 + Math.sin(tr / 1600 + e.f) * 5;
  ctx.fillStyle = 'rgba(4,8,30,.28)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 38, 19, 0, 0, Math.PI * 2); ctx.fill();
  porVox(spriteIlhota(e.n, ilha.def.cores, ilha.def.cores.agua[0] > 150), p.x, p.y - alt);
}
// enfeites do chão (não bloqueiam)
function desenharEnfeite(e, tr) {
  const p = iso(e.x, e.y);
  if (e.tipo === 'cristal') {
    brilhoChao(p.x, p.y, 34, '160,90,255', 0.34 + Math.sin(tr / 700 + e.v * 9) * 0.1);
    porVox(spriteCristal('violeta', e.v), p.x, p.y);
    if (Math.sin(tr / 600 + e.v * 30) > 0.94) cintilar(p.x, p.y - 22, 3.5);
    return;
  }
  const s = spriteEnfeite(e, ilha.def.cores, !!ilha.def.abismo);
  porVox(s, p.x, p.y, 1, 1, e.tipo === 'capim' ? Math.sin(tr / 700 + e.v * 9) * 0.12 : 0);
}
// partícula em losango, como a face de um bloco visto de cima
function cubinho(x, y, r) { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y - r * 0.4); ctx.lineTo(x + r, y + r * 0.6); ctx.lineTo(x, y + r * 1.1); ctx.lineTo(x - r, y + r * 0.6); ctx.lineTo(x - r, y - r * 0.4); ctx.fill(); }
function desenharParticulaCombate(p) {
  const f = Math.max(0, Math.min(1, p.t / p.t0));
  if (p.atraso > 0) return;
  if (p.tipo === 'linha') {
    ctx.strokeStyle = `rgba(${p.cor},${(f * 0.8).toFixed(3)})`; ctx.lineWidth = p.larg * f; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x2, p.y2); ctx.stroke(); ctx.lineCap = 'butt'; return;
  }
  if (p.tipo === 'relampago') {
    for (const [cor, w] of [['147,197,253', 6], ['255,255,255', 2]]) {
      ctx.strokeStyle = `rgba(${cor},${f.toFixed(3)})`; ctx.lineWidth = w; ctx.beginPath();
      for (let k = 0; k < p.pts.length - 1; k++) {
        const [a, b] = p.pts[k], [c, d] = p.pts[k + 1];
        if (k === 0) ctx.moveTo(a, b);
        for (let s = 1; s <= 4; s++) ctx.lineTo(a + (c - a) * s / 4 + (s < 4 ? (Math.random() - 0.5) * 12 : 0), b + (d - b) * s / 4 + (s < 4 ? (Math.random() - 0.5) * 12 : 0));
      }
      ctx.stroke();
    }
    return;
  }
  if (p.tipo === 'neve') { ctx.fillStyle = `rgba(255,255,255,${f.toFixed(3)})`; cubinho(p.x, p.y, 1.8); return; }
  if (p.tipo === 'golpe') {
    ctx.strokeStyle = `rgba(${p.cor},${f.toFixed(3)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); ctx.stroke();
  } else if (p.tipo === 'anel') {
    ctx.strokeStyle = `rgba(${p.cor},${(f * 0.9).toFixed(3)})`; ctx.lineWidth = 3 * f;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * (1.4 - f), p.r * (1.4 - f) * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (p.tipo === 'fumaca') {
    ctx.fillStyle = `rgba(226,220,214,${(f * 0.7).toFixed(3)})`;
    cubinho(p.x, p.y, p.r * (1.4 - f * 0.6));
  } else if (p.tipo === 'lasca') {
    ctx.globalAlpha = f; ctx.fillStyle = p.cor; ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); ctx.globalAlpha = 1;
  } else if (p.tipo === 'corte') {
    const a = p.a + (1 - f) * 5;
    ctx.strokeStyle = `rgba(241,245,249,${f.toFixed(3)})`; ctx.lineWidth = 4 * f + 1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.5, 0, a, a + 2.2); ctx.stroke(); ctx.lineCap = 'butt';
  } else if (p.tipo === 'meteoro') {
    ctx.fillStyle = 'rgba(251,146,60,.5)'; cubinho(p.x, p.y, 15);
    ctx.fillStyle = '#fde68a'; cubinho(p.x, p.y, 8);
    ctx.strokeStyle = 'rgba(251,146,60,.6)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 30, p.y - 90); ctx.stroke();
  } else if (p.tipo === 'fogo') {
    ctx.fillStyle = `rgba(${f > 0.5 ? '253,186,116' : '239,68,68'},${f.toFixed(3)})`;
    cubinho(p.x, p.y, p.r * (0.4 + f * 0.5));
  } else if (p.tipo === 'chuva') {
    if (p.atraso > 0) return;
    ctx.strokeStyle = 'rgba(254,243,199,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 5, p.y - 16); ctx.stroke();
    if (p.t < 0.05) particulas.push({ tipo: 'anel', x: p.x, y: p.y, vx: 0, vy: 0, t: 0.2, t0: 0.2, r: 8, cor: '134,239,172' });
  }
}
function sombraCor(hex, f) {
  const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * f))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// ---------------------------------------------------------------------
//  Prédios e decoração
// ---------------------------------------------------------------------
function desenharPredio(pr, tr) {
  const p = iso(pr.x + 0.5, pr.y + 0.5);
  if (pr.tipo === 'npc') { desenharNpc(pr, tr); return; }
  if (pr.tipo === 'portal' || (pr.tipo === 'barco' && ilha.def.abismo)) { desenharPortal(p, tr); return; }
  if (pr.tipo === 'barco') {
    const b = Math.sin(tr / 700) * 2 + 10;
    p.x += 34; p.y += 10; // ancorado ao lado da doca, sem cobrir quem chega
    ctx.fillStyle = 'rgba(4,8,30,.3)'; ctx.beginPath(); ctx.ellipse(p.x + 4, p.y + 14, 40, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(p.x, p.y + b); ctx.rotate(Math.sin(tr / 900) * 0.025); porVox(spritePredio('barco'), 0, 0); ctx.restore();
    rotulo('⛵ Barco', p.x, p.y - 92);
    return;
  }
  if (pr.tipo === 'casa' || pr.tipo === 'fonte') {
    sombra(p.x, p.y + 4, pr.tipo === 'casa' ? 40 : 30);
    porVox(spritePredio(pr.tipo + (pr.v || '')), p.x, p.y + 4);
    if (pr.tipo === 'fonte') for (let k = 0; k < 10; k++) { // jatos de água
      const f = (tr / 900 + k / 10) % 1, a = k * 2.4, d = f * 17;
      ctx.fillStyle = `rgba(190,240,255,${(0.9 * (1 - f)).toFixed(3)})`; cubinho(p.x + Math.cos(a) * d, p.y - 42 + f * f * 34 - Math.sin(f * 3.14) * 10 + Math.sin(a) * d * 0.5, 2.4);
    }
    return;
  }
  if (pr.tipo === 'bau') {
    sombra(p.x, p.y, 20); porVox(spritePredio('bau'), p.x, p.y); rotulo('📦 Baú', p.x, p.y - 34);
    return;
  }
  if (pr.tipo === 'fogueira') {
    brilhoChao(p.x, p.y, 60, '255,150,60', 0.4 + Math.sin(tr / 110) * 0.06);
    porVox(spritePredio('fogueira'), p.x, p.y);
    porVox(spriteChama(Math.floor(tr / 110) % 4), p.x, p.y - 4);
    rotulo('🔥 Fogueira', p.x, p.y - 50);
    return;
  }
  sombra(p.x, p.y + 4, 40);
  porVox(spritePredio(pr.tipo), p.x, p.y + 4);
  if (pr.tipo === 'forja') {
    brilhoChao(p.x - 22, p.y + 14, 26, '255,140,50', 0.45 + Math.sin(tr / 110) * 0.1);
    for (let k = 0; k < 4; k++) { // fumaça em cubinhos
      const f = (tr / 1900 + k / 4) % 1, r = 3 + f * 6;
      ctx.fillStyle = `rgba(200,205,235,${(0.5 * (1 - f)).toFixed(3)})`;
      ctx.fillRect(p.x - 2 + f * 12 + Math.sin(f * 6 + k) * 3 - r, p.y - 84 - f * 34 - r, r * 2, r * 2);
    }
    rotulo('🔨 Forja', p.x, p.y - 92);
  } else rotulo('💰 Mercador', p.x, p.y - 66);
}

// moradores da cidade: enfeite, com uma fala de vez em quando
const FALAS_CIDADE = ['Bem-vindo a Solara!', 'Que dia lindo!', 'Cuidado com as harpias.', 'O Serafim já foi nosso guardião...', 'Os colossos eram estátuas.', 'Quer um dourado fresco?', 'Você veio do mar?', 'Belo pet!'];
function desenharMorador(d, tr) {
  const falas = ilha.def.falas || FALAS_CIDADE, p = iso(d.x, d.y), t = tr / 1000 + d.n * 3.7, c = t % 17;
  sombra(p.x, p.y, 12);
  porVox(spriteNpc(MORADORES[d.n], t % 4.1 < 0.12), p.x, p.y, 0.92, 0.92 + Math.sin(t * 2) * 0.01);
  if (c < 4) balao(p.x, p.y - 64, falas[(Math.floor(t / 17) * 3 + d.n) % falas.length], Math.min(1, c * 3, (4 - c) * 2));
}
function desenharLampiao(d, tr) {
  const p = iso(d.x + 0.5, d.y + 0.5);
  brilhoChao(p.x, p.y, 34, '190,140,255', 0.22 + escuridao * 0.25 + Math.sin(tr / 300 + d.x) * 0.04);
  porVox(spritePredio('lampiao'), p.x, p.y);
}

// ---------------------------------------------------------------------
//  Personagens e monstros (modelos de blocos em voxel.js)
// ---------------------------------------------------------------------
function desenharMob(m, tr) {
  const p = iso(m.x, m.y), esc = m.d.escala || 1;
  const q = olharDe(m, m.estado === 'caçando' && m.alvoId === meuId() ? P : null);
  if (m.chefe || ilha.def.abismo) {
    const pu = 0.6 + Math.sin(tr / 250) * 0.25, c = m.d.evento ? '94,234,212' : ilha.def.abismo && !m.chefe ? '167,139,250' : '239,68,68';
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 26 * esc);
    g.addColorStop(0, `rgba(${c},${(0.45 * pu).toFixed(3)})`); g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, p.y, 26 * esc, 13 * esc, 0, 0, Math.PI * 2); ctx.fill();
  }
  sombra(p.x, p.y, 12 * esc);
  const sq = m.flash > 0 ? 1 + m.flash * 1.2 : 1, atq = m.animAtq > 0.02;
  // andando troca as pernas de lugar; parado só respira
  const o = olhares.get(m), anda = o.t && tr - o.t < 160;
  const passo = m.d.voa ? Math.round(Math.sin(m.fase * 1.2) * 2) : anda && m.d.forma !== 'gosma' ? Math.round(Math.sin(m.fase * 1.6) * 2) : 0;
  let s = spriteMob(m, passo, atq && m.d.forma !== 'gosma', q);
  if (m.flash > 0) s = tingirVox(s, '#ffffff', 0.75);
  else if (m.congelado > 0) s = tingirVox(s, '#9fd8ff', 0.6);
  else if (m.lento > 0) s = tingirVox(s, '#7aa8ff', 0.35);
  const gosma = m.d.forma === 'gosma', ach = gosma ? 1 + Math.sin(m.fase * 1.5) * 0.1 : 1 + Math.sin(m.fase * 0.5) * 0.015;
  const salto = m.d.voa ? 10 + Math.sin(tr / 350 + m.uid) * 3 : gosma && anda ? Math.max(0, Math.sin(m.fase * 1.5)) * 5 : 0;
  if (gosma) ctx.globalAlpha = 0.86; // gelatina deixa ver o chão
  porVox(s, p.x, p.y - salto, sq / (gosma ? ach : 1), ach / sq);
  ctx.globalAlpha = 1;
  const topo = p.y - ({ golem: 52, humano: 52, gosma: 34, lobo: 38, aranha: 36, carang: 36, harpia: 52, serafim: 72, fungo: 44, planta: 50, serpente: 50, escorpiao: 44, espectro: 58, elemental: 50, dragao: 64 }[m.d.forma] || 36) * (esc > 1 ? esc * 0.85 : 1) - 4;
  if (m.hp < m.hpMax || m.chefe || (P.alvo && P.alvo.m === m)) barraBloco(p.x, topo - 6, 34 * Math.min(esc, 1.8), m.hp / m.hpMax, m.chefe ? '#c04dff' : '#ff4a6a');
  if (m.chefe) rotulo(`${m.d.nome} · Nv ${m.d.nv}`, p.x, topo - 11);
  if (m.atordoado > 0 && !(m.congelado > 0)) { ctx.font = '12px system-ui'; ctx.textAlign = 'center'; for (let k = 0; k < 3; k++) { const a = tr / 200 + k * 2.1; ctx.fillText('⭐', p.x + Math.cos(a) * 12, topo - 2 + Math.sin(a) * 4); } }
  else if (resisteAtordoar(m)) { ctx.fillStyle = '#fff'; ctx.font = '11px system-ui'; ctx.textAlign = 'center'; ctx.fillText('🛡️', p.x + 17 * Math.min(esc, 1.8) + 9, topo); } // resistindo a atordoamentos
  if (m.marca > 0) { const y = topo - (m.chefe ? 32 : 16) + Math.sin(tr / 200) * 2; ctx.fillStyle = '#ff4a5e'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x - 7, y - 10); ctx.lineTo(p.x + 7, y - 10); ctx.lineTo(p.x, y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (P.alvo && P.alvo.m === m) {
    ctx.strokeStyle = `rgba(253,224,71,${0.7 + Math.sin(tr / 150) * 0.3})`; ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.ellipse(p.x, p.y, 16 * esc, 8 * esc, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
}

// resumo do equipamento para desenhar o boneco (também vai pela rede)
const COR_TIER = { 1: '#c2763a', 2: '#a8b3c4', 3: '#3b3550', 4: '#f2d27a' };
function visualEquip(p = P) {
  const e = p.equip || {}, q = (s) => e[s] ? { t: e[s].tier, r: e[s].raridade, c: corItem(e[s]) } : null;
  return { e: q('elmo'), a: q('arma'), p: q('peito'), l: q('luvas'), b: q('botas'), cj: SLOTS.filter((s) => e[s] && e[s].conjunto).length };
}
function desenharJogador(tr, r) {
  const j = r || P;
  const p = iso(j.x, j.y), cls = CLASSES[j.classe];
  const andando = r ? r.andando : jogadorAndando();
  const t = tr / 1000;
  const pulo = andando ? Math.abs(Math.sin(j.anda || 0)) * 3 : 0;
  const resp = andando ? 0 : Math.sin(t * 2.2) * 0.7;
  const pisca = (t % 3.8) < 0.12;
  const tremor = j.tremor ? (Math.random() - 0.5) * 3 : 0;
  const atq = j.animAtq > 0.02, pescando = !r && P.coleta;
  const eq = r ? (r.eq || {}) : visualEquip();
  const alvoOlhar = !r && !andando && P.alvo ? (P.alvo.m || (P.alvo.o && { x: P.alvo.o.x + 0.5, y: P.alvo.o.y + 0.5 })) : null;
  const q = olharDe(j, alvoOlhar);
  // aura do Conjunto da Aurora
  if (eq.cj >= 2) {
    const pu = 0.5 + Math.sin(t * 3) * 0.2;
    ctx.strokeStyle = `rgba(94,234,212,${(0.35 + 0.1 * eq.cj / 7) * pu * 2})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 16 + eq.cj, 8 + eq.cj / 2, 0, 0, Math.PI * 2); ctx.stroke();
    if (Math.random() < 0.08 * eq.cj / 2) particulas.push({ tipo: 'brilho', x: p.x + (Math.random() - 0.5) * 24, y: p.y - Math.random() * 30, vx: 0, vy: -30, t: 0.8, t0: 0.8 });
  }
  sombra(p.x, p.y, 13);
  if (!r) { // arcos no chão: vida (verde) e recarga da habilidade (azul)
    const arco = (de, ate, cor, l) => { ctx.strokeStyle = cor; ctx.lineWidth = l; ctx.beginPath(); ctx.ellipse(p.x, p.y, 25, 12.5, 0, de, ate, ate < de); ctx.stroke(); };
    const h0 = habsClasse()[0], pr = 1 - Math.min(1, cdDe(h0) / (h0.cd * ATR.cdHab)), vd = Math.max(0, P.hp / ATR.vidaMax), A = Math.PI;
    arco(A * 0.56, A * 1.02, 'rgba(7,20,38,.75)', 5); arco(A * 0.44, -A * 0.02, 'rgba(7,20,38,.75)', 5);
    if (vd > 0) arco(A * 0.56, A * (0.56 + 0.46 * vd), vd > 0.35 ? '#5cf06a' : '#ff4a5e', 3);
    if (pr > 0) arco(A * 0.44, A * (0.44 - 0.46 * pr), '#4aa8ff', 3);
  }
  // ao coletar, o golpe se repete
  const golpe = atq || (pescando && P.coleta.o.forma !== 'pesca' && Math.sin(t * 9) > 0.2);
  const passo = andando ? Math.round(Math.sin(j.anda || 0) * 2) : 0;
  porVox(spriteJogador(j.classe, passo, golpe, pisca && !golpe && !passo, eq, q), p.x + tremor, p.y - pulo, 1, 1 + resp * 0.012);
  if (!r && P.animAtq) P.animAtq = Math.max(0, P.animAtq - 1 / 60);
  // nome
  ctx.font = `400 16px ${FONTE}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(7,14,34,.95)'; ctx.lineWidth = 3; ctx.strokeText(j.nome, p.x, p.y - (j.classe === 'mago' ? 74 : 60) - pulo);
  ctx.fillStyle = '#f2f5ff'; ctx.fillText(j.nome, p.x, p.y - (j.classe === 'mago' ? 74 : 60) - pulo);
  if (r) { // barra de vida dos companheiros
    const w = 30, f = Math.max(0, Math.min(1, r.h / (r.hm || 1)));
    ctx.fillStyle = 'rgba(30,20,15,.8)'; ctx.fillRect(p.x - w / 2 - 1, p.y - (j.classe === 'mago' ? 71 : 57) - pulo, w + 2, 5);
    ctx.fillStyle = '#4ade80'; ctx.fillRect(p.x - w / 2, p.y - (j.classe === 'mago' ? 70 : 56) - pulo, w * f, 3);
  }
  if (!r && P.escudo > 0) {
    ctx.strokeStyle = `rgba(196,181,253,${0.6 + Math.sin(t * 5) * 0.2})`; ctx.fillStyle = 'rgba(167,139,250,0.15)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 23, 24, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  if (!r && P.bencao > 0) { brilhoChao(p.x, p.y, 34, '255,226,130', 0.45 + Math.sin(t * 5) * 0.1); if (Math.random() < 0.15) particulas.push({ tipo: 'brilho', x: p.x + (Math.random() - 0.5) * 24, y: p.y - Math.random() * 20, vx: 0, vy: -30, t: 0.8, t0: 0.8 }); }
  if (!r && P.buffGrito > 0) {
    ctx.strokeStyle = `rgba(248,113,113,${0.5 + Math.sin(t * 8) * 0.25})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 18, 9, 0, 0, Math.PI * 2); ctx.stroke();
    if (Math.random() < 0.3) particulas.push({ tipo: 'fogo', x: p.x + (Math.random() - 0.5) * 20, y: p.y - Math.random() * 10, vx: 0, vy: -40, t: 0.4, t0: 0.4, r: 3 });
  }
  if (!r) desenharAuras(p, t);
  if (j.fala && j.falaT > 0) balao(p.x, p.y - 90 - pulo, j.fala, Math.min(1, j.falaT));
  // barra de coleta acima do jogador quando pescando
  if (!r && P.coleta && P.coleta.o.forma === 'pesca') {
    ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1;
    const o = iso(P.coleta.o.x + 0.5, P.coleta.o.y + 0.5);
    ctx.beginPath(); ctx.moveTo(p.x + 10 * (j.dir || 1), p.y - 30); ctx.quadraticCurveTo((p.x + o.x) / 2, p.y - 40, o.x, o.y + 8); ctx.stroke();
  }
}

function balao(x, y, txt, alfa) {
  ctx.save(); ctx.globalAlpha = alfa;
  ctx.font = `400 15px ${FONTE}`; ctx.textAlign = 'center';
  const w = Math.min(170, ctx.measureText(txt).width + 14);
  ctx.fillStyle = '#f2f5ff'; ctx.strokeStyle = '#5a4bd0'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - 16, w, 20, 8) : ctx.rect(x - w / 2, y - 16, w, 20);
  ctx.moveTo(x - 4, y + 4); ctx.lineTo(x, y + 9); ctx.lineTo(x + 4, y + 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0b1430'; ctx.fillText(txt.length > 28 ? txt.slice(0, 27) + '…' : txt, x, y - 2);
  ctx.restore();
}
