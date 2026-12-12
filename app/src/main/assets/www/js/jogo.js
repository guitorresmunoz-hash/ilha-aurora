'use strict';
// =====================================================================
//  Jogo: personagem, monstros, combate, coleta, eventos, desenho
// =====================================================================

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, Z = 1;
function redimensionar() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = W * DPR; cv.height = H * DPR;
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  Z = Math.max(0.75, Math.min(1.5, Math.min(W, H) / 470));
}
window.addEventListener('resize', redimensionar);
redimensionar();

const CHAVE_SAVE = 'ilha_aurora_save_v1';
const MAX_INV = 40;

let P = null;          // personagem
let ilha = null;       // ilha atual
let rodando = false;
let tempoIlha = 0, proxEvento = 0, evento = null;
let textos = [], projeteis = [], marcaToque = null;
let cam = { x: 0, y: 0 };

// ---------------------------------------------------------------------
//  Personagem
// ---------------------------------------------------------------------
function novoPersonagem(nome, classe) {
  const p = {
    nome, classe, ouro: 20, ilha: 0, ilhasLib: 1,
    hab: {}, inv: [], equip: {}, hp: 0, x: 0, y: 0,
  };
  for (const h in HABILIDADES) p.hab[h] = { nv: 1, xp: 0 };
  p.equip.arma = novoItem(CLASSES[classe].arma, 1, 0, 1);
  p.inv.push({ mat: 'peixe', qtd: 5 });
  return p;
}

function atributos() {
  const cls = CLASSES[P.classe];
  const s = { vida: 0, dano: 0, danoPct: 0, velAtq: 0, crit: 0, defesa: 0, regen: 0, velMov: 0, coleta: 0, xpPct: 0 };
  let armaDano = 2, pecasConj = 0;
  for (const slot of SLOTS) {
    const it = P.equip[slot];
    if (!it) continue;
    const b = baseItem(it.tipo, it.tier).base;
    if (b.dano) armaDano = b.dano;
    if (b.defesa) s.defesa += b.defesa;
    if (b.vida) s.vida += b.vida;
    for (const a of it.afixos) s[a.k] += a.v;
    if (it.conjunto) pecasConj++;
  }
  for (const bn of CONJUNTO.bonus) if (pecasConj >= bn.pecas) for (const k in bn.af) s[k] += bn.af[k];
  const nv = P.hab.combate.nv;
  return {
    vidaMax: Math.round(cls.vida + cls.vidaNv * (nv - 1) + s.vida),
    dano: (armaDano + s.dano + nv * 0.6) * (1 + s.danoPct / 100),
    defesa: s.defesa,
    crit: (cls.critBase || 5) + s.crit,
    intervalo: cls.intervalo / (1 + s.velAtq / 100),
    regen: 0.4 + s.regen,
    velMov: 3.3 * (1 + s.velMov / 100),
    coleta: 1 + s.coleta / 100,
    xpPct: s.xpPct,
    pecasConj,
  };
}
let ATR = null;
function recalcular() { ATR = atributos(); P.hp = Math.min(P.hp, ATR.vidaMax); }

function ganharXp(hab, qtd) {
  if (hab === 'combate' || true) qtd = Math.round(qtd * (1 + (ATR ? ATR.xpPct : 0) / 100));
  const h = P.hab[hab];
  h.xp += qtd;
  let subiu = false;
  while (h.xp >= xpPara(h.nv) && h.nv < 99) { h.xp -= xpPara(h.nv); h.nv++; subiu = true; }
  if (subiu) {
    aviso(`${HABILIDADES[hab].ic} ${HABILIDADES[hab].nome} nível ${h.nv}!`, '#fde047');
    log(`${HABILIDADES[hab].nome} subiu para o nível ${h.nv}.`, '#fde047');
    if (hab === 'combate') { recalcular(); P.hp = ATR.vidaMax; }
  }
}

// ---------------------------------------------------------------------
//  Inventário
// ---------------------------------------------------------------------
function qtdMat(id) { const e = P.inv.find((x) => x.mat === id); return e ? e.qtd : 0; }
function espacoLivre() { return MAX_INV - P.inv.length; }
function addMat(id, qtd) {
  const e = P.inv.find((x) => x.mat === id);
  if (e) { e.qtd += qtd; return true; }
  if (espacoLivre() <= 0) { log('Mochila cheia!', '#f87171'); return false; }
  P.inv.push({ mat: id, qtd });
  return true;
}
function tirarMat(id, qtd) {
  const e = P.inv.find((x) => x.mat === id);
  if (!e || e.qtd < qtd) return false;
  e.qtd -= qtd;
  if (e.qtd <= 0) P.inv.splice(P.inv.indexOf(e), 1);
  return true;
}
function addItem(item) {
  if (espacoLivre() <= 0) { log('Mochila cheia! Item perdido.', '#f87171'); return false; }
  P.inv.push({ item });
  return true;
}

// ---------------------------------------------------------------------
//  Salvar / carregar
// ---------------------------------------------------------------------
function salvar() {
  if (!P) return;
  try { localStorage.setItem(CHAVE_SAVE, JSON.stringify(P)); } catch (e) { /* sem espaço */ }
}
function carregarSave() {
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE_SAVE));
    if (s && s.classe && s.hab) return s;
  } catch (e) { /* save inválido */ }
  return null;
}

// ---------------------------------------------------------------------
//  Ilhas, monstros e eventos
// ---------------------------------------------------------------------
function entrarIlha(idx, naDoca) {
  ilha = gerarIlha(idx);
  prerenderChao(ilha);
  P.ilha = idx;
  if (naDoca || !andavel(ilha, Math.floor(P.x), Math.floor(P.y))) { P.x = ilha.doca.x + 0.5; P.y = ilha.doca.y + 0.5; }
  for (const s of ilha.spawns) criarMob(s);
  tempoIlha = 0; proxEvento = 150; evento = null;
  P.caminho = []; P.alvo = null; P.coleta = null;
  projeteis = []; textos = [];
  const c = iso(P.x, P.y); cam.x = c.x; cam.y = c.y;
  aviso(`${ILHAS[idx].nome}`, '#5eead4');
  log(`Você chegou à ${ILHAS[idx].nome} (níveis ${ILHAS[idx].nivel}).`, '#5eead4');
}

