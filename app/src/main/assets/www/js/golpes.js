'use strict';
// =====================================================================
//  Golpes de chefe avisados no chão e controle direcional
//  O chefe para, a área fica vermelha e enche; quando enche, acerta quem
//  estiver dentro. Atordoar o chefe cancela o golpe. No multijogador o
//  anfitrião envia o golpe e cada celular confere se o próprio jogador
//  saiu a tempo.
//  Formas: { f: 'c', x, y, r }            círculo
//          { f: 'l', x, y, a, c, w }      linha (ângulo, comprimento, meia largura)
//          { f: 'k', x, y, a, c, w }      cone (ângulo, comprimento, meia abertura)
//          { f: 'a', x, y, r, r2 }        anel (o meio, até r2, é seguro)
// =====================================================================
const GOLPES = {
  pancada: { nome: 'Pancada', t: 1.3, mult: 1.45, formas: (m) => [{ f: 'c', x: m.x, y: m.y, r: 2.5 }] },
  investida: { nome: 'Investida', t: 1.2, mult: 1.45, avanca: true, formas: (m, j) => [{ f: 'l', x: m.x, y: m.y, a: Math.atan2(j.y - m.y, j.x - m.x), c: 6, w: 0.9 }] },
  chuva: { nome: 'Chuva de impacto', t: 1.5, mult: 1.25, formas: (m, j) => [0, 1, 2, 3].map((k) => { const a = k * 2.1 + Math.random(), d = k ? 1.4 + Math.random() * 1.6 : 0; return { f: 'c', x: j.x + Math.cos(a) * d, y: j.y + Math.sin(a) * d, r: 1.15 }; }) },
  raios: { nome: 'Raios em cruz', t: 1.4, mult: 1.4, formas: (m, j) => { const a = Math.atan2(j.y - m.y, j.x - m.x); return [0, 1, 2, 3].map((k) => ({ f: 'l', x: m.x, y: m.y, a: a + k * Math.PI / 2, c: 6, w: 0.7 })); } },
  sopro: { nome: 'Sopro de fogo', t: 1.4, mult: 1.55, formas: (m, j) => [{ f: 'k', x: m.x, y: m.y, a: Math.atan2(j.y - m.y, j.x - m.x), c: 5.5, w: 0.5 }] },
  onda: { nome: 'Onda de choque', t: 1.7, mult: 1.5, formas: (m) => [{ f: 'a', x: m.x, y: m.y, r: 5, r2: 1.7 }] },
};
// golpes dos chefes das ilhas altas
Object.assign(GOLPES, {
  leque: { nome: 'Leque cortante', t: 1.3, mult: 1.4, formas: (m, j) => { const a = Math.atan2(j.y - m.y, j.x - m.x); return [-0.6, 0, 0.6].map((k) => ({ f: 'l', x: m.x, y: m.y, a: a + k, c: 6.5, w: 0.65 })); } },
  chuvaForte: { nome: 'Chuva devastadora', t: 1.6, mult: 1.3, formas: (m, j) => [0, 1, 2, 3, 4, 5, 6].map((k) => { const a = k * 1.05 + Math.random() * 0.5, d = k ? 2.3 + Math.random() * 0.9 : 0; return { f: 'c', x: j.x + Math.cos(a) * d, y: j.y + Math.sin(a) * d, r: 1.1 }; }) },
  cruzDupla: { nome: 'Estrela de raios', t: 1.6, mult: 1.45, formas: (m, j) => { const a = Math.atan2(j.y - m.y, j.x - m.x); return [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ f: 'l', x: m.x, y: m.y, a: a + k * Math.PI / 4, c: 6, w: 0.5 })); } },
});
const GOLPES_CHEFE = {
  reiCarang: ['pancada', 'investida'],
  sentinela: ['pancada', 'raios', 'chuva'],
  wyrm: ['sopro', 'investida', 'chuva'],
  guardiao: ['raios', 'onda', 'pancada'],
  serafim: ['raios', 'onda', 'chuva', 'investida'],
};
for (const a of ILHAS_ALTAS) GOLPES_CHEFE[a.chefe.id] = a.chefe.golpes;
const FOLGA_GOLPE = 0.12; // tolerância a favor do jogador

