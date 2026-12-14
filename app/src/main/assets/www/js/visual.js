'use strict';
// =====================================================================
//  Visual: desenho do mundo, ciclo de dia e noite, luzes e partículas
// =====================================================================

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
  if (P.caminho && P.caminho.length && acumPoeira > 0.16) {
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
  for (const z of ilha.zonas || []) {
    const c = iso(z.x, z.y), rr = z.r * TW / 2;
    for (let k = 0; k < 3; k++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * rr;
      particulas.push({ tipo: 'neve', x: c.x + Math.cos(a) * d + 15, y: c.y + Math.sin(a) * d * 0.5 - 60, vx: -25, vy: 100, t: 0.6, t0: 0.6 });
    }
  }
}

// ---------------------------------------------------------------------
//  Desenho principal
// ---------------------------------------------------------------------
const CONTORNO = 'rgba(52,34,26,0.85)';
function contornar(w) { ctx.strokeStyle = CONTORNO; ctx.lineWidth = w || 2; ctx.stroke(); }

function desenhar(tr) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const ag = ilha.def.cores.agua;
  ctx.fillStyle = `rgb(${ag[0] * 0.72 | 0},${ag[1] * 0.72 | 0},${ag[2] * 0.72 | 0})`;
  ctx.fillRect(0, 0, W, H);
  const ax = abalo ? (Math.random() - 0.5) * abalo : 0, ay = abalo ? (Math.random() - 0.5) * abalo : 0;
  const mundo = () => ctx.setTransform(DPR * Z, 0, 0, DPR * Z, DPR * (W / 2 - cam.x * Z + ax), DPR * (H / 2 - cam.y * Z + ay));
  mundo();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(ilha.chao.cv, -ilha.chao.ox, 0);

  const vis = { x0: cam.x - W / 2 / Z - 50, x1: cam.x + W / 2 / Z + 50, y0: cam.y - H / 2 / Z - 70, y1: cam.y + H / 2 / Z + 70 };
  const visivel = (x, y) => x > vis.x0 && x < vis.x1 && y > vis.y0 && y < vis.y1;

  // espuma na praia
  ctx.lineWidth = 2;
  for (const c of ilha.costa) {
    const p = iso(c.x, c.y);
    if (!visivel(p.x, p.y)) continue;
    const a = 0.16 + 0.14 * Math.sin(tr / 650 + c.f), e = 0.78 + 0.08 * Math.sin(tr / 900 + c.f);
    ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.moveTo(p.x, p.y + TH / 2 * (1 - e)); ctx.lineTo(p.x + TW / 2 * e, p.y + TH / 2); ctx.lineTo(p.x, p.y + TH / 2 * (1 + e)); ctx.lineTo(p.x - TW / 2 * e, p.y + TH / 2); ctx.closePath(); ctx.stroke();
  }
  // brilhos na água
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
  for (let k = 0; k < 22; k++) {
    const sx = vis.x0 + ((k * 137 + tr * 0.008) % (vis.x1 - vis.x0)), sy = vis.y0 + ((k * 89) % (vis.y1 - vis.y0));
    const t = deIso(sx, sy);
    if (ilha.terra(Math.floor(t.x), Math.floor(t.y))) continue;
    const l = 6 + Math.sin(tr / 500 + k) * 4;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + l, sy); ctx.stroke();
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
  // zonas (nevasca) no chão
  for (const z of ilha.zonas || []) {
    const c = iso(z.x, z.y), rr = z.r * TW / 2, a = Math.min(1, z.t) * (0.35 + Math.sin(tr / 150) * 0.05);
    ctx.fillStyle = `rgba(191,219,254,${a.toFixed(3)})`; ctx.beginPath(); ctx.ellipse(c.x, c.y, rr, rr / 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${(a * 1.5).toFixed(3)})`; ctx.lineWidth = 2; ctx.stroke();
  }
  // efeitos de habilidade no chão
  for (const e of ilha.efeitos) {
    const p = iso(e.x, e.y), r = e.r * TW / 2 * 1.1;
    const cor = e.tipo === 'mago' ? '251,146,60' : e.tipo === 'arqueiro' ? '134,239,172' : '226,232,240';
    ctx.fillStyle = `rgba(${cor},${(e.t * 0.7).toFixed(3)})`;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r / 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${e.t.toFixed(3)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * (1.2 - e.t * 0.4), r / 2 * (1.2 - e.t * 0.4), 0, 0, Math.PI * 2); ctx.stroke();
  }
  // poeira (fica no chão, atrás dos personagens)
  for (const p of particulas) if (p.tipo === 'poeira') {
    ctx.fillStyle = `rgba(230,215,180,${(p.t / p.t0 * 0.5).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3 + (1 - p.t / p.t0) * 4, 0, Math.PI * 2); ctx.fill();
  }

  // objetos ordenados por profundidade
  const lista = [];
  const dentro = (x, y) => { const p = iso(x, y); return visivel(p.x, p.y + 30); };
  for (const o of ilha.recursos) if (dentro(o.x + 0.5, o.y + 0.5)) lista.push({ z: o.x + o.y + 1, f: () => desenharRecurso(o, tr) });
  for (const pr of ilha.predios) if (dentro(pr.x + 0.5, pr.y + 0.5)) lista.push({ z: pr.x + pr.y + 1, f: () => desenharPredio(pr, tr) });
  for (const e of ilha.enfeites || []) if (dentro(e.x, e.y)) lista.push({ z: e.x + e.y - 0.2, f: () => desenharEnfeite(e, tr) });
  for (const d of ilha.decor || []) if (dentro(d.x + 0.5, d.y + 0.5)) lista.push({ z: d.x + d.y + 1, f: () => desenharLampiao(d, tr) });
  for (const m of ilha.mobs) if (!m.morto && dentro(m.x, m.y)) lista.push({ z: m.x + m.y, f: () => desenharMob(m, tr) });
  lista.push({ z: P.x + P.y, f: () => desenharJogador(tr) });
  for (const id in rede.jogadores) {
    const r = rede.jogadores[id];
    if (r.i === ilha.idx && r.x != null && dentro(r.x, r.y)) lista.push({ z: r.x + r.y, f: () => desenharJogador(tr, r) });
  }
  lista.sort((a, b) => a.z - b.z);
  for (const it of lista) it.f();
  // prédio selecionado: destaque e aviso para tocar de novo
  if (predioSel) {
    const q = iso(predioSel.p.x + 0.5, predioSel.p.y + 0.5), pu = 1 + Math.sin(tr / 160) * 0.08;
    ctx.strokeStyle = `rgba(253,224,71,${(0.6 + Math.sin(tr / 160) * 0.3).toFixed(3)})`; ctx.lineWidth = 3; ctx.setLineDash([8, 5]);
    ctx.beginPath(); ctx.ellipse(q.x, q.y + 4, 36 * pu, 18 * pu, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = '800 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    const txt = '👆 Toque de novo para abrir', w = ctx.measureText(txt).width + 16;
    ctx.fillStyle = 'rgba(120,53,15,.92)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(q.x - w / 2, q.y + 26, w, 20, 10) : ctx.rect(q.x - w / 2, q.y + 26, w, 20); ctx.fill();
    ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#fef3c7'; ctx.fillText(txt, q.x, q.y + 40);
  }

  // projéteis
  for (const p of projeteis) {
    const s = iso(p.x, p.y);
    if (p.rastro) for (let k = 0; k < p.rastro.length; k++) {
      const q = iso(p.rastro[k][0], p.rastro[k][1]), f = (k + 1) / p.rastro.length;
      if (p.tipo === 'magia') { ctx.fillStyle = `rgba(196,181,253,${(0.35 * f).toFixed(3)})`; ctx.beginPath(); ctx.arc(q.x, q.y - 18, 2 + 5 * f, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.fillStyle = `rgba(255,255,255,${(0.3 * f).toFixed(3)})`; ctx.fillRect(q.x - 1, q.y - 17, 2, 2); }
    }
    if (p.tipo === 'magia') {
      ctx.fillStyle = 'rgba(196,181,253,.45)'; ctx.beginPath(); ctx.arc(s.x, s.y - 18, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f5f3ff'; ctx.beginPath(); ctx.arc(s.x, s.y - 18, 5, 0, Math.PI * 2); ctx.fill();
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
    ctx.fillStyle = p.cor; ctx.beginPath(); ctx.ellipse(0, 0, 3.5, 1.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // ----- iluminação: escurece o céu e acende as luzes -----
  const ceu = corCeu();
  if (ceu[3] > 0.01) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    const mix = (c) => Math.round(255 - (255 - c) * ceu[3] * 1.4);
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
    for (const d of ilha.decor || []) { const p = iso(d.x + 0.5, d.y + 0.5); luz(p.x, p.y - 30, 80, '255,180,100', 0.32); }
    for (const pr of ilha.predios) {
      const p = iso(pr.x + 0.5, pr.y + 0.5);
      if (pr.tipo === 'fogueira') luz(p.x, p.y - 10, 140 * fl, '255,140,50', 0.5);
      if (pr.tipo === 'forja') luz(p.x - 10, p.y - 8, 70 * fl, '255,130,40', 0.35);
      if (pr.tipo === 'mercador') luz(p.x, p.y - 10, 60, '255,190,110', 0.22);
    }
    for (const o of ilha.recursos) if (o.forma === 'cristal' && o.cargas > 0) { const p = iso(o.x + 0.5, o.y + 0.5); luz(p.x, p.y - 14, 70, '94,234,212', 0.6); }
    if (evento) { const p = iso(evento.x, evento.y); luz(p.x, p.y, 160, '94,234,212', 0.45); }
    const pj = iso(P.x, P.y); luz(pj.x, pj.y - 16, 110, '255,225,180', 0.16);
    for (const id in rede.jogadores) { const r = rede.jogadores[id]; if (r.i === ilha.idx && r.x != null) { const q = iso(r.x, r.y); luz(q.x, q.y - 16, 90, '255,225,180', 0.12); } }
    for (const p of projeteis) { const s = iso(p.x, p.y); luz(s.x, s.y - 18, 40, p.tipo === 'magia' ? '196,181,253' : '255,240,200', 0.6); }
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
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2); ctx.fill();
    } else if (p.tipo === 'faisca') {
      ctx.fillStyle = `rgba(255,200,90,${p.t.toFixed(3)})`; ctx.fillRect(p.x, p.y, 2, 2);
    } else if (p.tipo === 'brilho') {
      ctx.fillStyle = `rgba(253,224,71,${(p.t / p.t0).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill();
    } else desenharParticulaCombate(p);
  }
  // textos flutuantes
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (const t of textos) {
    const p = iso(t.x, t.y);
    ctx.globalAlpha = Math.min(1, t.t * 2);
    const pop = 1 + Math.max(0, t.t - 0.8) * 2.5;
    ctx.font = `900 ${Math.round(14 * t.esc * pop)}px system-ui, sans-serif`;
    ctx.strokeStyle = 'rgba(40,25,20,.9)'; ctx.lineWidth = 3.5; ctx.strokeText(t.txt, p.x, p.y - 36 + t.dy);
    ctx.fillStyle = t.cor; ctx.fillText(t.txt, p.x, p.y - 36 + t.dy);
  }
  ctx.globalAlpha = 1;

  // vinheta suave nas bordas
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
  v.addColorStop(0, 'rgba(20,10,30,0)'); v.addColorStop(1, 'rgba(20,10,30,0.35)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

function sombra(x, y, r) { ctx.fillStyle = 'rgba(40,30,20,.22)'; ctx.beginPath(); ctx.ellipse(x, y, r, r / 2, 0, 0, Math.PI * 2); ctx.fill(); }
function rotulo(txt, x, y) {
  ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(txt).width + 12;
  ctx.fillStyle = 'rgba(40,25,20,.72)';
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - 12, w, 16, 8) : ctx.rect(x - w / 2, y - 12, w, 16); ctx.fill();
  ctx.fillStyle = '#fff7ed'; ctx.fillText(txt, x, y);
}

// ---------------------------------------------------------------------
//  Recursos
// ---------------------------------------------------------------------
function desenharRecurso(o, tr) {
  const d = RECURSOS[o.rid], p = iso(o.x + 0.5, o.y + 0.5);
  const sel = P.alvo && P.alvo.o === o;
  if (d.forma === 'arvore') {
    sombra(p.x, p.y, 17);
    ctx.fillStyle = '#7a4a2a'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(p.x - 4, p.y - 18, 8, 19, 3) : ctx.rect(p.x - 4, p.y - 18, 8, 19); ctx.fill(); contornar(1.5);
    if (o.cargas > 0) {
      const sw = Math.sin(tr / 1100 + o.var * 6) * 1.8 + (sel && P.coleta ? Math.sin(tr / 50) * 2 : 0);
      const escuro = sombraCor(d.cor, 0.75), claro = sombraCor(d.cor, 1.25);
      const bolas = [[0, -30, 15], [-10, -22, 11], [10, -21, 11], [0, -40, 10]];
      ctx.fillStyle = d.cor;
      ctx.beginPath(); for (const [bx, by, br] of bolas) { ctx.moveTo(p.x + bx + sw + br, p.y + by); ctx.arc(p.x + bx + sw, p.y + by, br, 0, Math.PI * 2); } ctx.fill();
      contornar(2);
      ctx.fillStyle = d.cor; // redesenha por cima para esconder contornos internos
      for (const [bx, by, br] of bolas) { ctx.beginPath(); ctx.arc(p.x + bx + sw, p.y + by, br - 1, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = escuro; ctx.beginPath(); ctx.arc(p.x + 3 + sw, p.y - 20, 9, 0, Math.PI); ctx.fill();
      ctx.fillStyle = claro; ctx.beginPath(); ctx.arc(p.x - 4 + sw, p.y - 35, 6, 0, Math.PI * 2); ctx.fill();
      if (o.rid === 'arvore1' && o.var > 0.55) { // frutinhas
        ctx.fillStyle = '#ef4444';
        for (const [fx, fy] of [[-7, -26], [6, -31], [9, -20]]) { ctx.beginPath(); ctx.arc(p.x + fx + sw, p.y + fy, 2.4, 0, Math.PI * 2); ctx.fill(); }
      }
      if (o.rid === 'arvore3') { ctx.fillStyle = `rgba(253,186,116,${0.4 + Math.sin(tr / 300 + o.var * 9) * 0.3})`; ctx.beginPath(); ctx.arc(p.x + sw, p.y - 32, 4, 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.fillStyle = '#a8794f'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 18, 4, 2, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (d.forma === 'rocha') {
    sombra(p.x, p.y, 15);
    ctx.fillStyle = '#8b8f99';
    ctx.beginPath(); ctx.moveTo(p.x - 15, p.y); ctx.quadraticCurveTo(p.x - 16, p.y - 14, p.x - 4, p.y - 19); ctx.quadraticCurveTo(p.x + 12, p.y - 20, p.x + 15, p.y - 6); ctx.quadraticCurveTo(p.x + 16, p.y + 2, p.x, p.y + 3); ctx.closePath(); ctx.fill();
    contornar(2);
    ctx.fillStyle = '#b4b8c1'; ctx.beginPath(); ctx.ellipse(p.x - 4, p.y - 13, 7, 4, -0.3, 0, Math.PI * 2); ctx.fill();
    if (o.cargas > 0) {
      for (const [gx, gy] of [[-7, -7], [5, -10], [7, -2]]) {
        ctx.fillStyle = d.cor; ctx.beginPath(); ctx.moveTo(p.x + gx, p.y + gy - 3); ctx.lineTo(p.x + gx + 3, p.y + gy); ctx.lineTo(p.x + gx, p.y + gy + 3); ctx.lineTo(p.x + gx - 3, p.y + gy); ctx.fill();
      }
      const b = (Math.sin(tr / 400 + o.var * 20) + 1) / 2;
      if (b > 0.9) { ctx.fillStyle = '#fff'; ctx.fillRect(p.x + 4, p.y - 12, 2, 2); }
    }
  } else if (d.forma === 'cristal') {
    if (o.cargas <= 0) return;
    sombra(p.x, p.y, 14);
    const fl = Math.sin(tr / 400 + o.var * 6) * 2;
    ctx.fillStyle = '#5eead4';
    for (const [dx, h, w] of [[-7, 22, 6], [7, 18, 6], [0, 30, 7]]) {
      ctx.beginPath(); ctx.moveTo(p.x + dx - w, p.y); ctx.lineTo(p.x + dx, p.y - h + fl); ctx.lineTo(p.x + dx + w, p.y); ctx.closePath(); ctx.fill(); contornar(1.5);
    }
    ctx.fillStyle = '#ccfbf1'; ctx.beginPath(); ctx.moveTo(p.x - 2, p.y - 4); ctx.lineTo(p.x, p.y - 26 + fl); ctx.lineTo(p.x + 2, p.y - 4); ctx.fill();
  } else if (d.forma === 'pesca') {
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) {
      const f = ((tr / 1300 + k / 3 + o.var) % 1);
      ctx.globalAlpha = 1 - f;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 4 + f * 18, (4 + f * 18) / 2, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const fx = p.x + Math.sin(tr / 600 + o.var * 9) * 7;
    ctx.fillStyle = 'rgba(20,40,60,.35)'; ctx.beginPath(); ctx.ellipse(fx, p.y + 2, 7, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    if ((tr / 1000 + o.var * 7) % 4 < 0.25) { // peixinho pulando
      const k = ((tr / 1000 + o.var * 7) % 4) / 0.25;
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.ellipse(p.x + 8, p.y - Math.sin(k * Math.PI) * 14, 4, 2, k * 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (sel && P.coleta) {
    ctx.fillStyle = 'rgba(40,25,20,.7)'; ctx.fillRect(p.x - 19, p.y - 56, 38, 7);
    ctx.fillStyle = '#86efac'; ctx.fillRect(p.x - 18, p.y - 55, 36 * P.coleta.p, 5);
  }
}
// enfeites do chão (não bloqueiam)
function desenharEnfeite(e, tr) {
  const p = iso(e.x, e.y), cor = ilha.def.cores, ab = !!ilha.def.abismo;
  const vento = Math.sin(tr / 900 + e.v * 9) * 2;
  if (e.tipo === 'arbusto') {
    const c = cor.grama[0], esc = sombraCor(c, 0.7), cla = sombraCor(c, 1.18);
    sombra(p.x, p.y, 11);
    const bolas = [[-7, -6, 7], [6, -6, 7], [0, -11, 8]];
    ctx.fillStyle = esc; ctx.beginPath(); for (const [bx, by, br] of bolas) { ctx.moveTo(p.x + bx + br, p.y + by); ctx.arc(p.x + bx + vento * 0.3, p.y + by, br, 0, Math.PI * 2); } ctx.fill(); contornar(1.5);
    ctx.fillStyle = sombraCor(c, 0.88); for (const [bx, by, br] of bolas) { ctx.beginPath(); ctx.arc(p.x + bx + vento * 0.3, p.y + by, br - 1, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = cla; ctx.beginPath(); ctx.arc(p.x - 2 + vento * 0.3, p.y - 14, 4, 0, Math.PI * 2); ctx.fill();
    if (e.v > 0.6) { // florzinhas ou frutinhas
      ctx.fillStyle = cor.flores[(e.v * 10 | 0) % cor.flores.length];
      for (const [fx, fy] of [[-6, -9], [5, -12], [1, -5]]) { ctx.beginPath(); ctx.arc(p.x + fx + vento * 0.3, p.y + fy, 1.8, 0, Math.PI * 2); ctx.fill(); }
    }
  } else if (e.tipo === 'capim') {
    ctx.strokeStyle = sombraCor(cor.grama[0], 0.72); ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (let k = -2; k <= 2; k++) {
      const h = 9 + ((k + 2) * 37 * e.v % 5);
      ctx.beginPath(); ctx.moveTo(p.x + k * 2.5, p.y); ctx.quadraticCurveTo(p.x + k * 3, p.y - h * 0.6, p.x + k * 3.5 + vento * (1 + Math.abs(k) * 0.3), p.y - h); ctx.stroke();
    }
    ctx.lineCap = 'butt';
  } else if (e.tipo === 'cogumelo') {
    const chapeu = ab ? '#a78bfa' : e.v > 0.5 ? '#ef4444' : '#d97706';
    for (const [dx, s] of [[0, 1], [6, 0.7]]) {
      ctx.fillStyle = '#fef3c7'; ctx.fillRect(p.x + dx - 1.5 * s, p.y - 6 * s, 3 * s, 6 * s);
      ctx.fillStyle = chapeu; ctx.beginPath(); ctx.ellipse(p.x + dx, p.y - 6 * s, 5 * s, 3.5 * s, 0, Math.PI, 0); ctx.fill(); contornar(1);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x + dx - 1.5 * s, p.y - 7.5 * s, 0.9 * s, 0, Math.PI * 2); ctx.fill();
    }
    if (ab || escuridao > 0.35) { ctx.fillStyle = `rgba(196,181,253,${0.25 + Math.sin(tr / 400 + e.v * 9) * 0.15})`; ctx.beginPath(); ctx.arc(p.x + 2, p.y - 6, 9, 0, Math.PI * 2); ctx.fill(); }
  } else if (e.tipo === 'pedrinha') {
    ctx.fillStyle = '#9ca3af'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 2, 5, 3.2, 0, 0, Math.PI * 2); ctx.fill(); contornar(1);
    ctx.fillStyle = '#d1d5db'; ctx.beginPath(); ctx.ellipse(p.x - 1.5, p.y - 3, 2, 1.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b7280'; ctx.beginPath(); ctx.ellipse(p.x + 6, p.y, 2.8, 1.8, 0, 0, Math.PI * 2); ctx.fill();
  } else if (e.tipo === 'concha') {
    ctx.fillStyle = e.v > 0.5 ? '#fecdd3' : '#fff7ed';
    ctx.beginPath(); ctx.moveTo(p.x - 4, p.y); ctx.quadraticCurveTo(p.x, p.y - 7, p.x + 4, p.y); ctx.closePath(); ctx.fill(); contornar(1);
  }
}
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
  if (p.tipo === 'neve') { ctx.fillStyle = `rgba(255,255,255,${f.toFixed(3)})`; ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill(); return; }
  if (p.tipo === 'golpe') {
    ctx.strokeStyle = `rgba(${p.cor},${f.toFixed(3)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); ctx.stroke();
  } else if (p.tipo === 'anel') {
    ctx.strokeStyle = `rgba(${p.cor},${(f * 0.9).toFixed(3)})`; ctx.lineWidth = 3 * f;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * (1.4 - f), p.r * (1.4 - f) * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (p.tipo === 'fumaca') {
    ctx.fillStyle = `rgba(226,220,214,${(f * 0.7).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.6 - f * 0.6), 0, Math.PI * 2); ctx.fill();
  } else if (p.tipo === 'lasca') {
    ctx.globalAlpha = f; ctx.fillStyle = p.cor; ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); ctx.globalAlpha = 1;
  } else if (p.tipo === 'corte') {
    const a = p.a + (1 - f) * 5;
    ctx.strokeStyle = `rgba(241,245,249,${f.toFixed(3)})`; ctx.lineWidth = 4 * f + 1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.5, 0, a, a + 2.2); ctx.stroke(); ctx.lineCap = 'butt';
  } else if (p.tipo === 'meteoro') {
    ctx.fillStyle = 'rgba(251,146,60,.5)'; ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(251,146,60,.6)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 30, p.y - 90); ctx.stroke();
  } else if (p.tipo === 'fogo') {
    ctx.fillStyle = `rgba(${f > 0.5 ? '253,186,116' : '239,68,68'},${f.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + f * 0.5), 0, Math.PI * 2); ctx.fill();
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
function caixaIso(x, y, w, h, corE, corD) {
  // paredes de uma casinha isométrica com base em (x, y)
  ctx.fillStyle = corE;
  ctx.beginPath(); ctx.moveTo(x - w, y - w / 2); ctx.lineTo(x, y); ctx.lineTo(x, y - h); ctx.lineTo(x - w, y - w / 2 - h); ctx.closePath(); ctx.fill(); contornar(1.5);
  ctx.fillStyle = corD;
  ctx.beginPath(); ctx.moveTo(x + w, y - w / 2); ctx.lineTo(x, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w, y - w / 2 - h); ctx.closePath(); ctx.fill(); contornar(1.5);
}
function telhado(x, y, w, h, cor, corEsc) {
  const topo = y - h;
  ctx.fillStyle = corEsc;
  ctx.beginPath(); ctx.moveTo(x - w - 5, topo - w / 2 + 3); ctx.lineTo(x, topo - w / 2 - 20); ctx.lineTo(x, topo + 6); ctx.closePath(); ctx.fill(); contornar(1.5);
  ctx.fillStyle = cor;
  ctx.beginPath(); ctx.moveTo(x + w + 5, topo - w / 2 + 3); ctx.lineTo(x, topo - w / 2 - 20); ctx.lineTo(x, topo + 6); ctx.closePath(); ctx.fill(); contornar(1.5);
  return topo - w / 2 - 20;
}
function janela(x, y, acesa, tr) {
  const a = acesa ? 0.75 + Math.sin(tr / 300) * 0.1 : 0.5;
  ctx.fillStyle = acesa ? `rgba(255,200,110,${a})` : '#5b4636';
  ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y + 4); ctx.lineTo(x + 4, y - 4); ctx.lineTo(x - 4, y - 8); ctx.closePath(); ctx.fill(); contornar(1);
}

function desenharPredio(pr, tr) {
  const p = iso(pr.x + 0.5, pr.y + 0.5);
  const noite = escuridao > 0.35;
  if (pr.tipo === 'npc') { desenharNpc(pr, tr); return; }
  if (pr.tipo === 'barco' && ilha.def.abismo) { desenharPortal(p, tr); return; }
  if (pr.tipo === 'barco') {
    const b = Math.sin(tr / 700) * 2, rr = Math.sin(tr / 900) * 0.04;
    ctx.save(); ctx.translate(p.x, p.y + b); ctx.rotate(rr);
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath(); ctx.moveTo(-28, -8); ctx.lineTo(28, -8); ctx.quadraticCurveTo(24, 10, 0, 10); ctx.quadraticCurveTo(-24, 10, -28, -8); ctx.fill(); contornar(2);
    ctx.fillStyle = '#a0703f'; ctx.fillRect(-24, -8, 48, 3);
    ctx.fillStyle = '#5c3a1a'; ctx.fillRect(-1.5, -48, 3, 40);
    ctx.fillStyle = '#fff7ed'; ctx.beginPath(); ctx.moveTo(2, -46); ctx.quadraticCurveTo(26, -30, 22, -12); ctx.lineTo(2, -12); ctx.closePath(); ctx.fill(); contornar(1.5);
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(-1, -48); ctx.lineTo(-12 + Math.sin(tr / 200) * 2, -45); ctx.lineTo(-1, -42); ctx.fill();
    ctx.restore();
    rotulo('⛵ Barco', p.x, p.y - 56);
    return;
  }
  if (pr.tipo === 'fogueira') {
    // pedras em roda
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.fillStyle = k % 2 ? '#9ca3af' : '#78716c';
      ctx.beginPath(); ctx.ellipse(p.x + Math.cos(a) * 14, p.y + Math.sin(a) * 7, 4.5, 3.2, 0, 0, Math.PI * 2); ctx.fill(); contornar(1);
    }
    // lenha
    ctx.fillStyle = '#7a4a2a';
    ctx.save(); ctx.translate(p.x, p.y - 2); ctx.rotate(0.5); ctx.fillRect(-11, -2.5, 22, 5); ctx.rotate(-1); ctx.fillRect(-11, -2.5, 22, 5); ctx.restore();
    // chamas
    const ch = (dx, h, w, cor, fase) => {
      const f = Math.sin(tr / 90 + fase) * 2.5;
      ctx.fillStyle = cor;
      ctx.beginPath(); ctx.moveTo(p.x + dx - w, p.y - 3); ctx.quadraticCurveTo(p.x + dx - w, p.y - h * 0.6, p.x + dx + f * 0.5, p.y - h + f);
      ctx.quadraticCurveTo(p.x + dx + w, p.y - h * 0.6, p.x + dx + w, p.y - 3); ctx.closePath(); ctx.fill();
    };
    ch(0, 30, 10, '#f97316', 0); ch(-4, 22, 6, '#fb923c', 2); ch(4, 24, 6, '#fb923c', 4); ch(0, 18, 5, '#fde047', 1);
    // tronquinhos para sentar
    for (const [dx, dy] of [[-26, 6], [24, 4]]) {
      ctx.fillStyle = '#8b5a2b'; ctx.beginPath(); ctx.ellipse(p.x + dx, p.y + dy, 9, 5, 0, 0, Math.PI * 2); ctx.fill(); contornar(1.2);
      ctx.fillStyle = '#c69c6d'; ctx.beginPath(); ctx.ellipse(p.x + dx, p.y + dy - 2, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    rotulo('🔥 Fogueira', p.x, p.y - 42);
    return;
  }
  sombra(p.x, p.y + 4, 34);
  if (pr.tipo === 'forja') {
    caixaIso(p.x, p.y + 10, 26, 24, '#a8a29e', '#78716c');
    // pedras na parede
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(p.x - 20, p.y - 14, 6, 4); ctx.fillRect(p.x + 10, p.y - 8, 6, 4);
    // fornalha acesa
    const fl = 0.7 + Math.sin(tr / 110) * 0.2;
    ctx.fillStyle = `rgba(251,146,60,${fl})`;
    ctx.beginPath(); ctx.moveTo(p.x - 18, p.y - 2); ctx.lineTo(p.x - 8, p.y + 3); ctx.lineTo(p.x - 8, p.y - 7); ctx.lineTo(p.x - 18, p.y - 12); ctx.closePath(); ctx.fill(); contornar(1);
    janela(p.x + 14, p.y - 4, noite, tr);
    const topo = telhado(p.x, p.y + 10, 26, 24, '#b45309', '#92400e');
    // chaminé e fumaça
    ctx.fillStyle = '#57534e'; ctx.fillRect(p.x + 9, topo + 4, 8, 16); ctx.strokeStyle = CONTORNO; ctx.lineWidth = 1.5; ctx.strokeRect(p.x + 9, topo + 4, 8, 16);
    for (let k = 0; k < 4; k++) {
      const f = (tr / 1700 + k / 4) % 1;
      ctx.fillStyle = `rgba(235,230,225,${(0.45 * (1 - f)).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(p.x + 13 + f * 10 + Math.sin(f * 6) * 3, topo + 2 - f * 32, 4 + f * 7, 0, Math.PI * 2); ctx.fill();
    }
    // bigorna
    ctx.fillStyle = '#374151'; ctx.fillRect(p.x + 26, p.y + 2, 12, 5); ctx.fillRect(p.x + 29, p.y + 7, 6, 5);
    ctx.strokeStyle = CONTORNO; ctx.lineWidth = 1; ctx.strokeRect(p.x + 26, p.y + 2, 12, 5);
    rotulo('🔨 Forja', p.x, topo - 6);
  } else if (pr.tipo === 'mercador') {
    caixaIso(p.x, p.y + 10, 24, 18, '#d6a56b', '#b7834b');
    // tábuas
    ctx.strokeStyle = 'rgba(90,50,20,.35)'; ctx.lineWidth = 1;
    for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(p.x - 24, p.y - 2 - k * 6 + 0); ctx.lineTo(p.x, p.y + 10 - k * 6); ctx.stroke(); }
    janela(p.x - 12, p.y - 2, noite, tr); janela(p.x + 12, p.y + 0, noite, tr);
    // toldo listrado
    const topo = p.y + 10 - 18;
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = k % 2 ? '#fff7ed' : '#ef4444';
      const x0 = p.x - 30 + k * 10, y0 = topo - 18 + k * 5;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + 10, y0 + 5); ctx.lineTo(x0 + 10, y0 + 15); ctx.lineTo(x0, y0 + 10); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(p.x - 30, topo - 18); ctx.lineTo(p.x, topo - 34); ctx.lineTo(p.x + 30, topo - 18); ctx.lineTo(p.x + 30, topo - 8 + 2); ctx.lineTo(p.x - 30, topo - 8); ctx.closePath();
    ctx.globalAlpha = 0.0; ctx.fill(); ctx.globalAlpha = 1;
    // caixotes e barril
    ctx.fillStyle = '#a16207'; ctx.fillRect(p.x + 22, p.y + 2, 11, 10); ctx.strokeStyle = CONTORNO; ctx.lineWidth = 1.2; ctx.strokeRect(p.x + 22, p.y + 2, 11, 10);
    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(p.x + 25, p.y + 1, 2.5, 0, Math.PI * 2); ctx.arc(p.x + 30, p.y + 1, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7c2d12'; ctx.beginPath(); ctx.ellipse(p.x - 30, p.y + 4, 6, 8, 0, 0, Math.PI * 2); ctx.fill(); contornar(1.2);
    rotulo('💰 Mercador', p.x, topo - 40);
  }
}

function desenharLampiao(d, tr) {
  const p = iso(d.x + 0.5, d.y + 0.5);
  sombra(p.x, p.y, 6);
  ctx.fillStyle = '#5c3a1a'; ctx.fillRect(p.x - 2, p.y - 34, 4, 34);
  ctx.strokeStyle = CONTORNO; ctx.lineWidth = 1; ctx.strokeRect(p.x - 2, p.y - 34, 4, 34);
  ctx.fillRect(p.x - 2, p.y - 34, 10, 3);
  const a = 0.75 + Math.sin(tr / 200 + d.x) * 0.12;
  ctx.fillStyle = `rgba(255,200,110,${a})`;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(p.x + 3, p.y - 31, 8, 10, 2) : ctx.rect(p.x + 3, p.y - 31, 8, 10); ctx.fill(); contornar(1.2);
}

// ---------------------------------------------------------------------
//  Personagens (estilo chibi)
// ---------------------------------------------------------------------
function olhosFofos(x, y, sep, r, piscando, cor) {
  if (piscando) { ctx.strokeStyle = '#2b1d16'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x + sep - r, y); ctx.lineTo(x + sep + r, y); ctx.stroke(); return; }
  for (const ox of [0, sep]) {
    ctx.fillStyle = cor || '#2b1d16'; ctx.beginPath(); ctx.ellipse(x + ox, y, r * 0.8, r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + ox + r * 0.3, y - r * 0.35, r * 0.35, 0, Math.PI * 2); ctx.fill();
  }
}

function desenharMob(m, tr) {
  const p = iso(m.x, m.y), esc = m.d.escala || 1, cor = m.flash > 0 ? '#ffffff' : m.congelado > 0 ? '#bfdbfe' : m.lento > 0 ? sombraCor(m.d.cor, 0.8) : m.d.cor;
  const bob = Math.sin(m.fase) * 1.5, atq = m.animAtq ? 4 : 0;
  const pisca = ((tr / 1000 + m.fase * 0.1) % 3.5) < 0.12;
  if (m.chefe || ilha.def.abismo) {
    const pu = 0.6 + Math.sin(tr / 250) * 0.25, c = m.d.evento ? '94,234,212' : ilha.def.abismo && !m.chefe ? '167,139,250' : '239,68,68';
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 26 * esc);
    g.addColorStop(0, `rgba(${c},${(0.45 * pu).toFixed(3)})`); g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, p.y, 26 * esc, 13 * esc, 0, 0, Math.PI * 2); ctx.fill();
  }
  sombra(p.x, p.y, 12 * esc);
  const sq = m.flash > 0 ? 1 + m.flash * 1.2 : 1;
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(esc * (m.dir || 1) * sq, esc / sq);
  ctx.fillStyle = cor;
  switch (m.d.forma) {
    case 'gosma': {
      const ach = 1 + Math.sin(m.fase * 1.5) * 0.12;
      ctx.beginPath(); ctx.moveTo(-13 / ach, 0); ctx.bezierCurveTo(-14 / ach, -20 * ach, 14 / ach, -20 * ach, 13 / ach, 0); ctx.closePath(); ctx.fill(); contornar(2);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-5, -11 * ach, 3, 4, -0.4, 0, Math.PI * 2); ctx.fill();
      olhosFofos(1, -8 * ach, 6, 2.2, pisca);
      ctx.fillStyle = 'rgba(244,114,182,.5)'; ctx.beginPath(); ctx.arc(-2, -5 * ach, 2, 0, Math.PI * 2); ctx.arc(11, -5 * ach, 2, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'carang': {
      ctx.strokeStyle = CONTORNO; ctx.lineWidth = 2.5;
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(k * 6, -4); ctx.lineTo(k * 10, 2 + Math.sin(m.fase * 2 + k) * 1.5); ctx.stroke(); }
      ctx.fillStyle = cor;
      ctx.beginPath(); ctx.ellipse(0, -9 + bob * 0.3, 14, 9, 0, 0, Math.PI * 2); ctx.fill(); contornar(2);
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * (15 + (sx > 0 ? atq : 0)), -15, 5.5, 0, Math.PI * 2); ctx.fillStyle = cor; ctx.fill(); contornar(1.5); }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-1, -19, 3.5, 0, Math.PI * 2); ctx.arc(7, -19, 3.5, 0, Math.PI * 2); ctx.fill();
      olhosFofos(-0.5, -19, 8, 1.6, pisca);
      if (m.chefe) { ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.moveTo(-7, -21); ctx.lineTo(-7, -29); ctx.lineTo(-3, -24); ctx.lineTo(0, -31); ctx.lineTo(3, -24); ctx.lineTo(7, -29); ctx.lineTo(7, -21); ctx.closePath(); ctx.fill(); contornar(1); }
      break;
    }
    case 'lobo': {
      ctx.fillRect(-10, -8, 4, 8); ctx.fillRect(5, -8, 4, 8);
      ctx.beginPath(); ctx.moveTo(-13, -14); ctx.quadraticCurveTo(-24, -22 + Math.sin(m.fase) * 4, -20, -10); ctx.closePath(); ctx.fill(); contornar(1.5);
      ctx.fillStyle = cor; ctx.beginPath(); ctx.ellipse(-2, -13 + bob * 0.4, 14, 8, 0, 0, Math.PI * 2); ctx.fill(); contornar(2);
      ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(11 + atq, -19 + bob * 0.4, 8, 0, Math.PI * 2); ctx.fill(); contornar(2);
      for (const ex of [6, 13]) { ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(ex + atq - 3, -25); ctx.lineTo(ex + atq, -32); ctx.lineTo(ex + atq + 3, -25); ctx.closePath(); ctx.fill(); contornar(1.2); }
      ctx.fillStyle = '#fef3c7'; ctx.beginPath(); ctx.ellipse(16 + atq, -16, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2b1d16'; ctx.beginPath(); ctx.arc(19 + atq, -17, 1.5, 0, Math.PI * 2); ctx.fill();
      olhosFofos(10 + atq, -21, 5, 1.6, pisca, m.chefe ? '#f59e0b' : null);
      break;
    }
    case 'humano': {
      ctx.fillRect(-5, -9, 4, 9); ctx.fillRect(1, -9, 4, 9);
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-7, -22 + bob * 0.4, 14, 14, 4) : ctx.rect(-7, -22, 14, 14); ctx.fill(); contornar(1.8);
      ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(0, -30 + bob * 0.4, 9, 0, Math.PI * 2); ctx.fill(); contornar(2);
      ctx.fillStyle = cor; ctx.fillRect(6, -19, 9 + atq, 3);
      if (m.mid === 'esqueleto') { ctx.fillStyle = '#2b1d16'; ctx.beginPath(); ctx.arc(-1, -31, 2.6, 0, Math.PI * 2); ctx.arc(5, -31, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(0, -26, 5, 1.5); }
      else olhosFofos(-1, -31, 6, 1.8, pisca, '#f97316');
      if (m.mid === 'diabrete') { ctx.fillStyle = '#7f1d1d'; ctx.beginPath(); ctx.moveTo(-6, -37); ctx.lineTo(-8, -44); ctx.lineTo(-2, -38); ctx.moveTo(4, -38); ctx.lineTo(8, -44); ctx.lineTo(7, -36); ctx.fill(); }
      break;
    }
    case 'aranha': {
      ctx.strokeStyle = CONTORNO; ctx.lineWidth = 2.2;
      for (let k = 0; k < 4; k++) {
        const pe = Math.sin(m.fase * 2 + k) * 2;
        ctx.beginPath(); ctx.moveTo(0, -9); ctx.quadraticCurveTo(-12 - k * 2, -18 + k * 3 + pe, -15 - k * 2, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -9); ctx.quadraticCurveTo(12 + k * 2, -18 + k * 3 - pe, 15 + k * 2, 0); ctx.stroke();
      }
      ctx.fillStyle = cor; ctx.beginPath(); ctx.ellipse(-4, -11, 10, 8, 0, 0, Math.PI * 2); ctx.fill(); contornar(2);
      ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(7, -10, 6, 0, Math.PI * 2); ctx.fill(); contornar(1.8);
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(-7, -14, 3, 0, Math.PI * 2); ctx.fill();
      olhosFofos(6, -11, 4, 1.4, pisca, '#fca5a5');
      break;
    }
    case 'golem': {
      const blocos = [[-11, -27 + bob * 0.3, 22, 19], [-10, -8, 8, 8], [2, -8, 8, 8], [-18, -25, 7, 15], [11 + atq, -25, 7, 15], [-7, -37 + bob * 0.3, 14, 11]];
      for (const [x, y, w, h] of blocos) { ctx.fillStyle = cor; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 3) : ctx.rect(x, y, w, h); ctx.fill(); contornar(1.8); }
      ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(-9, -25, 8, 4);
      ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(-11, -12, 22, 4);
      const brilho = m.d.evento ? '#ccfbf1' : m.chefe ? '#7dd3fc' : '#fde047';
      ctx.fillStyle = brilho; ctx.beginPath(); ctx.arc(-2, -32 + bob * 0.3, 2.2, 0, Math.PI * 2); ctx.arc(4, -32 + bob * 0.3, 2.2, 0, Math.PI * 2); ctx.fill();
      if (m.d.evento) { ctx.fillStyle = `rgba(94,234,212,${0.5 + Math.sin(tr / 200) * 0.3})`; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(5, -18); ctx.lineTo(0, -12); ctx.lineTo(-5, -18); ctx.fill(); }
      break;
    }
  }
  ctx.restore();
  const topo = p.y - (m.d.forma === 'golem' ? 42 : m.d.forma === 'humano' ? 42 : 30) * esc;
  if (m.hp < m.hpMax || m.chefe || (P.alvo && P.alvo.m === m)) {
    const w = 34 * Math.min(esc, 1.6);
    ctx.fillStyle = 'rgba(40,25,20,.75)'; ctx.fillRect(p.x - w / 2 - 1, topo - 7, w + 2, 6);
    ctx.fillStyle = '#f87171'; ctx.fillRect(p.x - w / 2, topo - 6, w * Math.max(0, m.hp / m.hpMax), 4);
  }
  if (m.chefe) rotulo(`${m.d.nome} · Nv ${m.d.nv}`, p.x, topo - 11);
  if (m.atordoado > 0 && !(m.congelado > 0)) { ctx.font = '12px system-ui'; ctx.textAlign = 'center'; for (let k = 0; k < 3; k++) { const a = tr / 200 + k * 2.1; ctx.fillText('⭐', p.x + Math.cos(a) * 12, topo - 2 + Math.sin(a) * 4); } }
  if (P.alvo && P.alvo.m === m) {
    ctx.strokeStyle = `rgba(253,224,71,${0.7 + Math.sin(tr / 150) * 0.3})`; ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.ellipse(p.x, p.y, 16 * esc, 8 * esc, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
}

// resumo do equipamento para desenhar o boneco (também vai pela rede)
const COR_TIER = { 1: '#c2763a', 2: '#a8b3c4', 3: '#3b3550' };
function visualEquip() {
  const q = (s) => P.equip[s] ? { t: P.equip[s].tier, r: P.equip[s].raridade, c: corItem(P.equip[s]) } : null;
  return { e: q('elmo'), a: q('arma'), p: q('peito'), l: q('luvas'), b: q('botas'), cj: ATR ? ATR.pecasConj : 0 };
}
function desenharJogador(tr, r) {
  const j = r || P;
  const p = iso(j.x, j.y), cls = CLASSES[j.classe];
  const andando = r ? r.andando : (P.caminho && P.caminho.length);
  const t = tr / 1000;
  const pulo = andando ? Math.abs(Math.sin(j.anda || 0)) * 3 : 0;
  const resp = andando ? 0 : Math.sin(t * 2.2) * 0.7;
  const pisca = (t % 3.8) < 0.12;
  const tremor = j.tremor ? (Math.random() - 0.5) * 3 : 0;
  const atq = j.animAtq ? 1 : 0;
  const eq = r ? (r.eq || {}) : visualEquip();
  // aura do Conjunto da Aurora
  if (eq.cj >= 2) {
    const pu = 0.5 + Math.sin(t * 3) * 0.2;
    ctx.strokeStyle = `rgba(94,234,212,${(0.35 + 0.1 * eq.cj / 7) * pu * 2})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 16 + eq.cj, 8 + eq.cj / 2, 0, 0, Math.PI * 2); ctx.stroke();
    if (Math.random() < 0.08 * eq.cj / 2) particulas.push({ tipo: 'brilho', x: p.x + (Math.random() - 0.5) * 24, y: p.y - Math.random() * 30, vx: 0, vy: -30, t: 0.8, t0: 0.8 });
  }
  sombra(p.x, p.y, 11);
  ctx.save(); ctx.translate(p.x + tremor, p.y - pulo); ctx.scale(j.dir || 1, 1);
  const pe = andando ? Math.sin(j.anda || 0) * 3 : 0;
  // capa para peitorais Raros ou melhores
  if (eq.p && eq.p.r >= 2) {
    const bal = Math.sin(t * 3) * 2 + (andando ? -3 : 0);
    ctx.fillStyle = sombraCor(eq.p.c, 0.75);
    ctx.beginPath(); ctx.moveTo(-6, -20 - resp); ctx.lineTo(6, -20 - resp); ctx.quadraticCurveTo(10 + bal, -8, 8 + bal, -2); ctx.lineTo(-9 + bal, -2); ctx.quadraticCurveTo(-11 + bal, -8, -6, -20 - resp); ctx.fill(); contornar(1.5);
  }
  // pernas
  ctx.fillStyle = '#4b3628';
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-5 + pe * 0.4, -9, 4.5, 9, 2) : ctx.rect(-5, -9, 4.5, 9); ctx.fill(); contornar(1.2);
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(1 - pe * 0.4, -9, 4.5, 9, 2) : ctx.rect(1, -9, 4.5, 9); ctx.fill(); contornar(1.2);
  if (eq.b) { // botas
    ctx.fillStyle = COR_TIER[eq.b.t] || '#7c4a2a';
    ctx.fillRect(-5.5 + pe * 0.4, -4, 5.5, 4); ctx.fillRect(0.5 - pe * 0.4, -4, 5.5, 4);
    ctx.fillStyle = eq.b.c; ctx.fillRect(-5.5 + pe * 0.4, -4.5, 5.5, 1.2); ctx.fillRect(0.5 - pe * 0.4, -4.5, 5.5, 1.2);
  }
  // corpo
  const peitoCor = r ? r.pc : (P.equip.peito ? corItem(P.equip.peito) : null);
  const corCorpo = peitoCor ? sombraCor(cls.cor, 0.9) : cls.cor;
  ctx.fillStyle = corCorpo;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-7, -21 - resp, 14, 13 + resp, 5) : ctx.rect(-7, -21, 14, 13); ctx.fill(); contornar(1.8);
  if (peitoCor) { ctx.fillStyle = peitoCor; ctx.fillRect(-6, -14 - resp, 12, 2.5); }
  ctx.fillStyle = '#7c4a2a'; ctx.fillRect(-7, -11, 14, 2.5); // cinto
  // cabeça grande (chibi)
  const hy = -31 - resp;
  ctx.fillStyle = '#ffe0bd'; ctx.beginPath(); ctx.arc(1, hy, 10, 0, Math.PI * 2); ctx.fill(); contornar(2);
  // cabelo / chapéu por classe
  if (j.classe === 'mago') {
    ctx.fillStyle = '#6d28d9';
    ctx.beginPath(); ctx.moveTo(-12, hy - 4); ctx.quadraticCurveTo(0, hy - 10, 13, hy - 4); ctx.lineTo(4, hy - 9); ctx.quadraticCurveTo(2, hy - 26, -6 + Math.sin(t * 2) * 1.5, hy - 28); ctx.quadraticCurveTo(-4, hy - 16, -6, hy - 8); ctx.closePath(); ctx.fill(); contornar(1.8);
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(-1, hy - 15, 2, 0, Math.PI * 2); ctx.fill();
  } else if (j.classe === 'guerreiro') {
    ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(1, hy - 1, 10.5, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fill(); contornar(1.8);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(-9, hy - 3, 20, 3);
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(-2, hy - 11); ctx.quadraticCurveTo(-12, hy - 20 + Math.sin(t * 3) * 1.5, -14, hy - 8); ctx.quadraticCurveTo(-8, hy - 12, -2, hy - 9); ctx.fill(); contornar(1.2);
  } else {
    ctx.fillStyle = '#166534'; ctx.beginPath(); ctx.arc(1, hy - 1, 11, Math.PI * 0.95, Math.PI * 2.02); ctx.lineTo(-9, hy + 7); ctx.closePath(); ctx.fill(); contornar(1.8);
    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.moveTo(-6, hy - 9); ctx.quadraticCurveTo(-16, hy - 18, -12, hy - 24); ctx.quadraticCurveTo(-9, hy - 14, -6, hy - 9); ctx.fill();
  }
  // elmo: faixa de metal com uma gema da cor da raridade
  if (eq.e) {
    ctx.fillStyle = COR_TIER[eq.e.t] || '#94a3b8';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-9, hy - 6, 20, 4, 2) : ctx.rect(-9, hy - 6, 20, 4); ctx.fill(); contornar(1);
    ctx.fillStyle = eq.e.c; ctx.beginPath(); ctx.moveTo(4, hy - 8); ctx.lineTo(6.5, hy - 4); ctx.lineTo(4, hy - 1); ctx.lineTo(1.5, hy - 4); ctx.closePath(); ctx.fill(); contornar(0.8);
  }
  // rosto
  olhosFofos(3, hy + 1, 6, 1.9, pisca);
  ctx.fillStyle = 'rgba(244,114,182,.45)'; ctx.beginPath(); ctx.arc(1.5, hy + 5, 2, 0, Math.PI * 2); ctx.arc(11, hy + 5, 1.6, 0, Math.PI * 2); ctx.fill();
  // arma
  ctx.save(); ctx.translate(8, -16 - resp); ctx.rotate(atq ? -1.0 : 0.25 + Math.sin(t * 2.2) * 0.05);
  // brilho na arma rara ou melhor
  if (eq.a && eq.a.r >= 2) { ctx.shadowColor = eq.a.c; ctx.shadowBlur = 8 + Math.sin(t * 4) * 3; }
  if (eq.l) { ctx.fillStyle = COR_TIER[eq.l.t] || '#7c4a2a'; ctx.beginPath(); ctx.arc(0, 2, 3.2, 0, Math.PI * 2); ctx.fill(); contornar(1); }
  const lamina = eq.a ? ({ 1: '#f0c9a0', 2: '#e2e8f0', 3: '#6d5a8a' })[eq.a.t] || '#e2e8f0' : '#e2e8f0';
  if (j.classe === 'guerreiro') {
    ctx.fillStyle = lamina; ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(-2, -18); ctx.lineTo(0, -22); ctx.lineTo(2, -18); ctx.lineTo(2, 0); ctx.closePath(); ctx.fill(); contornar(1.2);
    ctx.fillStyle = '#a16207'; ctx.fillRect(-5, -1, 10, 3); ctx.fillRect(-1.2, 2, 2.4, 5);
  } else if (j.classe === 'mago') {
    ctx.fillStyle = '#92400e'; ctx.fillRect(-1.3, -20, 2.6, 30);
    ctx.fillStyle = eq.a && eq.a.r >= 1 ? eq.a.c : '#c4b5fd'; ctx.beginPath(); ctx.arc(0, -22, 4.5, 0, Math.PI * 2); ctx.fill(); contornar(1.2);
    ctx.fillStyle = `rgba(237,233,254,${0.6 + Math.sin(t * 4) * 0.3})`; ctx.beginPath(); ctx.arc(-1, -23, 1.8, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = eq.a ? ({ 1: '#92400e', 2: '#334155', 3: '#7c2d12' })[eq.a.t] : '#92400e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-5, -4, 12, -1.2, 1.2); ctx.stroke();
    ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-1, -15); ctx.lineTo(-1, 7); ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.restore();
  ctx.restore();
  if (!r && P.animAtq) P.animAtq = Math.max(0, P.animAtq - 1 / 60);
  // nome
  ctx.font = '800 11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(40,25,20,.85)'; ctx.lineWidth = 3; ctx.strokeText(j.nome, p.x, p.y - 50 - pulo);
  ctx.fillStyle = '#fff7ed'; ctx.fillText(j.nome, p.x, p.y - 50 - pulo);
  if (r) { // barra de vida dos companheiros
    const w = 30, f = Math.max(0, Math.min(1, r.h / (r.hm || 1)));
    ctx.fillStyle = 'rgba(30,20,15,.8)'; ctx.fillRect(p.x - w / 2 - 1, p.y - 47 - pulo, w + 2, 5);
    ctx.fillStyle = '#4ade80'; ctx.fillRect(p.x - w / 2, p.y - 46 - pulo, w * f, 3);
  }
  if (!r && P.escudo > 0) {
    ctx.strokeStyle = `rgba(196,181,253,${0.6 + Math.sin(t * 5) * 0.2})`; ctx.fillStyle = 'rgba(167,139,250,0.15)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 20, 20, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  if (!r && P.buffGrito > 0) {
    ctx.strokeStyle = `rgba(248,113,113,${0.5 + Math.sin(t * 8) * 0.25})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 18, 9, 0, 0, Math.PI * 2); ctx.stroke();
    if (Math.random() < 0.3) particulas.push({ tipo: 'fogo', x: p.x + (Math.random() - 0.5) * 20, y: p.y - Math.random() * 10, vx: 0, vy: -40, t: 0.4, t0: 0.4, r: 3 });
  }
  if (j.fala && j.falaT > 0) balao(p.x, p.y - 64 - pulo, j.fala, Math.min(1, j.falaT));
  // barra de coleta acima do jogador quando pescando
  if (!r && P.coleta && P.coleta.o.forma === 'pesca') {
    ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1;
    const o = iso(P.coleta.o.x + 0.5, P.coleta.o.y + 0.5);
    ctx.beginPath(); ctx.moveTo(p.x + 10 * (j.dir || 1), p.y - 30); ctx.quadraticCurveTo((p.x + o.x) / 2, p.y - 40, o.x, o.y); ctx.stroke();
  }
}

function balao(x, y, txt, alfa) {
  ctx.save(); ctx.globalAlpha = alfa;
  ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  const w = Math.min(170, ctx.measureText(txt).width + 14);
  ctx.fillStyle = '#fff7ed'; ctx.strokeStyle = '#5b3a26'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - 16, w, 20, 8) : ctx.rect(x - w / 2, y - 16, w, 20);
  ctx.moveTo(x - 4, y + 4); ctx.lineTo(x, y + 9); ctx.lineTo(x + 4, y + 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3b2416'; ctx.fillText(txt.length > 28 ? txt.slice(0, 27) + '…' : txt, x, y - 2);
  ctx.restore();
}