function criarMob(spawn, def) {
  const d = def || MONSTROS[spawn.mid];
  const m = {
    mid: spawn.mid, d, spawn, x: spawn.x, y: spawn.y, hp: d.vida, hpMax: d.vida, cdAtq: 1, estado: 'parado',
    destino: null, espera: rnd(1, 4), flash: 0, fase: Math.random() * 6, morto: false, volta: 0, chefe: !!d.chefe,
  };
  ilha.mobs.push(m);
  return m;
}

function defGuardiao() {
  const t = ilha.def.tier, ch = MONSTROS[ilha.def.chefe];
  return Object.assign({}, MONSTROS.guardiao, {
    nv: ch.nv + 2, vida: Math.round(ch.vida * 0.75), dano: Math.round(ch.dano * 0.85), def: ch.def, xp: Math.round(ch.xp * 0.6),
    ouro: [ch.ouro[0], ch.ouro[1]], tier: t,
  });
}

function iniciarEvento() {
  // local: tile andável a meia distância da doca
  let local = null;
  for (let k = 0; k < 3000 && !local; k++) {
    const i = (Math.random() * ilha.N) | 0, j = (Math.random() * ilha.N) | 0;
    const q = Math.hypot(i - ilha.doca.x, j - ilha.doca.y) / ilha.maxD;
    if (andavel(ilha, i, j) && q > 0.35 && q < 0.8) local = { x: i, y: j };
  }
  if (!local) return;
  evento = { x: local.x + 0.5, y: local.y + 0.5, fim: tempoIlha + 150, cristais: [], mob: null };
  // cristais em volta
  for (let k = 0; k < 40 && evento.cristais.length < 4; k++) {
    const i = local.x + rndInt(-3, 3), j = local.y + rndInt(-3, 3);
    if (andavel(ilha, i, j) && Math.hypot(i - local.x, j - local.y) > 1.5) {
      const o = addRecurso(ilha, 'cristal', i, j);
      if (acharCaminho(ilha, ilha.doca.x, ilha.doca.y, i + 1, j) || acharCaminho(ilha, ilha.doca.x, ilha.doca.y, i - 1, j) ||
          acharCaminho(ilha, ilha.doca.x, ilha.doca.y, i, j + 1) || acharCaminho(ilha, ilha.doca.x, ilha.doca.y, i, j - 1)) evento.cristais.push(o);
      else removerRecurso(o);
    }
  }
  evento.mob = criarMob({ mid: 'guardiao', x: evento.x, y: evento.y, evento: true }, defGuardiao());
  aviso('✨ Uma Fenda Aurora se abriu! ✨', '#2dd4bf');
  log('EVENTO: uma Fenda Aurora se abriu na ilha! Cristais raros e o Guardião da Aurora apareceram.', '#2dd4bf');
}
function removerRecurso(o) {
  const i = ilha.recursos.indexOf(o);
  if (i >= 0) ilha.recursos.splice(i, 1);
  if (o.forma !== 'pesca') ilha.bloqueio[o.y * ilha.N + o.x] = 0;
}
function encerrarEvento() {
  for (const o of evento.cristais) removerRecurso(o);
  if (evento.mob && !evento.mob.morto) evento.mob.remover = true;
  if (P.coleta && evento.cristais.includes(P.coleta.o)) P.coleta = null;
  if (P.alvo && P.alvo.o && evento.cristais.includes(P.alvo.o)) P.alvo = null;
  log('A Fenda Aurora se fechou.', '#2dd4bf');
  evento = null;
  proxEvento = tempoIlha + 300;
}

// ---------------------------------------------------------------------
//  Combate
// ---------------------------------------------------------------------
function danoCausado(base, def) {
  const crit = Math.random() * 100 < ATR.crit;
  const d = base * rnd(0.85, 1.15) * (crit ? 1.8 : 1) * (100 / (100 + def * 4));
  return { d: Math.max(1, Math.round(d)), crit };
}
function ferirMob(m, base) {
  if (m.morto) return;
  const { d, crit } = danoCausado(base, m.d.def);
  m.hp -= d; m.flash = 0.12;
  if (m.estado !== 'voltando') m.estado = 'caçando';
  texto(m.x, m.y, crit ? d + '!' : d, crit ? '#fde047' : '#fff', m.chefe ? 2 : 1);
  if (m.hp <= 0) matarMob(m);
}
function matarMob(m) {
  m.morto = true; m.volta = m.chefe ? 180 : 25;
  if (P.alvo && P.alvo.m === m) P.alvo = null;
  const d = m.d;
  ganharXp('combate', d.xp);
  const ouro = rndInt(d.ouro[0], d.ouro[1]);
  P.ouro += ouro;
  texto(m.x, m.y - 0.5, `+${ouro} 🪙`, '#fbbf24');
  const tier = d.tier || ilha.def.tier;
  // drop específico do monstro
  if (d.evento) {
    const qc = rndInt(1, 2);
    addMat('cristal', qc); log(`+${qc} ${MATERIAIS.cristal.nome}`, '#2dd4bf');
    const slot = escolher(SLOTS);
    const it = itemConjunto(slot, tier, P.classe);
    if (addItem(it)) { log(`Peça de conjunto: ${it.nomeProprio}!`, '#4ade80'); aviso(`🟩 ${it.nomeProprio}!`, '#4ade80'); }
    addMat('essencia', 3);
  } else if (m.chefe) {
    addMat(d.drop, 6); addMat('essencia', rndInt(3, 5));
    const qtd = rndInt(1, 2);
    for (let i = 0; i < qtd; i++) { const it = itemAleatorio(tier, P.classe, 2); if (addItem(it)) log(`Drop do chefe: ${nomeItem(it)} (${RARIDADES[it.raridade].nome})`, corItem(it)); }
    log(`Você derrotou ${d.nome}!`, '#fde047');
    aviso(`🏆 ${d.nome} derrotado!`, '#fde047');
    if (P.ilhasLib < ILHAS.length && P.ilhasLib === ilha.idx + 1) {
      P.ilhasLib++;
      log(`O barco agora leva à ${ILHAS[ilha.idx + 1].nome}!`, '#5eead4');
    }
  } else {
    if (Math.random() < 0.6) { const q = Math.random() < 0.25 ? 2 : 1; if (addMat(d.drop, q)) texto(m.x, m.y - 1, `+${q} ${MATERIAIS[d.drop].ic}`, '#a7f3d0'); }
    if (Math.random() < 0.12) { addMat('essencia', 1); log('+1 Essência Arcana', '#c4b5fd'); }
    if (Math.random() < 0.05) { const it = itemAleatorio(tier, P.classe); if (addItem(it)) log(`Drop: ${nomeItem(it)} (${RARIDADES[it.raridade].nome})`, corItem(it)); }
  }
  salvar();
}