function dentroDaForma(o, x, y) {
  const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy), g = FOLGA_GOLPE;
  if (o.f === 'c') return d < o.r - g;
  if (o.f === 'a') return d < o.r - g && d > o.r2 + g;
  const ao = dx * Math.cos(o.a) + dy * Math.sin(o.a);
  if (o.f === 'l') return ao > -0.4 && ao < o.c - g && Math.abs(-dx * Math.sin(o.a) + dy * Math.cos(o.a)) < o.w - g;
  return d < o.c - g && (d < 0.5 || Math.acos(Math.max(-1, Math.min(1, ao / d))) < o.w - g / d);
}

// chamado para cada chefe em combate; devolve true enquanto prepara o golpe
function golpeDoChefe(m, dt, j, dist) {
  if (m.golpeT > 0) { m.golpeT -= dt; return true; }
  const lista = GOLPES_CHEFE[m.mid];
  if (!lista) return false;
  if (m.cdGolpe == null) m.cdGolpe = 3;
  m.cdGolpe -= dt;
  if (m.cdGolpe > 0 || !j || dist > 6) return false;
  const furia = m.hp < m.hpMax * 0.4; // com pouca vida, golpeia mais vezes
  m.cdGolpe = ((furia ? 4 : 6) + Math.random() * 1.5) * (ilha.def.grau ? CURVA_ATLAS.golpe(ilha.def.grau) : 1);
  const id = escolher(lista), g = GOLPES[id];
  const arr = (v) => Math.round(v * 100) / 100;
  const formas = g.formas(m, j).map((o) => { const r = {}; for (const k in o) r[k] = k === 'f' ? o[k] : arr(o[k]); return r; });
  m.golpeT = g.t * (ilha.def.pressa || 1); m.dir = j.x - j.y > m.x - m.y ? 1 : -1;
  const novo = { u: m.uid, id, z: formas, dano: Math.round(m.d.dano * g.mult * (m.d.golpe || 1)) };
  comecarGolpe(novo);
  if (rede.modo === 'host') redeEnviar(Object.assign({ t: 'golpe', i: ilha.idx }, novo));
  return true;
}
function comecarGolpe(o) {
  const g = GOLPES[o.id], t = g.t * (ilha.def.pressa || 1);
  (ilha.golpes || (ilha.golpes = [])).push({ u: o.u, id: o.id, z: o.z, dano: o.dano, t, t0: t, perto: false });
  const m = ilha.mobs.find((q) => q.uid === o.u);
  if (m) texto(m.x, m.y - 1, g.nome + '!', '#ff9a9a', 1.1);
  tocarSom('aviso');
}
function cancelarGolpes(uid) {
  if (!ilha.golpes) return;
  ilha.golpes = ilha.golpes.filter((g) => g.u !== uid);
  const m = ilha.mobs.find((q) => q.uid === uid); if (m) m.golpeT = 0;
  if (rede.modo === 'host') redeEnviar({ t: 'golpeFim', i: ilha.idx, u: uid });
}
// mensagem que veio do anfitrião: só passa se fizer sentido
function golpeDaRede(o) {
  if (o.i !== ilha.idx || !temChave(GOLPES, o.id) || !Array.isArray(o.z) || !(o.dano >= 0)) return;
  const z = o.z.slice(0, 8).filter((f) => f && 'clka'.includes(f.f) && ['x', 'y'].every((k) => Number.isFinite(f[k])) &&
    (f.f === 'c' ? f.r > 0 && f.r < 12 : f.f === 'a' ? f.r > 0 && f.r < 12 && f.r2 >= 0 : Number.isFinite(f.a) && f.c > 0 && f.c < 20 && f.w > 0));
  if (z.length) comecarGolpe({ u: o.u, id: o.id, z, dano: Math.min(1e9, o.dano) });
}

