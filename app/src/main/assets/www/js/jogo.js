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

const CHAVE_SAVE = 'ilha_aurora_save_v1'; // cada personagem tem a sua (ver personagens.js)
const MAX_INV = 40; // por aba (ver venda.js)

let P = null;          // personagem
let ilha = null;       // ilha atual
let rodando = false;
let tempoIlha = 0, proxEvento = 0, evento = null;
let textos = [], projeteis = [], marcaToque = null;
let cam = { x: 0, y: 0 };
let quedaNoAtlas = false;
let predioSel = null; // prédio tocado uma vez, esperando o 2º toque

// ---------------------------------------------------------------------
//  Personagem
// ---------------------------------------------------------------------
function novoPersonagem(nome, classe) {
  const p = {
    nome, classe, ouro: 20, ilha: 0, ilhasLib: 1,
    hab: {}, inv: [], equip: {}, hp: 0, x: 0, y: 0, atr: {}, pontos: 3, missoes: {}, abismo: 0, pets: {}, petAtivo: null,
    passivas: {}, maestria: {}, arvV: 2, bau: [], bauEsp: BAU_INICIAL, autoVenda: limparAutoVenda(),
    stats: Object.assign({}, STATS_BASE), conq: {}, diario: null, tut: 0, atlas: atlasNovo(), barra: limparBarra(null, classe),
  };
  for (const h in HABILIDADES) p.hab[h] = { nv: 1, xp: 0 };
  for (const a in ATRIBUTOS) p.atr[a] = 0;
  p.equip.arma = novoItem(CLASSES[classe].arma, 1, 0, 1);
  p.inv.push({ mat: 'peixeAssado', qtd: 5 });
  return p;
}

// Atualiza saves de versões antigas
function migrarSave(p) {
  if (p.hab.corte) { p.hab.lenhador = p.hab.corte; delete p.hab.corte; }
  for (const h in HABILIDADES) if (!p.hab[h]) p.hab[h] = { nv: 1, xp: 0 };
  if (!p.atr) {
    p.atr = {};
    let niveis = 0;
    for (const h in p.hab) niveis += p.hab[h].nv - 1;
    p.pontos = 3 + niveis;
  }
  for (const a in ATRIBUTOS) if (p.atr[a] == null) p.atr[a] = 0;
  if (!p.missoes) p.missoes = {};
  if (p.abismo == null) p.abismo = 0;
  if (!p.pets) { p.pets = {}; p.petAtivo = null; }
  p.stats = Object.assign({}, STATS_BASE, p.stats);
  if (!p.conq) p.conq = {};
  if (!p.passivas) p.passivas = {};
  if (!p.maestria) p.maestria = {};
  p.barra = limparBarra(p.barra, p.classe);
  if (!p.bau) { p.bau = []; p.bauEsp = BAU_INICIAL; }
  if (p.abismo > 0 && p.ilhasLib < 4) p.ilhasLib = 4; // já venceu o Wyrm: a Ilha Áurea está aberta
  p.autoVenda = limparAutoVenda(p.autoVenda);
  migrarAtlas(p);
  if (p.tut == null) p.tut = TUT_FIM; // quem já jogava não precisa do tutorial
  return p;
}

// Agilidade e Sorte rendem cada vez menos depois de 150 pontos (o efeito para em 250)
const rendeAtr = (v) => (v <= 150 ? v : 150 + 100 * (1 - Math.exp((150 - v) / 100)));
// Força: a redução de dano sobe rápido no começo e nunca passa de 20% (100 pontos = 7,9%, 400 = 17,3%)
const reducaoForca = (v) => 20 * (1 - Math.exp(-v / 200));
function atributos() {
  const cls = CLASSES[P.classe];
  const s = { ...zerosMestre(), vida: 0, dano: 0, danoPct: 0, velAtq: 0, crit: 0, defesa: 0, regen: 0, velMov: 0, coleta: 0, xpPct: 0,
    vidaPct: 0, defPct: 0, critDano: 0, cdPct: 0, roubo: 0, danoPet: 0, ouroPct: 0, dropPct: 0 };
  let armaDano = 2, pecasConj = 0;
  for (const slot of SLOTS) {
    const it = P.equip[slot];
    if (!it) continue;
    const b = baseDe(it).base;
    if (b.dano) armaDano = b.dano;
    if (b.defesa) s.defesa += b.defesa;
    if (b.vida) s.vida += b.vida;
    for (const a of it.afixos) s[a.k] += a.v;
    if (it.conjunto) pecasConj++;
  }
  for (const bn of CONJUNTO.bonus) if (pecasConj >= bn.pecas) for (const k in bn.af) s[k] += bn.af[k];
  somarBonusPet(s);
  somarPassivas(s);
  if (ilha && ilha.def.seca) { s.regen *= 0.5; s.roubo *= 0.5; } // perigo da Carta
  const nv = P.hab.combate.nv, A = P.atr, prim = ATRIB_CLASSE[P.classe];
  const eN = escalaDefesa(nv), agi = rendeAtr(A.agilidade), sor = rendeAtr(A.sorte); // acima do nível 45 cada ponto de dano, de vida e de defesa vale mais
  let danoAtr = 0;
  for (const k of ['forca', 'destreza', 'inteligencia']) danoAtr += A[k] * (k === prim ? 1 : 0.4);
  return {
    vidaMax: Math.round((cls.vida + cls.vidaNv * (nv - 1) + s.vida + A.vitalidade * 8 * eN) * Math.max(0.3, 1 + s.vidaPct / 100)),
    dano: (armaDano + s.dano + nv * 0.6 + danoAtr * eN) * Math.max(0.3, 1 + s.danoPct / 100),
    defesa: Math.round((s.defesa + P.hab.defesa.nv * 0.6 + A.forca * 0.15 * eN) * Math.max(0.3, 1 + s.defPct / 100)),
    redForca: reducaoForca(A.forca),
    crit: Math.round(((cls.critBase || 5) + s.crit + sor * 0.4) * 10) / 10,
    intervalo: cls.intervalo / Math.max(0.3, 1 + (s.velAtq + agi) / 100),
    regen: Math.max(0, 0.4 + s.regen + A.vitalidade * 0.08 * eN),
    velMov: 3.3 * (1 + (s.velMov + agi * 0.3) / 100),
    coleta: 1 + (s.coleta + agi * 1.5) / 100,
    forjaVel: 1 + A.destreza * 0.03,
    xpPct: s.xpPct,
    cdHab: Math.max(0.4, 1 - s.cdPct / 100),
    critMult: 1.8 + s.critDano / 100,
    roubo: s.roubo / 100,
    danoPet: 1 + s.danoPet / 100,
    ouro: 1 + s.ouroPct / 100,
    sorte: sor * 0.01 + s.dropPct / 100,
    pecasConj,
    somaPct: Math.max(30, 100 + s.danoPct),
    ...efeitosMestre(s),
  };
}
let ATR = null;
function recalcular() { ATR = atributos(); P.hp = Math.min(P.hp, ATR.vidaMax); }