function atacar(m, mult, area, centro) {
  const cls = CLASSES[P.classe];
  const base = ATR.dano * (mult || 1);
  if (area) {
    const c = centro || m;
    for (const o of ilha.mobs) if (!o.morto && Math.hypot(o.x - c.x, o.y - c.y) < area) ferirMob(o, base);
    return;
  }
  if (cls.projetil) projeteis.push({ x: P.x, y: P.y, alvo: m, dano: base, tipo: cls.projetil, vel: 12 });
  else ferirMob(m, base);
}

function usarHabilidade() {
  if (!rodando || P.cdHab > 0 || P.hp <= 0) return;
  const hb = CLASSES[P.classe].habilidade;
  let alvo = P.alvo && P.alvo.m && !P.alvo.m.morto ? P.alvo.m : null;
  if (!alvo) { // mais próximo no alcance
    let md = 1e9;
    for (const m of ilha.mobs) { const d = Math.hypot(m.x - P.x, m.y - P.y); if (!m.morto && d < md && d < Math.max(3, CLASSES[P.classe].alcance + 1)) { md = d; alvo = m; } }
  }
  if (!hb.emVolta && !alvo) { log('Nenhum alvo por perto.', '#94a3b8'); return; }
  if (!hb.emVolta && Math.hypot(alvo.x - P.x, alvo.y - P.y) > CLASSES[P.classe].alcance + 1) { log('Alvo longe demais.', '#94a3b8'); return; }
  P.cdHab = hb.cd;
  const centro = hb.emVolta ? { x: P.x, y: P.y } : { x: alvo.x, y: alvo.y };
  atacar(alvo, hb.mult, hb.raio, centro);
  ilha.efeitos.push({ tipo: P.classe, x: centro.x, y: centro.y, t: 0.5, r: hb.raio });
  if (alvo && !P.alvo) P.alvo = { m: alvo };
}

function usarCura() {
  if (!rodando || P.hp <= 0) return;
  if (P.hp >= ATR.vidaMax) { log('Sua vida já está cheia.', '#94a3b8'); return; }
  // usa a poção se a vida estiver baixa, senão o melhor peixe
  const ordem = P.hp < ATR.vidaMax * 0.4 ? ['pocao', 'peixeLava', 'truta', 'peixe'] : ['peixe', 'truta', 'peixeLava', 'pocao'];
  for (const id of ordem) if (qtdMat(id) > 0) { comer(id); return; }
  log('Sem comida ou poções! Pesque ou compre no mercador.', '#f87171');
}
function comer(id) {
  const m = MATERIAIS[id];
  if (!tirarMat(id, 1)) return;
  const cura = m.curaPct ? Math.round(ATR.vidaMax * m.curaPct) : m.cura;
  P.hp = Math.min(ATR.vidaMax, P.hp + cura);
  texto(P.x, P.y, `+${cura}`, '#4ade80');
}

function morrer() {
  const perda = Math.floor(P.ouro * 0.1);
  P.ouro -= perda;
  log(`Você caiu! Perdeu ${perda} de ouro e voltou para a doca.`, '#f87171');
  aviso('Você caiu!', '#f87171');
  P.x = ilha.doca.x + 0.5; P.y = ilha.doca.y + 0.5;
  P.hp = ATR.vidaMax; P.caminho = []; P.alvo = null; P.coleta = null;
  for (const m of ilha.mobs) if (m.estado === 'caçando') m.estado = 'voltando';
  salvar();
}

// ---------------------------------------------------------------------
//  Movimento e ordens do jogador
// ---------------------------------------------------------------------
function irPara(tx, ty) {
  const cam2 = acharCaminho(ilha, Math.floor(P.x), Math.floor(P.y), tx, ty);
  if (cam2) { P.caminho = cam2; return true; }
  return false;
}
// vai até o tile andável vizinho mais próximo de (ox, oy)
function irAoLado(ox, oy) {
  const viz = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) {
    const i = ox + dx, j = oy + dy;
    if (andavel(ilha, i, j)) viz.push({ i, j, d: Math.hypot(i + 0.5 - P.x, j + 0.5 - P.y) });
  }
  viz.sort((a, b) => a.d - b.d);
  for (const v of viz) {
    if (Math.floor(P.x) === v.i && Math.floor(P.y) === v.j) { P.caminho = []; return true; }
    if (irPara(v.i, v.j)) return true;
  }
  return false;
}
function pertoDe(ox, oy) { return Math.abs(Math.floor(P.x) - ox) <= 1 && Math.abs(Math.floor(P.y) - oy) <= 1; }

function ordemMob(m) {
  P.alvo = { m }; P.coleta = null; P.repath = 0;
}
function ordemRecurso(o) {
  const d = RECURSOS[o.rid];
  if (o.cargas <= 0) { log(`${d.nome} esgotado. Volta em alguns segundos.`, '#94a3b8'); return; }
  if (P.hab[d.hab].nv < d.nv) { log(`Precisa de ${HABILIDADES[d.hab].nome} nível ${d.nv}.`, '#f87171'); return; }
  P.alvo = { o }; P.coleta = null;
  if (!pertoDe(o.x, o.y)) irAoLado(o.x, o.y); else P.caminho = [];
}
function ordemPredio(p) {
  P.alvo = { p }; P.coleta = null;
  if (!pertoDe(p.x, p.y)) irAoLado(p.x, p.y); else P.caminho = [];
}