function atualizarGolpes(dt) {
  if (!ilha.golpes || !ilha.golpes.length) return;
  for (const g of ilha.golpes) {
    const dentro = P.hp > 0 && g.z.some((o) => dentroDaForma(o, P.x, P.y));
    if (dentro) g.perto = true; // esteve na área: sair a tempo conta como desvio
    g.t -= dt;
    if (g.t > 0) continue;
    explodirGolpe(g);
    if (dentro) { levarDano(g.dano); if (P.hp > 0) aviso('Saia da área vermelha!', '#ff9a9a'); }
    else if (g.perto && P.hp > 0) { P.stats.desvios++; texto(P.x, P.y, 'Desviou!', '#7ee6f2', 1.1); }
    // investida: o chefe chega ao fim da linha
    const m = GOLPES[g.id].avanca && rede.modo !== 'cliente' && ilha.mobs.find((q) => q.uid === g.u && !q.morto);
    if (m) { const o = g.z[0]; for (let k = o.c - 1; k > 0; k -= 0.25) { const x = o.x + Math.cos(o.a) * k, y = o.y + Math.sin(o.a) * k; if (andavel(ilha, Math.floor(x), Math.floor(y))) { m.x = x; m.y = y; break; } } }
  }
  ilha.golpes = ilha.golpes.filter((g) => g.t > 0);
}
function explodirGolpe(g) {
  tremerTela(6); tocarSom('estouro');
  const poe = (x, y) => { const p = iso(x, y); for (let k = 0; k < 3; k++) particulas.push({ tipo: 'fogo', x: p.x + (Math.random() - 0.5) * 20, y: p.y - 4, vx: (Math.random() - 0.5) * 50, vy: -40 - Math.random() * 50, t: 0.5, t0: 0.5, r: 6 }); };
  for (const o of g.z) for (let k = 0; k < (g.z.length > 2 ? 7 : 14); k++) {
    if (o.f === 'c' || o.f === 'a') { const a = Math.random() * 6.3, r0 = o.r2 || 0, d = r0 + (o.r - r0) * Math.sqrt(Math.random()); poe(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d); }
    else { const d = Math.random() * o.c, l = o.f === 'l' ? (Math.random() - 0.5) * 2 * o.w : 0, a = o.f === 'k' ? o.a + (Math.random() - 0.5) * 2 * o.w : o.a; poe(o.x + Math.cos(a) * d - Math.sin(a) * l, o.y + Math.sin(a) * d + Math.cos(a) * l); }
  }
}
// traça a forma no chão isométrico, com tamanho f (0 a 1)
function tracarForma(o, f) {
  const pt = (x, y, k) => { const p = iso(x, y); if (k) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); };
  const elipse = (r) => { const p = iso(o.x, o.y); ctx.moveTo(p.x + r * TW * 0.7071, p.y); ctx.ellipse(p.x, p.y, r * TW * 0.7071, r * TH * 0.7071, 0, 0, Math.PI * 2); };
  ctx.beginPath();
  if (o.f === 'c') elipse(o.r * f);
  else if (o.f === 'a') { elipse(o.r2 + (o.r - o.r2) * f); elipse(o.r2); }
  else if (o.f === 'l') { const c = Math.cos(o.a), s = Math.sin(o.a), L = o.c * f; pt(o.x - s * o.w, o.y + c * o.w); pt(o.x + c * L - s * o.w, o.y + s * L + c * o.w, 1); pt(o.x + c * L + s * o.w, o.y + s * L - c * o.w, 1); pt(o.x + s * o.w, o.y - c * o.w, 1); ctx.closePath(); }
  else { pt(o.x, o.y); for (let k = 0; k <= 10; k++) { const a = o.a - o.w + o.w * 2 * k / 10; pt(o.x + Math.cos(a) * o.c * f, o.y + Math.sin(a) * o.c * f, 1); } ctx.closePath(); }
}
function desenharGolpes(tr) {
  for (const g of ilha.golpes || []) {
    const f = 1 - Math.max(0, g.t / g.t0), pisca = f > 0.75 ? 0.12 * Math.sin(tr / 40) : 0;
    for (const o of g.z) {
      tracarForma(o, 1); ctx.fillStyle = `rgba(255,40,70,${(0.24 + pisca).toFixed(3)})`; ctx.fill('evenodd');
      ctx.strokeStyle = 'rgba(255,190,190,.95)'; ctx.lineWidth = 2.5; ctx.stroke();
      tracarForma(o, Math.max(0.02, f)); ctx.fillStyle = 'rgba(255,40,70,.34)'; ctx.fill('evenodd');
    }
  }
}