function ganharXp(hab, qtd) {
  qtd = Math.round(qtd * (1 + (ATR ? ATR.xpPct : 0) / 100));
  const h = P.hab[hab];
  h.xp += qtd;
  textoXp(hab, qtd);
  let subiu = 0;
  while (h.xp >= xpPara(h.nv) && h.nv < NV_MAX) { h.xp -= xpPara(h.nv); h.nv++; subiu++; }
  if (subiu) {
    P.pontos = (P.pontos || 0) + subiu;
    aviso(`${HABILIDADES[hab].ic} ${HABILIDADES[hab].nome} nível ${h.nv}!`, '#fde047');
    log(`${HABILIDADES[hab].nome} subiu para o nível ${h.nv}. +${subiu} ponto de atributo${hab === 'combate' ? ' e de passiva' : ''} (toque em 📜).`, '#fde047');
    efeitoNivel();
    if (hab === 'defesa') recalcular();
    if (hab === 'combate') { recalcular(); P.hp = ATR.vidaMax; anunciarHabs(h.nv - subiu, h.nv); }
  }
  xpDoJogadorParaPet(hab, qtd);
}

// ---------------------------------------------------------------------
//  Inventário
// ---------------------------------------------------------------------
function qtdMat(id) { const e = P.inv.find((x) => x.mat === id); return e ? e.qtd : 0; }
function espacoLivre() { return livreAba(0) + livreAba(1); }
function addMat(id, qtd) {
  const e = P.inv.find((x) => x.mat === id);
  if (e) { e.qtd += qtd; return true; }
  if (espacoLivre() <= 0) { log('Mochila cheia!', '#f87171'); return false; }
  porNaMochila({ mat: id, qtd });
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
  porNaMochila({ item });
  tocarSom('drop');
  return true;
}