// ---------------------------------------------------------------------
//  Atualização
// ---------------------------------------------------------------------
function atualizar(dt) {
  tempoIlha += dt;
  P.cdAtq = Math.max(0, (P.cdAtq || 0) - dt);
  P.cdHab = Math.max(0, (P.cdHab || 0) - dt);
  P.semDano = (P.semDano || 0) + dt;
  P.hp = Math.min(ATR.vidaMax, P.hp + ATR.regen * (P.semDano > 6 ? 4 : 1) * dt);

  // ----- jogador: alvo -----
  const a = P.alvo;
  if (a && a.m) {
    const m = a.m;
    if (m.morto || m.remover) P.alvo = null;
    else {
      const d = Math.hypot(m.x - P.x, m.y - P.y), alc = CLASSES[P.classe].alcance;
      if (d <= alc) {
        P.caminho = [];
        if (P.cdAtq <= 0) { P.cdAtq = ATR.intervalo; atacar(m); P.animAtq = 0.2; }
      } else {
        P.repath = (P.repath || 0) - dt;
        if (P.repath <= 0 || !P.caminho.length) { P.repath = 0.4; if (!irAoLado(Math.floor(m.x), Math.floor(m.y))) irPara(Math.floor(m.x), Math.floor(m.y)); }
      }
    }
  } else if (a && a.o) {
    const o = a.o;
    if (!ilha.recursos.includes(o) || o.cargas <= 0) { P.alvo = null; P.coleta = null; }
    else if (!P.caminho.length && pertoDe(o.x, o.y)) {
      const d = RECURSOS[o.rid];
      if (!P.coleta) P.coleta = { o, p: 0 };
      P.coleta.p += dt * ATR.coleta * (1 + P.hab[d.hab].nv * 0.02) / d.tempo;
      if (P.coleta.p >= 1) {
        P.coleta.p = 0;
        if (addMat(d.item, 1)) {
          texto(o.x + 0.5, o.y + 0.5, `+1 ${MATERIAIS[d.item].ic}`, '#a7f3d0');
          ganharXp(d.hab, d.xp);
          if (d.forma !== 'pesca') o.cargas--;
          if (o.cargas <= 0) { o.volta = d.evento ? 1e9 : 30; P.alvo = null; P.coleta = null; }
        } else { P.alvo = null; P.coleta = null; }
      }
    }
  } else if (a && a.p && !P.caminho.length && pertoDe(a.p.x, a.p.y)) {
    P.alvo = null;
    abrirPredio(a.p.tipo);
  }

  // ----- movimento ao longo do caminho -----
  if (P.caminho.length) {
    P.coleta = null;
    const alvoP = P.caminho[0];
    const dx = alvoP.x - P.x, dy = alvoP.y - P.y, d = Math.hypot(dx, dy), passo = ATR.velMov * dt;
    if (d <= passo) { P.x = alvoP.x; P.y = alvoP.y; P.caminho.shift(); }
    else { P.x += (dx / d) * passo; P.y += (dy / d) * passo; }
    const sdx = (dx - dy); if (Math.abs(sdx) > 0.01) P.dir = sdx > 0 ? 1 : -1;
    P.anda = (P.anda || 0) + dt * 10;
  } else P.anda = 0;

  // ----- monstros -----
  for (const m of ilha.mobs) atualizarMob(m, dt);
  ilha.mobs = ilha.mobs.filter((m) => !m.remover);

  // ----- recursos que voltam -----
  for (const o of ilha.recursos) if (o.cargas <= 0 && o.volta < 1e8) {
    o.volta -= dt;
    if (o.volta <= 0) o.cargas = rndInt(RECURSOS[o.rid].cargas[0], RECURSOS[o.rid].cargas[1]);
  }

  // ----- projéteis -----
  for (const p of projeteis) {
    const m = p.alvo, dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy), s = p.vel * dt;
    if (m.morto || d <= s) { if (!m.morto) ferirMob(m, p.dano); p.fim = true; }
    else { p.x += (dx / d) * s; p.y += (dy / d) * s; }
  }
  projeteis = projeteis.filter((p) => !p.fim);

  // ----- evento -----
  if (!evento && tempoIlha >= proxEvento) iniciarEvento();
  if (evento && (tempoIlha >= evento.fim || (evento.mob.morto && evento.cristais.every((o) => o.cargas <= 0)))) encerrarEvento();

  for (const t of textos) { t.t -= dt; t.dy -= 26 * dt; }
  textos = textos.filter((t) => t.t > 0);
  for (const e of ilha.efeitos) e.t -= dt;
  ilha.efeitos = ilha.efeitos.filter((e) => e.t > 0);
  if (marcaToque) { marcaToque.t -= dt; if (marcaToque.t <= 0) marcaToque = null; }

  const c = iso(P.x, P.y);
  cam.x += (c.x - cam.x) * Math.min(1, dt * 8);
  cam.y += (c.y - cam.y) * Math.min(1, dt * 8);
}

function moverMob(m, tx, ty, vel, dt) {
  const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy);
  if (d < 0.05) return true;
  const s = Math.min(d, vel * dt), nx = m.x + (dx / d) * s, ny = m.y + (dy / d) * s;
  const ok = (x, y) => andavel(ilha, Math.floor(x), Math.floor(y)) || (Math.floor(x) === Math.floor(m.x) && Math.floor(y) === Math.floor(m.y));
  if (ok(nx, ny)) { m.x = nx; m.y = ny; }
  else if (ok(nx, m.y)) m.x = nx;
  else if (ok(m.x, ny)) m.y = ny;
  else return true; // travou
  m.dir = (dx - dy) > 0 ? 1 : -1;
  return false;
}