// ---------------------------------------------------------------------
//  Controle direcional: aparece onde o dedo arrasta. A base fixa no canto
//  pode ser desligada em 📜 Opções.
// ---------------------------------------------------------------------
const direcional = { id: null, x0: 0, y0: 0, dx: 0, dy: 0, ativo: false, pausa: 0 };
const RAIO_DIR = 44;
const CHAVE_DIR = 'ilha_aurora_direcional';
const direcionalLigado = () => { try { return localStorage.getItem(CHAVE_DIR) !== '0'; } catch (e) { return true; } };
let mostrarDir = direcionalLigado();
const baseDirecional = () => ({ x: 74, y: H - 130 });
function soltarDirecional() {
  if (direcional.ativo) direcional.pausa = 1.2; // não volta correndo para o chefe logo depois de desviar
  direcional.id = null; direcional.ativo = false; direcional.dx = direcional.dy = 0;
}
function iniciarDirecional(e) {
  if (direcional.id != null || !rodando) return;
  direcional.id = e.pointerId; direcional.x0 = e.clientX; direcional.y0 = e.clientY;
  const b = baseDirecional();
  if (mostrarDir && Math.hypot(e.clientX - b.x, e.clientY - b.y) < RAIO_DIR + 14) { direcional.x0 = b.x; direcional.y0 = b.y; moverDirecional(e); }
}
function moverDirecional(e) {
  if (e.pointerId !== direcional.id) return;
  let dx = e.clientX - direcional.x0, dy = e.clientY - direcional.y0;
  const d = Math.hypot(dx, dy);
  if (!direcional.ativo && d < 14) return;
  direcional.ativo = true;
  if (d > RAIO_DIR) { dx *= RAIO_DIR / d; dy *= RAIO_DIR / d; }
  direcional.dx = dx; direcional.dy = dy;
}
// anda na direção do dedo; devolve true se o direcional está em uso
function andarDirecional(dt) {
  direcional.pausa = Math.max(0, direcional.pausa - dt);
  P.andaDir = false;
  if (!direcional.ativo || P.hp <= 0) return false;
  const d = Math.hypot(direcional.dx, direcional.dy);
  if (d < 8) return true;
  desligarAuto('Auto desligado.');
  P.caminho = []; P.coleta = null;
  if (P.alvo && !P.alvo.m) P.alvo = null; // com um monstro no alvo, continua atacando enquanto anda
  const w = deIso(direcional.dx, direcional.dy), n = Math.hypot(w.x, w.y), vel = ATR.velMov * Math.min(1, d / (RAIO_DIR * 0.7));
  const x = P.x, y = P.y;
  moverMob(P, P.x + w.x / n, P.y + w.y / n, vel, dt);
  P.dir = direcional.dx > 0 ? 1 : -1;
  P.andaDir = Math.hypot(P.x - x, P.y - y) > 0.001;
  return true;
}
const jogadorAndando = () => !!(P.andaDir || (P.caminho && P.caminho.length));
function desenharDirecional() {
  if (!direcional.ativo && !mostrarDir) return;
  const b = direcional.ativo ? { x: direcional.x0, y: direcional.y0 } : baseDirecional(), a = direcional.ativo ? 1 : 0.55;
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(7,20,38,.5)'; ctx.strokeStyle = '#7a9be0'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(b.x, b.y, RAIO_DIR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c9d8ff';
  for (let k = 0; k < 4; k++) { const n = k * Math.PI / 2; ctx.save(); ctx.translate(b.x + Math.cos(n) * 33, b.y + Math.sin(n) * 33); ctx.rotate(n); ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(-3, -5); ctx.lineTo(-3, 5); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = '#8a4dff'; ctx.strokeStyle = '#e8ecff'; ctx.beginPath(); ctx.arc(b.x + direcional.dx, b.y + direcional.dy, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.globalAlpha = 1;
}
// ⚔️ ataca o monstro mais perto
function atacarPerto() {
  if (!rodando || P.hp <= 0) return;
  const l = ilha.mobs.filter((m) => !m.morto && !m.remover && Math.hypot(m.x - P.x, m.y - P.y) < 8);
  if (!l.length) { log('Nenhum monstro por perto.', '#94a3b8'); return; }
  direcional.pausa = 0;
  ordemMob(maisPerto(l));
}
function blocoControles() {
  const c = el('div', '<b>Direcional na tela</b><div class="peq">Arrastar o dedo no chão sempre anda. Esta opção mostra ou esconde a base no canto da tela.</div>', 'cartao');
  const bs = el('div', '', 'botoes');
  bs.appendChild(botao(mostrarDir ? 'Esconder' : 'Mostrar', () => { mostrarDir = !mostrarDir; localStorage.setItem(CHAVE_DIR, mostrarDir ? '1' : '0'); redesenharPainel(); }, true));
  c.appendChild(bs); return c;
}