// ---------------------------------------------------------------------
//  Salvar / carregar
// ---------------------------------------------------------------------
function salvar() {
  if (!P) return;
  try { localStorage.setItem(chaveDaVaga(vagaAtual), JSON.stringify(P)); } catch (e) { /* sem espaço */ }
}
function carregarSave(vaga) {
  try {
    const s = JSON.parse(localStorage.getItem(chaveDaVaga(vaga)));
    if (s && CLASSES[s.classe] && s.hab && s.hab.combate) return s;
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
  P.caminho = []; P.alvo = null; P.coleta = null; predioSel = null;
  projeteis = []; textos = []; limparMestres();
  const c = iso(P.x, P.y); cam.x = c.x; cam.y = c.y;
  recalcular(); chegarNaIlha();
  if (rede.modo === 'host') enviarMundo();
  aviso(`${ilha.def.nome}`, ilha.def.abismo ? '#c4b5fd' : '#5eead4');
  if (ilha.def.abismo) tocarSom('portal');
  if (ilha.def.abismo) log(`Você entrou no andar ${ilha.def.abismo} do Abismo da Aurora (nível ${ilha.def.nivel}). Vença o chefe para abrir o próximo.`, '#c4b5fd');
  else if (!ilha.def.atlas) log(`Você chegou ${ilha.def.masc ? 'ao' : 'à'} ${ilha.def.nome} (níveis ${ilha.def.nivel}).`, '#5eead4');
}

function criarMob(spawn, def) {
  const d = def || spawn.def || MONSTROS[spawn.mid];
  const m = {
    mid: spawn.mid, d, spawn, x: spawn.x, y: spawn.y, hp: d.vida, hpMax: d.vida, cdAtq: 1, estado: 'parado',
    destino: null, espera: rnd(1, 4), flash: 0, fase: Math.random() * 6, morto: false, volta: 0, chefe: !!d.chefe,
    uid: (ilha.proxUid = (ilha.proxUid || 0) + 1),
  };
  ilha.mobs.push(m);
  return m;
}

function defGuardiao() {
  const t = ilha.def.tier, ch = ilha.def.atlas ? ilha.def.defs[ilha.def.chefe] : MONSTROS[ilha.def.chefe];
  return Object.assign({}, MONSTROS.guardiao, {
    nv: ch.nv + 2, vida: Math.round(ch.vida * (ilha.def.atlas ? 0.5 : 0.75)), dano: Math.round(ch.dano * 0.85), def: ch.def, xp: Math.round(ch.xp * 0.6),
    ouro: [ch.ouro[0], ch.ouro[1]], tier: t,
  });
}

function iniciarEvento(dados) {
  if (dados) { // evento vindo do anfitrião
    if (evento) encerrarEvento(true);
    evento = { x: dados.x, y: dados.y, fim: tempoIlha + dados.dur, cristais: [], mob: null };
    for (const [i, j] of dados.c) evento.cristais.push(addRecurso(ilha, 'cristal', i, j));
    evento.mob = ilha.mobs.find((m) => m.mid === 'guardiao' && !m.morto) || null;
    aviso('✨ Uma Fenda Aurora se abriu! ✨', '#2dd4bf');
  tocarSom('evento');
    log('EVENTO: uma Fenda Aurora se abriu na ilha! Cristais raros e o Guardião da Aurora apareceram.', '#2dd4bf');
    return;
  }
  // local: tile andável a meia distância da doca
  let local = null;
  for (let k = 0; k < 3000 && !local; k++) {
    const i = (Math.random() * ilha.N) | 0, j = (Math.random() * ilha.N) | 0;
    const q = Math.hypot(i - ilha.doca.x, j - ilha.doca.y) / ilha.maxD;
    if (andavel(ilha, i, j) && q > 0.35 && q < 0.8) local = { x: i, y: j };
  }
  if (!local) return;
  if (viagemAqui()) viagemAqui().ev = 1; // uma Fenda por Carta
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
  if (rede.modo === 'host') redeEnviar(dadosEvento());
  aviso('✨ Uma Fenda Aurora se abriu! ✨', '#2dd4bf');
  tocarSom('evento');
  log('EVENTO: uma Fenda Aurora se abriu na ilha! Cristais raros e o Guardião da Aurora apareceram.', '#2dd4bf');
}
function removerRecurso(o) {
  const i = ilha.recursos.indexOf(o);
  if (i >= 0) ilha.recursos.splice(i, 1);
  if (o.forma !== 'pesca') ilha.bloqueio[o.y * ilha.N + o.x] = 0;
}
function dadosEvento() {
  return { t: 'evento', x: evento.x, y: evento.y, dur: Math.max(5, evento.fim - tempoIlha), c: evento.cristais.map((o) => [o.x, o.y]) };
}
function encerrarEvento(silencioso) {
  if (rede.modo === 'host') redeEnviar({ t: 'fimEvento' });
  for (const o of evento.cristais) removerRecurso(o);
  if (evento.mob && !evento.mob.morto) evento.mob.remover = true;
  if (P.coleta && evento.cristais.includes(P.coleta.o)) P.coleta = null;
  if (P.alvo && P.alvo.o && evento.cristais.includes(P.alvo.o)) P.alvo = null;
  if (!silencioso) log('A Fenda Aurora se fechou.', '#2dd4bf');
  evento = null;
  proxEvento = ilha.def.atlas ? Infinity : tempoIlha + 300;
}

// ---------------------------------------------------------------------
//  Combate
// ---------------------------------------------------------------------
function danoCausado(base, def) {
  const crit = Math.random() * 100 < ATR.crit + critExtra();
  const d = base * rnd(0.85, 1.15) * (crit ? ATR.critMult : 1) * (100 / (100 + def * 4));
  return { d: Math.max(1, Math.round(d)), crit };
}
// eco: dano secundário (explosão, ricochete...), que não dispara os efeitos dos Mestres
function ferirMob(m, base, eco) {
  if (m.morto) return;
  const { d, crit } = danoCausado(base * (m.marca > 0 ? 1.3 : 1) * multMestre(m), m.d.def), roubo = ATR.roubo + rouboExtra();
  tocarSom(crit ? 'critico' : 'acerto');
  efeitoAcerto(m.x, m.y, crit);
  texto(m.x, m.y, crit ? d + '!' : d, crit ? '#fde047' : '#fff', (m.chefe ? 1.6 : 1) * (crit ? 1.35 : 1));
  if (roubo > 0 && P.hp > 0) P.hp = Math.min(ATR.vidaMax, P.hp + Math.min(d, m.hp) * roubo);
  causarDano(m, d);
  if (!eco) aposAcerto(m, d, crit);
}
function causarDano(m, d) {
  if (rede.modo === 'cliente') { // quem decide é o anfitrião
    m.hp = Math.max(0, m.hp - d); m.flash = 0.12;
    redeEnviar({ t: 'dano', u: m.uid, d });
    return;
  }
  aplicarDano(m, d, meuId());
}
// aplica dano num monstro (no solo ou no anfitrião); "quem" é o id do jogador
function aplicarDano(m, d, quem) {
  if (m.morto) return;
  m.hp -= d; m.flash = 0.12;
  if (m.estado !== 'voltando') {
    if (m.estado !== 'caçando') m.alvoId = quem;
    m.estado = 'caçando';
  }
  (m.contrib || (m.contrib = new Set())).add(quem);
  if (m.hp <= 0) matarMob(m);
}
function matarMob(m) {
  m.morto = true; m.volta = ilha.def.atlas ? Infinity : m.chefe ? 180 : 25; // no Atlas ninguém volta
  if (m.chefe) cancelarGolpes(m.uid);
  if (ilha.def.atlas) morteNoAtlas(m);
  tocarSom('morteMob');
  efeitoMorte(m);
  if (P.alvo && P.alvo.m === m) P.alvo = null;
  const ids = m.contrib ? [...m.contrib] : [meuId()];
  m.contrib = null;
  if (rede.modo === 'host') redeEnviar({ t: 'morte', u: m.uid, ids });
  if (ids.includes(meuId())) recompensas(m);
}
// XP, ouro e drops de quem ajudou a derrotar o monstro
function recompensas(m) {
  const d = m.d;
  ganharXp('combate', d.xp);
  progressoMissao('matar', m.mid);
  sortearPet(m);
  const ouro = Math.round(rndInt(d.ouro[0], d.ouro[1]) * ATR.ouro * (ilha.def.atlas && ilha.def.atlas.premio === 'ouro' ? 3 : 1));
  P.ouro += ouro;
  texto(m.x, m.y - 0.5, `+${ouro}`, '#fbbf24', 1, vxIcone('moeda'));
  tocarSom('moeda');
  const tier = d.tier || ilha.def.tier;
  // drop específico do monstro
  if (d.evento) {
    const qc = rndInt(1, 2);
    addMat('cristal', qc); log(`+${qc} ${MATERIAIS.cristal.nome}`, '#2dd4bf');
    const slot = escolher(SLOTS);
    const it = itemConjunto(slot, tier, P.classe, ilha.def.grau);
    if (addItem(it)) { log(`Peça de conjunto: ${it.nomeProprio}!`, '#4ade80'); aviso(`${it.nomeProprio}!`, '#4ade80', icItem(it)); }
    addMat('essencia', 3);
  } else if (ilha.def.atlas) premiosAtlas(m);
  else if (m.chefe) {
    addMat(d.drop, 6); addMat('essencia', rndInt(3, 5));
    const qtd = rndInt(1, 2);
    for (let i = 0; i < qtd; i++) { const it = itemAleatorio(tier, P.classe, 2); if (receberDrop(it)) log(`Drop do chefe: ${nomeItem(it)} (${RARIDADES[it.raridade].nome})`, corItem(it)); }
    log(`Você derrotou ${d.nome}!`, '#fde047');
    aviso(`🏆 ${d.nome} derrotado!`, '#fde047');
    if (P.ilhasLib < ILHAS.length && P.ilhasLib === ilha.idx + 1) {
      P.ilhasLib++;
      log(`O barco agora leva ${ILHAS[ilha.idx + 1].masc ? 'ao' : 'à'} ${ILHAS[ilha.idx + 1].nome}!`, '#5eead4');
    }
    chefeAbismo(m);
    if (m.mid === ILHAS[ILHAS.length - 1].chefe) abrirAtlas();
  } else {
    if (Math.random() < 0.6 + ATR.sorte) { const q = Math.random() < 0.25 ? 2 : 1; if (addMat(d.drop, q)) texto(m.x, m.y - 1, `+${q}`, '#a7f3d0', 1, vxMat(d.drop)); }
    const bonusAb = ilha.def.abismo ? 1.5 : 1;
    if (Math.random() < (0.12 + ATR.sorte * 0.5) * bonusAb) { addMat('essencia', 1); log('+1 Essência Arcana', '#c4b5fd'); }
    if (Math.random() < Math.min(0.35, (0.05 + ATR.sorte * 0.3) * bonusAb)) { const it = itemAleatorio(tier, P.classe); if (receberDrop(it)) log(`Drop: ${nomeItem(it)} (${RARIDADES[it.raridade].nome})`, corItem(it)); }
  }
  if (ATR.explode > 0) explodirEm(m.x, m.y, 2.2, ATR.explode, m);
  salvar();
}

function atacar(m, mult, area, centro) {
  const cls = CLASSES[P.classe];
  const base = ATR.dano * (mult || 1) * multDano();
  if (area) {
    const c = centro || m;
    for (const o of ilha.mobs) if (!o.morto && Math.hypot(o.x - c.x, o.y - c.y) < area) ferirMob(o, base);
    return;
  }
  tocarSom(cls.projetil || 'espada');
  ataqueComum(m, base);
}

function usarHabilidade() { return usarHab(0); }

function usarCura() {
  if (!rodando || P.hp <= 0) return;
  if (P.hp >= ATR.vidaMax) { log('Sua vida já está cheia.', '#94a3b8'); return; }
  // vida baixa: poção ou a comida mais forte. Senão, a mais fraca que ainda faça diferença
  const fortes = COMIDAS.slice().reverse(), serve = COMIDAS.filter((id) => MATERIAIS[id].cura >= ATR.vidaMax * 0.12);
  const ordem = P.hp < ATR.vidaMax * 0.4 ? ['pocao', ...fortes] : [...serve, ...fortes, 'pocao'];
  for (const id of ordem) if (qtdMat(id) > 0) { comer(id); return; }
  if (COZINHA.some((r) => qtdMat(r.cru))) log('Seus peixes estão crus! Cozinhe na 🔥 fogueira da doca.', '#f87171');
  else log('Sem comida ou poções! Pesque e cozinhe, ou compre no mercador.', '#f87171');
}
function comer(id) {
  const m = MATERIAIS[id];
  if (!tirarMat(id, 1)) return;
  const cura = m.curaPct ? Math.round(ATR.vidaMax * m.curaPct) : m.cura;
  P.hp = Math.min(ATR.vidaMax, P.hp + cura);
  texto(P.x, P.y, `+${cura}`, '#4ade80');
}

function morrer() {
  // no Atlas a queda troca de ilha, então espera o quadro atual terminar
  if (ilha.def.atlas && rede.modo !== 'cliente') { P.hp = 0; quedaNoAtlas = true; return; }
  const perda = Math.floor(P.ouro * 0.1);
  P.ouro -= perda;
  log(`Você caiu! Perdeu ${perda} de ouro e voltou para a doca.`, '#f87171');
  aviso('Você caiu!', '#f87171');
  tocarSom('queda');
  P.x = ilha.doca.x + 0.5; P.y = ilha.doca.y + 0.5;
  P.hp = ATR.vidaMax; P.caminho = []; P.alvo = null; P.coleta = null;
  limparEfeitosHab(); limparMestres();
  desligarAuto('🤖 Auto desligado porque você caiu.');
  for (const m of ilha.mobs) if (m.estado === 'caçando' && m.alvoId === meuId()) m.estado = 'voltando';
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
  P.ultimaOrdem = { tipo: 'caca', mid: m.mid };
  if (P.auto && P.auto.tipo !== 'atlas' && !m.chefe) P.auto = { tipo: 'caca', mid: m.mid };
}
function ordemRecurso(o) {
  const d = RECURSOS[o.rid];
  if (o.cargas <= 0) { log(`${d.nome} esgotado. Volta em alguns segundos.`, '#94a3b8'); return; }
  if (P.hab[d.hab].nv < d.nv) { log(`Precisa de ${HABILIDADES[d.hab].nome} nível ${d.nv}.`, '#f87171'); return; }
  P.alvo = { o }; P.coleta = null;
  P.ultimaOrdem = { tipo: 'coleta', rid: o.rid };
  if (P.auto) P.auto = { tipo: 'coleta', rid: o.rid };
  if (!pertoDe(o.x, o.y)) irAoLado(o.x, o.y); else P.caminho = [];
}

// ---------------------------------------------------------------------
//  Auto play: coleta e caça automáticas
// ---------------------------------------------------------------------
function alternarAuto() {
  if (!rodando || P.hp <= 0) return;
  if (P.auto) { desligarAuto('Auto desligado.'); return; }
  if (ilha.def.atlas) { ligarAutoAtlas(); return; }
  let modo = null;
  if (P.alvo && P.alvo.o) modo = { tipo: 'coleta', rid: P.alvo.o.rid };
  else if (P.alvo && P.alvo.m && !P.alvo.m.chefe) modo = { tipo: 'caca', mid: P.alvo.m.mid };
  else if (P.ultimaOrdem) modo = P.ultimaOrdem;
  if (!modo || (modo.tipo === 'caca' && !MONSTROS[modo.mid]) || (modo.tipo === 'coleta' && !ilha.recursos.some((o) => o.rid === modo.rid))) {
    log('Toque primeiro num recurso ou monstro, depois em AUTO.', '#fde68a'); return;
  }
  P.auto = Object.assign({}, modo);
  P.autoEspera = 0;
  log(`🤖 Auto ligado: ${textoAuto()}`, '#86efac');
}
function desligarAuto(msg) {
  if (!P.auto) return;
  P.auto = null;
  if (msg) log(msg, '#fde68a');
}
function textoAuto() {
  if (!P.auto) return '';
  if (P.auto.tipo === 'atlas') return 'limpando a ilha';
  return P.auto.tipo === 'coleta' ? `coletando ${RECURSOS[P.auto.rid].nome}` : `caçando ${MONSTROS[P.auto.mid].nome}`;
}
function atualizarAuto(dt) {
  const a = P.auto;
  if (!a) return;
  // comer quando a vida estiver baixa
  P.autoCura = Math.max(0, (P.autoCura || 0) - dt);
  if (P.hp < ATR.vidaMax * 0.45 && P.autoCura <= 0) {
    P.autoCura = 1.2;
    const temComida = ['pocao', ...COMIDAS].some((id) => qtdMat(id) > 0);
    if (temComida) usarCura();
    else if (a.tipo !== 'coleta' && P.hp < ATR.vidaMax * 0.3) { desligarAuto('🤖 Auto parou: vida baixa e sem comida!'); aviso('Sem comida! Auto parou', '#f87171'); return; }
  }
  if (a.tipo !== 'coleta') {
    const m = P.alvo && P.alvo.m;
    if (m && !m.morto) autoHabilidades();
  }
  if (a.tipo === 'atlas') vigiarAlvoAtlas(a, dt);
  if (P.alvo || P.caminho.length) return;
  P.autoEspera -= dt;
  if (P.autoEspera > 0) return;
  P.autoEspera = 0.5;
  if (a.tipo === 'atlas') { proximoAlvoAtlas(a); return; }
  if (a.tipo === 'coleta') {
    const d = RECURSOS[a.rid];
    if (P.hab[d.hab].nv < d.nv) { desligarAuto(`🤖 Auto parou: precisa de ${HABILIDADES[d.hab].nome} nível ${d.nv}.`); return; }
    if (espacoLivre() <= 0 && qtdMat(d.item) === 0) { desligarAuto('🤖 Auto parou: mochila cheia.'); return; }
    const lista = ilha.recursos.filter((o) => o.rid === a.rid && o.cargas > 0)
      .sort((x, y) => Math.hypot(x.x - P.x, x.y - P.y) - Math.hypot(y.x - P.x, y.y - P.y));
    for (const o of lista.slice(0, 6)) {
      ordemRecurso(o);
      if (P.alvo && (P.caminho.length || pertoDe(o.x, o.y))) return;
    }
    P.alvo = null; P.autoMsg = 'esperando recursos voltarem...';
  } else {
    const vivos = (f) => ilha.mobs.filter((m) => !m.morto && !m.remover && f(m))
      .sort((x, y) => Math.hypot(x.x - P.x, x.y - P.y) - Math.hypot(y.x - P.x, y.y - P.y));
    let alvo = vivos((m) => m.mid === a.mid && Math.hypot(m.x - P.x, m.y - P.y) < 18)[0];
    if (!alvo) alvo = vivos((m) => !m.chefe && (ilha.def.atlas || m.d.nv <= P.hab.combate.nv + 2) && Math.hypot(m.x - P.x, m.y - P.y) < 9)[0];
    if (alvo) { const mid = a.mid; ordemMob(alvo); P.auto.mid = mid; P.autoMsg = ''; }
    else P.autoMsg = 'procurando monstros...';
  }
}
function ordemPredio(p) {
  P.alvo = { p }; P.coleta = null;
  if (!pertoDe(p.x, p.y)) irAoLado(p.x, p.y); else P.caminho = [];
}

// ---------------------------------------------------------------------
//  Atualização
// ---------------------------------------------------------------------
function atualizar(dt) {
  if (quedaNoAtlas) { quedaNoAtlas = false; cairNoAtlas(); return; }
  tempoIlha += dt;
  P.cdAtq = Math.max(0, (P.cdAtq || 0) - dt);
  P.cdHab = Math.max(0, (P.cdHab || 0) - dt);
  atualizarHabilidades(dt);
  P.semDano = (P.semDano || 0) + dt;
  P.hp = Math.min(ATR.vidaMax, P.hp + ATR.regen * (P.semDano > 6 ? 4 : 1) * dt);

  atualizarAuto(dt);
  andarDirecional(dt);
  // ----- jogador: alvo -----
  const a = P.alvo;
  if (a && a.m) {
    const m = a.m;
    if (m.morto || m.remover) P.alvo = null;
    else {
      const d = Math.hypot(m.x - P.x, m.y - P.y), alc = CLASSES[P.classe].alcance;
      if (d <= alc) {
        P.caminho = [];
        if (P.cdAtq <= 0) { P.cdAtq = ATR.intervalo / multVelAtq(); atacar(m); P.animAtq = 0.2; }
      } else if (!direcional.ativo && direcional.pausa <= 0) {
        P.repath = (P.repath || 0) - dt;
        if (P.repath <= 0 || !P.caminho.length) { P.repath = 0.4; if (pertoDe(Math.floor(m.x), Math.floor(m.y)) || !irAoLado(Math.floor(m.x), Math.floor(m.y))) irPara(Math.floor(m.x), Math.floor(m.y)); }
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
          texto(o.x + 0.5, o.y + 0.5, '+1', '#a7f3d0', 1, vxMat(d.item));
          ganharXp(d.hab, d.xp);
          progressoMissao('coletar', d.item);
          efeitoColeta(o);
          tocarSom(d.forma === 'arvore' ? 'madeira' : d.forma === 'pesca' ? 'agua' : 'pedra'); tocarSom('coleta');
          if (d.forma !== 'pesca') o.cargas--;
          if (o.cargas <= 0) { o.volta = d.evento ? 1e9 : 30; P.alvo = null; P.coleta = null; }
        } else { P.alvo = null; P.coleta = null; desligarAuto('🤖 Auto parou: mochila cheia.'); }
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
  } else P.anda = P.andaDir ? (P.anda || 0) + dt * 10 : 0;

  // ----- monstros -----
  if (rede.modo === 'cliente') for (const m of ilha.mobs) animarMobRede(m, dt);
  else {
    const alvos = alvosMobs();
    for (const m of ilha.mobs) atualizarMob(m, dt, alvos);
  }
  ilha.mobs = ilha.mobs.filter((m) => !m.remover);
  atualizarGolpes(dt);

  atualizarPet(dt);
  atualizarTutorial();

  // ----- recursos que voltam -----
  for (const o of ilha.recursos) if (o.cargas <= 0 && o.volta < 1e8) {
    o.volta -= dt;
    if (o.volta <= 0) o.cargas = rndInt(RECURSOS[o.rid].cargas[0], RECURSOS[o.rid].cargas[1]);
  }

  // ----- projéteis -----
  for (const p of projeteis) {
    const m = p.alvo, dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy), s = p.vel * dt;
    if (m.morto || d <= s) { if (p.comum) acertarAtaque(m, p.dano, true); else if (!m.morto) ferirMob(m, p.dano, p.eco); p.fim = true; }
    else { (p.rastro || (p.rastro = [])).push([p.x, p.y]); if (p.rastro.length > 6) p.rastro.shift(); p.x += (dx / d) * s; p.y += (dy / d) * s; }
  }
  projeteis = projeteis.filter((p) => !p.fim);
  atualizarMestres(dt);

  // ----- evento -----
  if (rede.modo !== 'cliente') {
    if (!evento && tempoIlha >= proxEvento) iniciarEvento();
    if (evento && (tempoIlha >= evento.fim || ((!evento.mob || evento.mob.morto) && evento.cristais.every((o) => o.cargas <= 0)))) encerrarEvento();
  }

  for (const t of textos) { t.t -= dt; t.dy -= 26 * dt; if (t.seguir) { t.x = P.x; t.y = P.y; } }
  textos = textos.filter((t) => t.t > 0);
  for (const e of ilha.efeitos) e.t -= dt;
  ilha.efeitos = ilha.efeitos.filter((e) => e.t > 0);
  if (predioSel) { predioSel.t -= dt; if (predioSel.t <= 0) predioSel = null; }
  if (marcaToque) { marcaToque.t -= dt; if (marcaToque.t <= 0) marcaToque = null; }
  atualizarVisual(dt);

  const c = iso(P.x, P.y);
  cam.x += (c.x - cam.x) * Math.min(1, dt * 8);
  cam.y += (c.y - cam.y) * Math.min(1, dt * 8);
}

// volta em linha reta; se um obstáculo prender o monstro, contorna. Sem isso ele ficaria
// preso se curando para sempre, e nunca seria derrotado.
function voltarAoLugar(m, vel, dt) {
  const x = m.x, y = m.y, p = m.rota && m.rota[0];
  if (p) { if (moverMob(m, p.x, p.y, vel, dt)) m.rota.shift(); }
  else if (moverMob(m, m.spawn.x, m.spawn.y, vel, dt)) return true;
  m.preso = Math.hypot(m.x - x, m.y - y) < vel * dt * 0.3 ? (m.preso || 0) + dt : 0;
  if (m.preso > 0.5) {
    if (m.rota) return true; // nem contornando deu: reaparece no lugar dele
    m.preso = 0; m.rota = acharCaminho(ilha, Math.floor(m.x), Math.floor(m.y), Math.floor(m.spawn.x), Math.floor(m.spawn.y));
    if (!m.rota) return true;
  }
  return false;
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

// jogadores que os monstros podem perseguir (você + companheiros na mesma ilha)
function alvosMobs() {
  const l = [];
  if (P.hp > 0) l.push({ id: meuId(), x: P.x, y: P.y, local: true });
  if (rede.modo === 'host') for (const id in rede.jogadores) {
    const r = rede.jogadores[id];
    if (r.i === ilha.idx && r.h > 0 && r.x != null) l.push({ id: +id, x: r.x, y: r.y });
  }
  return l;
}
function levarDano(bruto) {
  if (P.hp <= 0) return;
  if (chanceM(ATR.esquiva)) { texto(P.x, P.y, 'Esquivou!', '#7ee6f2'); return; }
  const d0 = Math.max(1, Math.round(bruto * rnd(0.85, 1.15) * (100 / (100 + ATR.defesa * multDefesa() * 2)) * (temBf('muralha') ? 0.4 : 1) * (1 - ATR.redForca / 100) * defesaMestre()));
  contraAtacar();
  if (temBf('muralha')) revidarMuralha();
  const d = absorverEscudo(d0);
  if (d <= 0) { efeitoAcerto(P.x, P.y, false, '196,181,253'); return; }
  P.hp -= d; P.semDano = 0; P.tremor = 0.15;
  tocarSom('dor');
  tremerTela(2.5);
  efeitoAcerto(P.x, P.y, false, '248,113,113');
  texto(P.x, P.y, '-' + d, '#f87171');
  ganharXp('defesa', Math.max(1, Math.round(d * 0.5)));
  if (P.hp <= 0 && !salvarDaQueda() && !renascerMestre()) morrer();
}
function atualizarMob(m, dt, alvos) {
  if (m.morto) {
    if (m.spawn.evento) { m.remover = true; return; }
    m.volta -= dt;
    if (m.volta <= 0) { m.morto = false; m.hp = m.hpMax; m.x = m.spawn.x; m.y = m.spawn.y; m.estado = 'parado'; m.cdGolpe = null; m.golpeT = 0; m.atordoado = m.congelado = m.resisteAte = 0; }
    return;
  }
  m.flash = Math.max(0, m.flash - dt);
  if (m.congelado > 0) m.congelado -= dt;
  if (m.atordoado > 0) { m.atordoado -= dt; if (m.golpeT > 0) { cancelarGolpes(m.uid); texto(m.x, m.y, 'Interrompido!', '#7ee6f2', 1.1); } return; } // atordoado ou congelado: não age
  m.fase += dt * 6;
  m.cdAtq = Math.max(0, m.cdAtq - dt);
  if (m.lento > 0) m.lento -= dt;
  let j = m.estado === 'caçando' ? alvos.find((a) => a.id === m.alvoId) : null;
  if (!j) { let md = 1e9; for (const a of alvos) { const d = Math.hypot(a.x - m.x, a.y - m.y); if (d < md) { md = d; j = a; } } }
  const dP = j ? Math.hypot(j.x - m.x, j.y - m.y) : 1e9, dS = Math.hypot(m.spawn.x - m.x, m.spawn.y - m.y);
  const vel = m.d.vel * (m.lento > 0 ? 0.5 : 1);
  if (m.estado === 'parado' || m.estado === 'andando') {
    if (m.d.agressivo && j && dP < (m.chefe ? 5 : 4)) { m.estado = 'caçando'; m.alvoId = j.id; }
    else if (m.estado === 'parado') { m.espera -= dt; if (m.espera <= 0) { m.estado = 'andando'; m.destino = { x: m.spawn.x + rnd(-2.5, 2.5), y: m.spawn.y + rnd(-2.5, 2.5) }; } }
    else if (moverMob(m, m.destino.x, m.destino.y, vel * 0.4, dt)) { m.estado = 'parado'; m.espera = rnd(2, 5); }
  } else if (m.estado === 'caçando') {
    if (dS > (m.chefe ? 12 : 9) || !j) { m.estado = 'voltando'; return; }
    m.alvoId = j.id; m.rota = null; m.preso = 0;
    if (m.chefe && golpeDoChefe(m, dt, j, dP)) return;
    if (dP > 0.9) moverMob(m, j.x, j.y, vel, dt);
    if (dP < 1.2 && m.cdAtq <= 0) {
      m.cdAtq = m.chefe ? 2.0 : 1.6; m.animAtq = 0.2;
      const dano = m.d.dano * (GOLPES_CHEFE[m.mid] ? 0.55 : 1); // a força dos chefes está nos golpes avisados
      if (j.local) levarDano(dano);
      else redeEnviar({ t: 'acerto', para: j.id, d: dano });
    }
  } else if (m.estado === 'voltando') {
    m.hp = Math.min(m.hpMax, m.hp + m.hpMax * 0.2 * dt);
    if (voltarAoLugar(m, vel * 1.3, dt) || dS < 0.3) { m.x = m.spawn.x; m.y = m.spawn.y; m.estado = 'parado'; m.espera = 2; m.rota = null; m.preso = 0; }
  }
  if (m.animAtq) m.animAtq = Math.max(0, m.animAtq - dt);
}

// XP ganho subindo acima da cabeça do personagem
const COR_XP = { combate: '#93c5fd', defesa: '#cbd5e1', mineracao: '#fdba74', forja: '#fca5a5', lenhador: '#86efac', pesca: '#67e8f9', cozinha: '#fde68a' };
function textoXp(hab, qtd) {
  if (!qtd || !P) return;
  // empilha os textos de XP que saem ao mesmo tempo
  const juntos = textos.filter((t) => t.xp && t.t > 0.75).length;
  if (textos.length > 60) textos.shift();
  textos.push({ x: P.x, y: P.y, dy: -30 - juntos * 17, txt: `+${fmt(qtd)} XP ${HABILIDADES[hab].ic}`, cor: COR_XP[hab] || '#93c5fd', t: 1.3, esc: 0.9, xp: true, seguir: true });
}
function texto(x, y, txt, cor, esc, icone) {
  if (textos.length > 60) textos.shift();
  textos.push({ x, y, dy: 0, txt, cor, t: 1, esc: esc || 1, icone });
}

// ---------------------------------------------------------------------
//  Toque na tela
// ---------------------------------------------------------------------
function telaParaMundo(sx, sy) { return { x: (sx - W / 2) / Z + cam.x, y: (sy - H / 2) / Z + cam.y }; }
let toqueIni = null;
cv.addEventListener('pointerdown', (e) => { toqueIni = { id: e.pointerId, x: e.clientX, y: e.clientY }; iniciarDirecional(e); });
cv.addEventListener('pointermove', (e) => moverDirecional(e));
cv.addEventListener('pointercancel', (e) => { if (e.pointerId === direcional.id) soltarDirecional(); toqueIni = null; });
window.addEventListener('blur', () => soltarDirecional());
cv.addEventListener('pointerup', (e) => {
  const usouDir = e.pointerId === direcional.id && direcional.ativo;
  if (e.pointerId === direcional.id) soltarDirecional();
  if (usouDir || !toqueIni || toqueIni.id !== e.pointerId || !rodando) return;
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
    if (pr.enfeite) continue;
    const p = iso(pr.x + 0.5, pr.y + 0.5);
    const d = Math.hypot(p.x - w.x, p.y - 22 - w.y);
    if (d < 40 && d < md + 10) { md = d; obj = { p: pr }; }
  }
  if (obj && obj.o) { ordemRecurso(obj.o); return; }
  if (obj && obj.p) {
    // 1º toque só seleciona (evita abrir sem querer ao fugir); 2º toque abre
    if (predioSel && predioSel.p === obj.p && predioSel.t > 0) { predioSel = null; ordemPredio(obj.p); return; }
    predioSel = { p: obj.p, t: 4 };
    P.alvo = null; P.coleta = null;
    tocarSom('botao');
    return;
  }
  predioSel = null;
  // 3) chão
  const t = deIso(w.x, w.y), i = Math.floor(t.x), j = Math.floor(t.y);
  if (andavel(ilha, i, j)) {
    P.alvo = null; P.coleta = null;
    desligarAuto('Auto desligado.');
    if (irPara(i, j)) marcaToque = { x: i + 0.5, y: j + 0.5, t: 0.6 };
  }
}