function atualizarMob(m, dt) {
  if (m.morto) {
    if (m.spawn.evento) { m.remover = true; return; }
    m.volta -= dt;
    if (m.volta <= 0) { m.morto = false; m.hp = m.hpMax; m.x = m.spawn.x; m.y = m.spawn.y; m.estado = 'parado'; }
    return;
  }
  m.flash = Math.max(0, m.flash - dt);
  m.fase += dt * 6;
  m.cdAtq = Math.max(0, m.cdAtq - dt);
  const dP = Math.hypot(P.x - m.x, P.y - m.y), dS = Math.hypot(m.spawn.x - m.x, m.spawn.y - m.y);
  const vel = m.d.vel;
  if (m.estado === 'parado' || m.estado === 'andando') {
    if (m.d.agressivo && dP < (m.chefe ? 5 : 4) && P.hp > 0) m.estado = 'caçando';
    else if (m.estado === 'parado') { m.espera -= dt; if (m.espera <= 0) { m.estado = 'andando'; m.destino = { x: m.spawn.x + rnd(-2.5, 2.5), y: m.spawn.y + rnd(-2.5, 2.5) }; } }
    else if (moverMob(m, m.destino.x, m.destino.y, vel * 0.4, dt)) { m.estado = 'parado'; m.espera = rnd(2, 5); }
  } else if (m.estado === 'caçando') {
    if (dS > (m.chefe ? 7 : 9) || P.hp <= 0) { m.estado = 'voltando'; return; }
    if (dP > 0.9) moverMob(m, P.x, P.y, vel, dt);
    if (dP < 1.2 && m.cdAtq <= 0) {
      m.cdAtq = m.chefe ? 2.0 : 1.6; m.animAtq = 0.2;
      const d = Math.max(1, Math.round(m.d.dano * rnd(0.85, 1.15) * (100 / (100 + ATR.defesa * 2))));
      P.hp -= d; P.semDano = 0;
      texto(P.x, P.y, '-' + d, '#f87171');
      if (P.hp <= 0) morrer();
    }
  } else if (m.estado === 'voltando') {
    m.hp = Math.min(m.hpMax, m.hp + m.hpMax * 0.2 * dt);
    if (moverMob(m, m.spawn.x, m.spawn.y, vel * 1.3, dt) || dS < 0.3) { m.x = m.spawn.x; m.y = m.spawn.y; m.estado = 'parado'; m.espera = 2; }
  }
  if (m.animAtq) m.animAtq = Math.max(0, m.animAtq - dt);
}

function texto(x, y, txt, cor, esc) {
  if (textos.length > 60) textos.shift();
  textos.push({ x, y, dy: 0, txt, cor, t: 1, esc: esc || 1 });
}

// ---------------------------------------------------------------------
//  Toque na tela
// ---------------------------------------------------------------------
function telaParaMundo(sx, sy) { return { x: (sx - W / 2) / Z + cam.x, y: (sy - H / 2) / Z + cam.y }; }
let toqueIni = null;
cv.addEventListener('pointerdown', (e) => { toqueIni = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointerup', (e) => {
  if (!toqueIni || !rodando) return;
  if (Math.hypot(e.clientX - toqueIni.x, e.clientY - toqueIni.y) > 14) return;
  toqueIni = null;
  tocar(e.clientX, e.clientY);
});

function tocar(sx, sy) {
  if (P.hp <= 0) return;
  const w = telaParaMundo(sx, sy);
  // 1) monstro
  let melhor = null, md = 34;
  for (const m of ilha.mobs) {
    if (m.morto) continue;
    const p = iso(m.x, m.y), esc = m.d.escala || 1;
    const d = Math.hypot(p.x - w.x, p.y - 14 * esc - w.y) / esc;
    if (d < md) { md = d; melhor = m; }
  }
  if (melhor) { ordemMob(melhor); return; }
  // 2) recurso ou prédio
  let obj = null; md = 30;
  for (const o of ilha.recursos) {
    const p = iso(o.x + 0.5, o.y + 0.5), alt = o.forma === 'arvore' ? 30 : o.forma === 'pesca' ? 0 : 10;
    const d = Math.hypot(p.x - w.x, p.y - alt - w.y);
    if (d < md) { md = d; obj = { o }; }
  }
  for (const pr of ilha.predios) {
    const p = iso(pr.x + 0.5, pr.y + 0.5);
    const d = Math.hypot(p.x - w.x, p.y - 22 - w.y);
    if (d < 40 && d < md + 10) { md = d; obj = { p: pr }; }
  }
  if (obj && obj.o) { ordemRecurso(obj.o); return; }
  if (obj && obj.p) { ordemPredio(obj.p); return; }
  // 3) chão
  const t = deIso(w.x, w.y), i = Math.floor(t.x), j = Math.floor(t.y);
  if (andavel(ilha, i, j)) {
    P.alvo = null; P.coleta = null;
    if (irPara(i, j)) marcaToque = { x: i + 0.5, y: j + 0.5, t: 0.6 };
  }
}

// ---------------------------------------------------------------------
//  Desenho
// ---------------------------------------------------------------------
function desenhar(tempoReal) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const ag = ilha.def.cores.agua;
  ctx.fillStyle = `rgb(${ag[0] * 0.6},${ag[1] * 0.6},${ag[2] * 0.6})`;
  ctx.fillRect(0, 0, W, H);
  ctx.setTransform(DPR * Z, 0, 0, DPR * Z, DPR * (W / 2 - cam.x * Z), DPR * (H / 2 - cam.y * Z));
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(ilha.chao.cv, -ilha.chao.ox, 0);

  // brilho na água
  const vis = { x0: cam.x - W / 2 / Z - 40, x1: cam.x + W / 2 / Z + 40, y0: cam.y - H / 2 / Z - 60, y1: cam.y + H / 2 / Z + 60 };
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2;
  for (let k = 0; k < 18; k++) {
    const sx = vis.x0 + ((k * 137 + tempoReal * 0.01) % (vis.x1 - vis.x0)), sy = vis.y0 + ((k * 89) % (vis.y1 - vis.y0));
    const t = deIso(sx, sy);
    if (ilha.terra(Math.floor(t.x), Math.floor(t.y))) continue;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 10 + Math.sin(tempoReal / 400 + k) * 4, sy); ctx.stroke();
  }

  // fenda do evento
  if (evento) {
    const p = iso(evento.x, evento.y), pul = 1 + Math.sin(tempoReal / 200) * 0.08;
    const g = ctx.createRadialGradient(p.x, p.y, 5, p.x, p.y, 90 * pul);
    g.addColorStop(0, 'rgba(45,212,191,.55)'); g.addColorStop(1, 'rgba(45,212,191,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, p.y, 110 * pul, 55 * pul, 0, 0, Math.PI * 2); ctx.fill();
  }
  // marca de toque
  if (marcaToque) {
    const p = iso(marcaToque.x, marcaToque.y);
    ctx.strokeStyle = `rgba(253,224,71,${marcaToque.t})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 14 * (1.4 - marcaToque.t), 7 * (1.4 - marcaToque.t), 0, 0, Math.PI * 2); ctx.stroke();
  }
  // efeitos de habilidade (no chão)
  for (const e of ilha.efeitos) {
    const p = iso(e.x, e.y), r = e.r * TW / 2 * 1.1;
    const cor = e.tipo === 'mago' ? '249,115,22' : e.tipo === 'arqueiro' ? '134,239,172' : '226,232,240';
    ctx.fillStyle = `rgba(${cor},${e.t * 0.8})`;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r / 2, 0, 0, Math.PI * 2); ctx.fill();
  }

  // objetos ordenados por profundidade
  const lista = [];
  const dentro = (x, y) => { const p = iso(x, y); return p.x > vis.x0 && p.x < vis.x1 && p.y > vis.y0 && p.y < vis.y1 + 60; };
  for (const o of ilha.recursos) if (dentro(o.x + 0.5, o.y + 0.5)) lista.push({ z: o.x + o.y + 1, f: () => desenharRecurso(o, tempoReal) });
  for (const pr of ilha.predios) lista.push({ z: pr.x + pr.y + 1, f: () => desenharPredio(pr, tempoReal) });
  for (const m of ilha.mobs) if (!m.morto && dentro(m.x, m.y)) lista.push({ z: m.x + m.y, f: () => desenharMob(m) });
  lista.push({ z: P.x + P.y, f: desenharJogador });
  lista.sort((a, b) => a.z - b.z);
  for (const it of lista) it.f();

  // projéteis
  for (const p of projeteis) {
    const s = iso(p.x, p.y);
    if (p.tipo === 'magia') {
      ctx.fillStyle = 'rgba(196,181,253,.5)'; ctx.beginPath(); ctx.arc(s.x, s.y - 18, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ede9fe'; ctx.beginPath(); ctx.arc(s.x, s.y - 18, 4.5, 0, Math.PI * 2); ctx.fill();
    } else {
      const t = iso(p.alvo.x, p.alvo.y), an = Math.atan2(t.y - s.y, t.x - s.x);
      ctx.save(); ctx.translate(s.x, s.y - 16); ctx.rotate(an);
      ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(8, 0); ctx.stroke();
      ctx.restore();
    }
  }
  // textos flutuantes
  ctx.textAlign = 'center';
  for (const t of textos) {
    const p = iso(t.x, t.y);
    ctx.globalAlpha = Math.min(1, t.t * 2);
    ctx.font = `bold ${Math.round(13 * t.esc)}px sans-serif`;
    ctx.fillStyle = '#000'; ctx.fillText(t.txt, p.x + 1, p.y - 34 + t.dy + 1);
    ctx.fillStyle = t.cor; ctx.fillText(t.txt, p.x, p.y - 34 + t.dy);
  }
  ctx.globalAlpha = 1;
}

function sombra(x, y, r) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y, r, r / 2, 0, 0, Math.PI * 2); ctx.fill(); }

function desenharRecurso(o, tr) {
  const d = RECURSOS[o.rid], p = iso(o.x + 0.5, o.y + 0.5);
  const sel = P.alvo && P.alvo.o === o;
  if (d.forma === 'arvore') {
    sombra(p.x, p.y, 16);
    ctx.fillStyle = '#5b3a1e'; ctx.fillRect(p.x - 3, p.y - 16, 6, 16);
    if (o.cargas > 0) {
      const balanco = sel && P.coleta ? Math.sin(tr / 60) * 2 : 0;
      ctx.fillStyle = d.cor;
      ctx.beginPath(); ctx.arc(p.x + balanco, p.y - 26, 15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x - 8 + balanco, p.y - 20, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x + 9 + balanco, p.y - 19, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(p.x - 4 + balanco, p.y - 31, 6, 0, Math.PI * 2); ctx.fill();
    } else { ctx.fillStyle = '#7c5530'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 16, 4, 2, 0, 0, Math.PI * 2); ctx.fill(); }
  } else if (d.forma === 'rocha' || d.forma === 'cristal') {
    sombra(p.x, p.y, 15);
    if (d.forma === 'cristal') {
      if (o.cargas <= 0) return;
      const br = 0.6 + Math.sin(tr / 250 + o.var * 6) * 0.3;
      ctx.fillStyle = `rgba(45,212,191,${br * 0.35})`; ctx.beginPath(); ctx.arc(p.x, p.y - 14, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5eead4';
      for (const [dx, h, w] of [[-7, 22, 6], [0, 30, 7], [7, 18, 6]]) { ctx.beginPath(); ctx.moveTo(p.x + dx - w, p.y); ctx.lineTo(p.x + dx, p.y - h); ctx.lineTo(p.x + dx + w, p.y); ctx.fill(); }
      ctx.fillStyle = '#ccfbf1'; ctx.beginPath(); ctx.moveTo(p.x - 2, p.y - 4); ctx.lineTo(p.x, p.y - 26); ctx.lineTo(p.x + 2, p.y - 4); ctx.fill();
      return;
    }
    ctx.fillStyle = '#6b7280';
    ctx.beginPath(); ctx.moveTo(p.x - 16, p.y); ctx.lineTo(p.x - 11, p.y - 14); ctx.lineTo(p.x + 2, p.y - 19); ctx.lineTo(p.x + 14, p.y - 10); ctx.lineTo(p.x + 16, p.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9ca3af'; ctx.beginPath(); ctx.moveTo(p.x - 11, p.y - 14); ctx.lineTo(p.x + 2, p.y - 19); ctx.lineTo(p.x + 4, p.y - 10); ctx.lineTo(p.x - 6, p.y - 7); ctx.fill();
    if (o.cargas > 0) {
      ctx.fillStyle = d.cor;
      ctx.fillRect(p.x - 6, p.y - 12, 5, 4); ctx.fillRect(p.x + 5, p.y - 7, 5, 4); ctx.fillRect(p.x - 2, p.y - 4, 4, 3);
    }
  } else if (d.forma === 'pesca') {
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) {
      const f = ((tr / 1200 + k / 3 + o.var) % 1);
      ctx.globalAlpha = 1 - f;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 4 + f * 18, (4 + f * 18) / 2, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(p.x + Math.sin(tr / 500 + o.var * 9) * 6, p.y + 2, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (sel && P.coleta) {
    ctx.fillStyle = '#000a'; ctx.fillRect(p.x - 18, p.y - 50, 36, 5);
    ctx.fillStyle = '#4ade80'; ctx.fillRect(p.x - 18, p.y - 50, 36 * P.coleta.p, 5);
  }
}

function desenharPredio(pr, tr) {
  const p = iso(pr.x + 0.5, pr.y + 0.5);
  if (pr.tipo === 'barco') {
    const b = Math.sin(tr / 600) * 2;
    ctx.fillStyle = '#6b3f1d';
    ctx.beginPath(); ctx.moveTo(p.x - 26, p.y - 6 + b); ctx.lineTo(p.x + 26, p.y - 6 + b); ctx.lineTo(p.x + 18, p.y + 8 + b); ctx.lineTo(p.x - 18, p.y + 8 + b); ctx.fill();
    ctx.fillStyle = '#4a2a12'; ctx.fillRect(p.x - 1.5, p.y - 44 + b, 3, 38);
    ctx.fillStyle = '#f1f5f9'; ctx.beginPath(); ctx.moveTo(p.x + 2, p.y - 42 + b); ctx.lineTo(p.x + 22, p.y - 14 + b); ctx.lineTo(p.x + 2, p.y - 12 + b); ctx.fill();
    rotulo('⛵ Barco', p.x, p.y - 50);
    return;
  }
  sombra(p.x, p.y, 28);
  // caixa isométrica
  const w = 24, h = pr.tipo === 'forja' ? 26 : 20;
  const parede = pr.tipo === 'forja' ? ['#57534e', '#44403c'] : ['#a16207', '#854d0e'];
  ctx.fillStyle = parede[0];
  ctx.beginPath(); ctx.moveTo(p.x - w, p.y - 4); ctx.lineTo(p.x, p.y + 8); ctx.lineTo(p.x, p.y + 8 - h); ctx.lineTo(p.x - w, p.y - 4 - h); ctx.fill();
  ctx.fillStyle = parede[1];
  ctx.beginPath(); ctx.moveTo(p.x + w, p.y - 4); ctx.lineTo(p.x, p.y + 8); ctx.lineTo(p.x, p.y + 8 - h); ctx.lineTo(p.x + w, p.y - 4 - h); ctx.fill();
  // telhado
  const topo = p.y - 4 - h;
  ctx.fillStyle = pr.tipo === 'forja' ? '#7f1d1d' : '#dc2626';
  ctx.beginPath(); ctx.moveTo(p.x - w - 4, topo + 2); ctx.lineTo(p.x, topo - 18); ctx.lineTo(p.x + w + 4, topo + 2); ctx.lineTo(p.x, topo + 14); ctx.fill();
  if (pr.tipo === 'mercador') { ctx.fillStyle = '#fef3c7'; ctx.beginPath(); ctx.moveTo(p.x - 12, topo + 7); ctx.lineTo(p.x, topo - 11); ctx.lineTo(p.x + 3, topo + 12); ctx.fill(); }
  if (pr.tipo === 'forja') {
    ctx.fillStyle = '#292524'; ctx.fillRect(p.x + 8, topo - 20, 7, 16);
    for (let k = 0; k < 3; k++) {
      const f = (tr / 1500 + k / 3) % 1;
      ctx.fillStyle = `rgba(200,200,200,${0.4 * (1 - f)})`;
      ctx.beginPath(); ctx.arc(p.x + 11 + f * 8, topo - 22 - f * 26, 4 + f * 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = `rgba(251,146,60,${0.6 + Math.sin(tr / 150) * 0.3})`; ctx.fillRect(p.x - 14, p.y - 12, 8, 8);
  }
  rotulo(pr.tipo === 'forja' ? '🔨 Forja' : '💰 Mercador', p.x, topo - 22);
}
function rotulo(txt, x, y) {
  ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#000a'; const w = ctx.measureText(txt).width + 10;
  ctx.fillRect(x - w / 2, y - 11, w, 15);
  ctx.fillStyle = '#fff'; ctx.fillText(txt, x, y);
}

function desenharMob(m) {
  const p = iso(m.x, m.y), esc = m.d.escala || 1, cor = m.flash > 0 ? '#ffffff' : m.d.cor;
  const bob = Math.sin(m.fase) * 1.5, ataque = m.animAtq ? 4 : 0;
  sombra(p.x, p.y, 12 * esc);
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(esc * (m.dir || 1), esc);
  ctx.fillStyle = cor;
  const olhos = (y, sep, c) => { ctx.fillStyle = c || '#111'; ctx.fillRect(2, y, 3, 3); ctx.fillRect(2 + sep, y, 3, 3); };
  switch (m.d.forma) {
    case 'gosma': {
      const ach = 1 + Math.sin(m.fase * 1.5) * 0.12;
      ctx.beginPath(); ctx.ellipse(0, -8 * ach, 12 / ach, 9 * ach, 0, Math.PI, 0); ctx.lineTo(12, 0); ctx.lineTo(-12, 0); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.arc(-4, -12 * ach, 3, 0, Math.PI * 2); ctx.fill();
      olhos(-10 * ach, 5); break;
    }
    case 'carang': {
      ctx.beginPath(); ctx.ellipse(0, -8 + bob * 0.3, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(14 + ataque, -14, 5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(-14, -14, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = cor; ctx.lineWidth = 2;
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(k * 6, -4); ctx.lineTo(k * 9, 2); ctx.stroke(); }
      olhos(-16, 5); if (m.chefe) { ctx.fillStyle = '#fbbf24'; ctx.fillRect(-6, -22, 12, 4); ctx.fillRect(-6, -26, 3, 4); ctx.fillRect(-1.5, -27, 3, 5); ctx.fillRect(3, -26, 3, 4); }
      break;
    }
    case 'lobo': {
      ctx.beginPath(); ctx.ellipse(-2, -12 + bob * 0.4, 13, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(11 + ataque, -17 + bob * 0.4, 7, 5.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(8 + ataque, -21); ctx.lineTo(10 + ataque, -27); ctx.lineTo(13 + ataque, -21); ctx.fill();
      ctx.fillRect(-10, -7, 3, 7); ctx.fillRect(4, -7, 3, 7); ctx.fillRect(-4, -7, 3, 6);
      ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(-22, -18 + Math.sin(m.fase) * 3); ctx.lineTo(-14, -10); ctx.fill();
      ctx.fillStyle = m.chefe ? '#fde047' : '#111'; ctx.fillRect(13 + ataque, -19, 2.5, 2.5); break;
    }
    case 'humano': {
      ctx.fillRect(-5, -22 + bob * 0.4, 10, 14);
      ctx.fillRect(-5, -8, 3, 8); ctx.fillRect(2, -8, 3, 8);
      ctx.beginPath(); ctx.arc(0, -27 + bob * 0.4, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(5, -20, 8 + ataque, 3);
      olhos(-29 + bob * 0.4, 0, m.mid === 'diabrete' ? '#f97316' : '#111'); break;
    }
    case 'aranha': {
      ctx.strokeStyle = cor; ctx.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        const pe = Math.sin(m.fase + k) * 2;
        ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-10 - k * 2, -14 + k * 3 + pe); ctx.lineTo(-14 - k * 2, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(10 + k * 2, -14 + k * 3 - pe); ctx.lineTo(14 + k * 2, 0); ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(-4, -10, 9, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(7, -9, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444'; ctx.fillRect(8, -11, 2, 2); ctx.fillRect(11, -11, 2, 2); break;
    }
    case 'golem': {
      ctx.fillRect(-11, -26 + bob * 0.3, 22, 18);
      ctx.fillRect(-10, -8, 7, 8); ctx.fillRect(3, -8, 7, 8);
      ctx.fillRect(-17, -24, 6, 14); ctx.fillRect(11 + ataque, -24, 6, 14);
      ctx.fillRect(-6, -35 + bob * 0.3, 12, 10);
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(-11, -14, 22, 3);
      const brilho = m.d.evento ? '#ccfbf1' : m.chefe ? '#38bdf8' : '#fbbf24';
      ctx.fillStyle = brilho; ctx.fillRect(-3, -31 + bob * 0.3, 2.5, 2.5); ctx.fillRect(2, -31 + bob * 0.3, 2.5, 2.5);
      if (m.d.evento) { ctx.fillStyle = 'rgba(45,212,191,.5)'; ctx.fillRect(-5, -22, 10, 8); }
      break;
    }
  }
  ctx.restore();
  // barra de vida e nome
  const topo = p.y - (m.d.forma === 'golem' ? 40 : m.d.forma === 'humano' ? 36 : 28) * esc;
  if (m.hp < m.hpMax || m.chefe || (P.alvo && P.alvo.m === m)) {
    ctx.fillStyle = '#000b'; ctx.fillRect(p.x - 16 * Math.min(esc, 1.6), topo - 6, 32 * Math.min(esc, 1.6), 4);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(p.x - 16 * Math.min(esc, 1.6), topo - 6, 32 * Math.min(esc, 1.6) * Math.max(0, m.hp / m.hpMax), 4);
  }
  if (m.chefe) rotulo(`${m.d.nome} (Nv ${m.d.nv})`, p.x, topo - 10);
  if (P.alvo && P.alvo.m === m) {
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 15 * esc, 7.5 * esc, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function desenharJogador() {
  const p = iso(P.x, P.y), cls = CLASSES[P.classe];
  const pulo = Math.abs(Math.sin(P.anda || 0)) * 2.5, atq = P.animAtq ? 1 : 0;
  sombra(p.x, p.y, 11);
  ctx.save(); ctx.translate(p.x, p.y - pulo); ctx.scale(P.dir || 1, 1);
  const pernas = Math.sin(P.anda || 0) * 3;
  ctx.fillStyle = '#1f2937'; ctx.fillRect(-5, -9, 4, 9 + pernas * 0.3); ctx.fillRect(1, -9, 4, 9 - pernas * 0.3);
  ctx.fillStyle = cls.cor; ctx.fillRect(-7, -24, 14, 16);
  if (P.equip.peito) { ctx.fillStyle = corItem(P.equip.peito); ctx.globalAlpha = 0.5; ctx.fillRect(-7, -24, 14, 5); ctx.globalAlpha = 1; }
  ctx.fillStyle = '#fcd9b6'; ctx.beginPath(); ctx.arc(1, -30, 6, 0, Math.PI * 2); ctx.fill();
  if (P.classe === 'mago') { ctx.fillStyle = '#4c1d95'; ctx.beginPath(); ctx.moveTo(-8, -32); ctx.lineTo(2, -48); ctx.lineTo(9, -32); ctx.fill(); }
  else if (P.classe === 'guerreiro') { ctx.fillStyle = '#9ca3af'; ctx.beginPath(); ctx.arc(1, -32, 7, Math.PI, 0); ctx.fill(); ctx.fillRect(-6, -32, 14, 2); }
  else { ctx.fillStyle = '#14532d'; ctx.beginPath(); ctx.arc(0, -32, 7, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); }
  ctx.fillStyle = '#111'; ctx.fillRect(3, -31, 2, 2);
  // arma
  ctx.save(); ctx.translate(8, -18); ctx.rotate(atq ? -0.9 : 0.2);
  if (P.classe === 'guerreiro') { ctx.fillStyle = '#e5e7eb'; ctx.fillRect(-1.5, -20, 3, 20); ctx.fillStyle = '#78350f'; ctx.fillRect(-4, -1, 8, 3); }
  else if (P.classe === 'mago') { ctx.fillStyle = '#78350f'; ctx.fillRect(-1, -22, 2.5, 30); ctx.fillStyle = '#a78bfa'; ctx.beginPath(); ctx.arc(0, -24, 4, 0, Math.PI * 2); ctx.fill(); }
  else { ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(-4, -6, 12, -1.2, 1.2); ctx.stroke(); ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(0, 5); ctx.stroke(); }
  ctx.restore();
  ctx.restore();
  if (P.animAtq) P.animAtq = Math.max(0, P.animAtq - 1 / 60);
  // nome
  ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#000'; ctx.fillText(P.nome, p.x + 1, p.y - 51);
  ctx.fillStyle = '#e0f2fe'; ctx.fillText(P.nome, p.x, p.y - 52);
}
