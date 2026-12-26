'use strict';
// =====================================================================
//  Pets: companheiros que seguem o jogador, lutam junto e evoluem com ele.
//  O pet ganha XP sempre que o jogador ganha, até o nível de Combate do
//  jogador. No nível 10 e no 25 muda de forma e melhora a habilidade.
//  No save: P.pets = { id: { nv, xp } } e P.petAtivo = id.
// =====================================================================

const PET_FORMAS = [1, 10, 25]; // nível em que cada forma começa
const PETS = {
  gosminha: { nomes: ['Gosminha', 'Gosmão', 'Rei Gosma'], ic: '🟢', cor: '#3ddc84', inicial: true, mob: 'gosma',
    desc: 'Cuida de você nas lutas.', bonus: { vida: [6, 2], regen: [0.3, 0.05] }, dano: 0.16, intervalo: 1.7, alcance: 1.2,
    hab: { nome: 'Gel Curativo', desc: 'Cura você quando a vida cai.', cd: 14 } },
  lobinho: { nomes: ['Lobinho', 'Lobo Prateado', 'Lobo Lunar'], ic: '🐺', cor: '#aab4cc', inicial: true, mob: 'lobo',
    desc: 'Rápido e bom de briga.', bonus: { danoPct: [2, 0.25] }, dano: 0.26, intervalo: 1.3, alcance: 1.2,
    hab: { nome: 'Mordida Feroz', desc: 'Um ataque muito mais forte.', cd: 8 } },
  casquinha: { nomes: ['Casquinha', 'Cascudo', 'Fortaleza'], ic: '🦀', cor: '#ff8a4a', inicial: true, mob: 'caranguejo',
    desc: 'Protege você com a casca.', bonus: { defesa: [2, 0.5] }, dano: 0.18, intervalo: 1.6, alcance: 1.2,
    hab: { nome: 'Carapaça', desc: 'Cria um escudo em você.', cd: 16 } },
  golenzinho: { nomes: ['Golenzinho', 'Golem de Bruma', 'Titã de Bruma'], ic: '🗿', cor: '#6fc4ee', chefe: 'sentinela', mob: 'golem',
    desc: 'Lento, mas muito resistente.', bonus: { vida: [15, 4], defesa: [1, 0.25] }, dano: 0.3, intervalo: 2.1, alcance: 1.3,
    hab: { nome: 'Pisão', desc: 'Fere e atordoa quem está perto.', cd: 13 } },
  dragonete: { nomes: ['Dragonete', 'Draco', 'Dragão de Magma'], ic: '🐲', cor: '#ff6a3a', chefe: 'wyrm', mob: 'salamandra', voa: true, tiro: '255,150,60',
    desc: 'Voa e cospe fogo de longe.', bonus: { danoPct: [3, 0.2], crit: [1, 0.12] }, dano: 0.28, intervalo: 1.5, alcance: 4,
    hab: { nome: 'Sopro de Fogo', desc: 'Queima o alvo e quem estiver em volta.', cd: 10 } },
  aurorinha: { nomes: ['Aurorinha', 'Espírito Aurora', 'Aurora Celeste'], ic: '💎', cor: '#5ef0d8', chefe: 'guardiao', voa: true, tiro: '110,240,220',
    desc: 'Espírito que ajuda a aprender mais rápido.', bonus: { xpPct: [4, 0.25], coleta: [5, 0.5] }, dano: 0.22, intervalo: 1.4, alcance: 4,
    hab: { nome: 'Chuva de Luz', desc: 'Atinge até 4 monstros e cura você.', cd: 12 } },
};
const NOME_BONUS_PET = { vida: ['Vida', ''], regen: ['Vida por segundo', ''], danoPct: ['Dano', '%'], defesa: ['Defesa', ''], crit: ['Crítico', '%'], xpPct: ['Experiência', '%'], coleta: ['Velocidade de coleta', '%'] };
const COMIDA_PET = { peixeAssado: 60, trutaGrelhada: 220, lavaFlambado: 600, douradoReal: 1400 }; // XP ao alimentar
ILHAS_ALTAS.forEach((a) => { COMIDA_PET[a.peixe.pronto] = Math.round(xpPara(a.nv) * 0.25 / 100) * 100; });

let petEnt = null; // posição e recargas do pet no mundo (não vai para o save)

const formaPet = (nv) => (nv >= PET_FORMAS[2] ? 3 : nv >= PET_FORMAS[1] ? 2 : 1);
const petAtual = () => (P && P.petAtivo && P.pets[P.petAtivo] && PETS[P.petAtivo] ? P.pets[P.petAtivo] : null);
const nomePet = (id, nv) => PETS[id].nomes[formaPet(nv) - 1];
const xpPet = (nv) => xpPara(nv);
function bonusPet(id, nv) { const b = {}; for (const k in PETS[id].bonus) { const [a, c] = PETS[id].bonus[k]; b[k] = Math.round((a + c * nv) * 10) / 10; } return b; }
function somarBonusPet(s) { const pt = petAtual(); if (pt) { const b = bonusPet(P.petAtivo, pt.nv); for (const k in b) s[k] += b[k]; } }

// ---------------------------------------------------------------------
//  Conseguir, chamar e evoluir
// ---------------------------------------------------------------------
function ganharPet(id) {
  const d = PETS[id];
  if (P.pets[id]) { // repetido vira experiência
    const q = Math.round(xpPet(P.pets[id].nv) * 0.5);
    log(`${d.ic} Outro ${d.nomes[0]}! O seu ganhou ${fmt(q)} de XP.`, '#a8fff0'); darXpPet(id, q); return;
  }
  P.pets[id] = { nv: 1, xp: 0 };
  aviso(`${d.ic} ${d.nomes[0]} é seu!`, '#7ee6f2'); tocarSom('evento');
  log(`Novo pet: ${d.nomes[0]}! Toque em 🐾 para ver.`, '#7ee6f2');
  if (!petAtual()) chamarPet(id);
  salvar();
}
function chamarPet(id) {
  P.petAtivo = id; petEnt = null;
  if (id) garantirPet();
  recalcular(); salvar();
}
function garantirPet() {
  if (!petEnt || petEnt.ilha !== ilha) petEnt = { ilha, x: P.x, y: P.y, dir: P.dir || 1, fase: 0, cd: 1, cdHab: petEnt ? petEnt.cdHab : 4, preso: 0, animAtq: 0 };
  return petEnt;
}
// chance de pet ao derrotar monstros
function sortearPet(m) {
  for (const id in PETS) {
    const d = PETS[id];
    if (d.chefe && m.mid === d.chefe && !P.pets[id] && Math.random() < 0.35 + ATR.sorte) { ganharPet(id); return; }
    if (d.inicial && m.mid === d.mob && !P.pets[id] && Object.keys(P.pets).length && Math.random() < 0.02 + ATR.sorte * 0.1) { ganharPet(id); return; }
  }
}
// chamado sempre que o jogador ganha XP em qualquer habilidade
function xpDoJogadorParaPet(hab, qtd) {
  const pt = petAtual();
  if (!pt) return;
  const atrasado = pt.nv < P.hab.combate.nv - 4 ? 3 : 1; // pets novos alcançam o jogador mais rápido
  darXpPet(P.petAtivo, Math.max(1, Math.round(qtd * (hab === 'combate' ? 1 : 0.5) * atrasado)));
}
function darXpPet(id, qtd) {
  const pt = P.pets[id], antes = pt.nv, max = Math.min(NV_MAX, P.hab.combate.nv);
  pt.xp += qtd;
  while (pt.nv < max && pt.xp >= xpPet(pt.nv)) { pt.xp -= xpPet(pt.nv); pt.nv++; }
  if (pt.nv >= max) pt.xp = Math.min(pt.xp, xpPet(pt.nv)); // espera o jogador subir
  if (pt.nv === antes) return;
  const d = PETS[id];
  if (formaPet(pt.nv) > formaPet(antes)) {
    aviso(`${d.ic} Evoluiu: ${nomePet(id, pt.nv)}!`, '#dcb8ff'); tocarSom('evento');
    log(`${nomePet(id, antes)} evoluiu para ${nomePet(id, pt.nv)}! ${formaPet(pt.nv) === 2 ? 'Aprendeu' : 'Melhorou'} ${d.hab.nome}.`, '#dcb8ff');
    brilhoPet(40);
  } else { log(`${d.ic} ${nomePet(id, pt.nv)} subiu para o nível ${pt.nv}.`, '#a8fff0'); brilhoPet(14); }
  if (id === P.petAtivo) recalcular();
}
function brilhoPet(n) {
  if (!petEnt) return;
  const p = iso(petEnt.x, petEnt.y);
  for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2; particulas.push({ tipo: 'brilho', x: p.x + Math.cos(a) * 10, y: p.y - 14, vx: Math.cos(a) * 40, vy: -30 - Math.random() * 50, t: 1.1, t0: 1.1 }); }
}
function alimentarPet(mat) {
  const pt = petAtual();
  if (!pt) return;
  if (pt.nv >= P.hab.combate.nv && pt.xp >= xpPet(pt.nv)) { log('Seu pet já alcançou o seu nível. Suba o seu Combate para ele crescer.', '#fde68a'); return; }
  if (!tirarMat(mat, 1)) return;
  tocarSom('coleta'); darXpPet(P.petAtivo, COMIDA_PET[mat]); salvar();
}

// ---------------------------------------------------------------------
//  No mundo: seguir, atacar e usar a habilidade
// ---------------------------------------------------------------------
function andarPet(e, tx, ty, vel, dt, voa) {
  if (!voa) return moverMob(e, tx, ty, vel, dt);
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy);
  if (d < 0.05) return true;
  const s = Math.min(d, vel * dt); e.x += dx / d * s; e.y += dy / d * s; e.dir = dx - dy > 0 ? 1 : -1;
  return false;
}
function alvoDoPet() {
  const m = P.alvo && P.alvo.m;
  if (m && !m.morto && !m.remover && Math.hypot(m.x - P.x, m.y - P.y) <= CLASSES[P.classe].alcance + 1) return m;
  let perto = null, md = 4; // defende de quem está atacando você
  for (const o of ilha.mobs) if (!o.morto && !o.remover && o.estado === 'caçando' && o.alvoId === meuId()) { const d = Math.hypot(o.x - P.x, o.y - P.y); if (d < md) { md = d; perto = o; } }
  return perto;
}
function atualizarPet(dt) {
  const pt = petAtual();
  if (!pt || P.hp <= 0) return;
  const d = PETS[P.petAtivo], e = garantirPet(), forma = formaPet(pt.nv);
  e.fase += dt * 6; e.cd = Math.max(0, e.cd - dt); e.cdHab = Math.max(0, e.cdHab - dt); e.animAtq = Math.max(0, e.animAtq - dt);
  const dJ = Math.hypot(P.x - e.x, P.y - e.y), m = alvoDoPet();
  if (dJ > 8 || e.preso > 0.8) { // ficou para trás: volta para perto
    brilhoPet(6); e.x = P.x; e.y = P.y; e.preso = 0; brilhoPet(6); return;
  }
  const vel = ATR.velMov * (dJ > 3 ? 1.6 : 1.12);
  const dano = ATR.dano * (d.dano + pt.nv * 0.004) * multDano() * ATR.danoPet;
  if (m) {
    const dM = Math.hypot(m.x - e.x, m.y - e.y);
    e.alvo = m;
    if (dM > d.alcance) { if (andarPet(e, m.x, m.y, Math.max(vel, 3.6), dt, d.voa)) e.preso += dt; else e.preso = 0; }
    else {
      e.preso = 0;
      if (e.cd <= 0) {
        e.cd = d.intervalo; e.animAtq = 0.25;
        for (let k = chanceM(ATR.petDuplo) ? 2 : 1; k > 0; k--) {
          if (d.tiro) projeteis.push({ x: e.x, y: e.y, alvo: m, dano, tipo: 'magia', cor: d.tiro, vel: 7 + k * 2 });
          else ferirMob(m, dano);
        }
      }
    }
  } else {
    e.alvo = null;
    if (dJ > 1.15) { if (andarPet(e, P.x, P.y, vel, dt, d.voa)) e.preso += dt; else e.preso = 0; } else e.preso = 0;
  }
  if (forma >= 2 && e.cdHab <= 0 && habilidadePet(P.petAtivo, forma === 3 ? 1.5 : 1, dano, m && !m.morto ? m : null, e)) {
    e.cdHab = d.hab.cd; e.animAtq = 0.3; texto(e.x, e.y, d.hab.nome, '#dcb8ff', 0.8);
  }
}
function curarPeloPet(frac) { curarJogador(Math.round(ATR.vidaMax * frac)); }
// devolve true se a habilidade foi usada
function habilidadePet(id, f, dano, m, e) {
  const perto = (x, y, r) => ilha.mobs.filter((o) => !o.morto && !o.remover && Math.hypot(o.x - x, o.y - y) < r);
  if (id === 'gosminha') { if (P.hp > ATR.vidaMax * 0.75) return false; curarPeloPet(0.08 * f); return true; }
  if (!m || Math.hypot(m.x - e.x, m.y - e.y) > PETS[id].alcance + 0.4) return false;
  if (id === 'lobinho') { ferirMob(m, dano * 3 * f); efeitoAcerto(m.x, m.y, true); return true; }
  if (id === 'casquinha') { if (P.escudo > 0) return false; P.escudo = Math.round(ATR.vidaMax * 0.1 * f); P.escudoT = 7; efeitoHabilidade('escudo', P.x, P.y, 1); return true; }
  if (id === 'golenzinho') { for (const o of perto(e.x, e.y, 1.9)) { ferirMob(o, dano * 1.4 * f); if (!o.chefe) o.atordoado = Math.max(o.atordoado || 0, 1.2 * f); } efeitoHabilidade('grito', e.x, e.y, 1.5); return true; }
  if (id === 'dragonete') { for (const o of perto(m.x, m.y, 1.7)) ferirMob(o, dano * 1.8 * f); const p = iso(m.x, m.y); for (let k = 0; k < 18; k++) particulas.push({ tipo: 'fogo', x: p.x, y: p.y - 6, vx: (Math.random() - 0.5) * 110, vy: -20 - Math.random() * 40, t: 0.6, t0: 0.6, r: 6 }); return true; }
  if (id === 'aurorinha') { for (const o of perto(m.x, m.y, 4).slice(0, 4)) projeteis.push({ x: e.x, y: e.y, alvo: o, dano: dano * 1.3 * f, tipo: 'magia', cor: PETS[id].tiro, vel: 9 }); curarPeloPet(0.04 * f); return true; }
  return false;
}

// ---------------------------------------------------------------------
//  Modelos em blocos (frente = +x). forma: 1 filhote, 2 jovem, 3 adulto
// ---------------------------------------------------------------------
const MODELO_PET = {
  gosminha(m, F) {
    const R = 5 + F, c = '#3ddc84', al = 7 + F * 2;
    for (let z = 0; z < al; z++) { const r = R * Math.sqrt(Math.max(0.12, 1 - Math.pow((z - al * 0.35) / (al * 0.68), 2))); for (let y = -9; y < 9; y++) { const l = Math.floor(Math.sqrt(Math.max(0, r * r - (y + 0.5) * (y + 0.5)))); if (l) m.b(-l, y, z, l * 2, 1, 1, corEsc(c, 0.95 + z * 0.04), 0.03); } }
    for (const y of [-4, 2]) { m.b(R - 2, y, 3, 2, 2, 3, '#10203a', 0); m.b(R - 1, y, 5, 1, 1, 1, '#ffffff', 0); }
    m.b(R - 1, -1, 2, 1, 2, 1, '#ff7a9a', 0);
    if (F === 1) { m.b(0, 0, al, 1, 1, 2, '#2b7d38'); m.b(0, -2, al + 2, 1, 2, 1, '#6be07a'); m.b(0, 1, al + 2, 1, 2, 1, '#6be07a'); }
    if (F === 2) { m.luz(-1, -1, al, 2, 2, 4, '#a8ffcf'); m.luz(-3, 1, al - 1, 2, 2, 2, '#ffffff'); }
    if (F === 3) { m.b(-3, -3, al - 1, 6, 6, 2, '#f2c14a'); for (const [x, y] of [[-3, -3], [2, -3], [-3, 2], [2, 2]]) m.b(x, y, al + 1, 1, 1, 2, '#f2c14a'); m.luz(2, -1, al, 1, 2, 2, '#c79bff'); }
  },
  lobinho(m, F, f, a) {
    const c = ['#aab4cc', '#c3cde6', '#7f8fd8'][F - 1], e = corEsc(c, 0.75), w = 7 + F * 2, h = 2 + F, b = c === '#7f8fd8' ? '#eaf2ff' : '#f4f6ff';
    for (const [x, y, s] of [[-(w >> 1), -3, f], [-(w >> 1), 1, -f], [(w >> 1) - 2, -3, -f], [(w >> 1) - 2, 1, f]]) m.b(x + s, y, 0, 2, 2, h, e);
    m.massa(-(w >> 1) - 1, -3, h, w + 1, 6, 4 + (F > 1 ? 1 : 0), c, 0.08, 0.3); m.b(-(w >> 1) - 3, -1, h + 3, 3, 2, 2, c); m.b(-(w >> 1) - 4, -1, h + 5, 2, 2, 2 + F, b);
    const x = (w >> 1) - 2 + a; m.massa(x, -4, h + 3, 7, 8, 7, c, 0.06, 0.2); m.b(x + 6, -2, h + 3, 2 + (F > 2 ? 1 : 0), 4, 3, b); m.b(x + 8, -1, h + 5, 1, 2, 1, '#141828');
    for (const y of [-4, 2]) { m.b(x + 1, y, h + 10, 2, 2, 2 + (F > 1 ? 1 : 0), e); m.b(x + 6, y === -4 ? -3 : 2, h + 6, 1, 1, 2, F === 3 ? '#7ee6f2' : '#1c2450', 0, F === 3); }
    if (F > 1) m.massa(x - 2, -4, h + 1, 3, 8, 7, b, 0.06, 0.4);
    if (F === 3) { m.luz(x + 6, -1, h + 8, 1, 2, 1, '#ffffff'); for (let k = -4; k < 3; k += 3) m.luz(k, -1, h + 5, 2, 2, 2, '#a9c4ff'); }
    else if (F === 1) m.b(x - 1, -4, h + 3, 1, 8, 1, '#e23a4e');
  },
  casquinha(m, F, f, a) {
    const c = ['#ff8a4a', '#f0603a', '#b83a5a'][F - 1], e = corEsc(c, 0.75), w = 6 + F * 2;
    for (let k = -1; k <= 1; k++) for (const s of [-1, 1]) m.b(k * 3 - 1 + (Math.abs(k * f) % 2), s > 0 ? (w >> 1) : -(w >> 1) - 2, 0, 1, 2, 3, e);
    m.massa(-(w >> 1), -(w >> 1), 2, w, w, 4, c, 0.08, 0.4);
    const casco = ['#c98d54', '#8790ab', '#5a6484'][F - 1]; m.massa(-(w >> 1) - 1, -(w >> 1) + 1, 5, w - 1, w - 2, 3 + F, casco, 0.12, 0.5); m.massa(-(w >> 1), -(w >> 1) + 2, 8 + F, w - 4, w - 4, 2, corEsc(casco, 1.15), 0.1, 0.4);
    for (const s of [-1, 1]) m.massa((w >> 1) + a, s > 0 ? (w >> 1) - 1 : -(w >> 1) - 2, 2, 3 + F, 3, 3 + (F > 1 ? 1 : 0), c, 0.08, 0.2);
    for (const y of [-3, 1]) { m.b((w >> 1) - 1, y, 6, 1, 1, 2, e); m.b((w >> 1) - 1, y, 8, 2, 2, 2, '#ffffff', 0); m.b((w >> 1), y, 8, 1, 1, 2, '#10142c', 0); }
    if (F === 2) for (const y of [-2, 1]) m.b(-3, y, 12, 2, 2, 2, '#aab6cf');
    if (F === 3) { for (const [x, y, h] of [[-4, -2, 6], [-2, 1, 4], [-5, 2, 3]]) { m.luz(x, y, 12, 2, 2, h, '#8a4dff'); m.luz(x, y, 12 + h, 1, 1, 2, '#ffffff'); } }
  },
  golenzinho(m, F, f, a) {
    const c = ['#8fa2bd', '#6fb4dc', '#4a9ae0'][F - 1], w = 5 + F, h = 4 + F;
    for (const [y, s] of [[-w + 1, f], [1, -f]]) m.massa(-2 + s, y, 0, 4, w - 1, 4, corEsc(c, 0.8), 0.1, 0.2);
    m.massa(-3, -w, 3, 6 + (F > 2 ? 1 : 0), w * 2, h + 2, c, 0.12, 0.4); m.luz(3 + (F > 2 ? 1 : 0), -1, 6, 1, 2, 2, '#d8f6ff');
    m.massa(-2, -w - 3, 3, 4, 3, h + 2, c, 0.12, 0.3); m.massa(-2 + a, w, 3 + a, 4, 3, h + 2, c, 0.12, 0.3);
    const z = h + 5; m.massa(-3, -4, z, 7, 8, 6, corEsc(c, 1.1), 0.1, 0.2); for (const y of [-3, 1]) m.luz(4, y, z + 2, 1, 2, 2, '#ffffff');
    if (F === 1) { m.b(-2, -2, z + 6, 4, 4, 1, '#5a9a5a'); m.b(0, 0, z + 7, 1, 1, 2, '#ff9ed0'); }
    if (F >= 2) for (const y of [-w - 2, w]) { m.luz(-1, y, h + 5, 2, 2, F * 2, '#8fe0ff'); m.luz(-1, y, h + 5 + F * 2, 1, 1, 1, '#ffffff'); }
    if (F === 3) for (const [y, k] of [[-3, 4], [-1, 7], [2, 4]]) { m.luz(-2, y, z + 6, 2, 2, k, '#8fe0ff'); m.luz(-2, y, z + 6 + k, 1, 1, 2, '#ffffff'); }
  },
  dragonete(m, F, f, a) {
    const c = ['#ff7a4a', '#f0522e', '#c42f2a'][F - 1], e = corEsc(c, 0.7), w = 6 + F * 2;
    m.massa(-(w >> 1), -3, 4, w, 6, 5 + (F > 1 ? 1 : 0), c, 0.08, 0.4); m.b((w >> 1) - 3, -2, 4, 3, 4, 2, '#ffe0a8'); for (const y of [-3, 1]) { m.b(-2, y, 2, 2, 2, 2, e); }
    for (let k = 0; k < 4 + F; k++) m.b(-(w >> 1) - 1 - k, -1, 5 + (k >> 1), 1, 2, 2, c); m.luz(-(w >> 1) - 5 - F, -1, 7 + (F >> 1), 2, 2, 3, '#ffb23a');
    const bat = f > 0 ? 1 : f < 0 ? -1 : 0; // asas batendo
    for (const s of [-1, 1]) for (let k = 0; k < 4 + F * 2; k++) m.b(-3 - (k >> 2), s > 0 ? 3 + k : -4 - k, 8 + Math.round(k * bat * 0.7) + 1, 5 - (k >> 2), 1, 1, k % 3 === 2 ? '#ffb23a' : e);
    const x = (w >> 1) - 1 + a; m.massa(x, -4, 7, 7, 8, 6, c, 0.06, 0.2); m.b(x + 6, -2, 7, 2, 4, 3, corEsc(c, 1.15));
    for (const y of [-4, 3]) { m.b(x + 5, y, 9, 2, 1, 2, '#fff27a', 0, true); } for (const y of [-3, 2]) { m.b(x + 1, y, 13, 2, 1, F + 1, '#ffe0a8'); if (F === 3) m.b(x - 1, y, 16, 2, 1, 2, '#ffe0a8'); }
    if (F > 1) for (let k = -3; k < 3; k += 2) m.luz(k, 0, 9 + (F > 1 ? 1 : 0), 1, 1, F, '#ffb23a');
  },
  aurorinha(m, F) {
    const c = ['#5ef0d8', '#4fd8f0', '#a58cff'][F - 1], z = 6;
    for (let k = 0; k < 11 + F * 3; k++) { const t = k / (10 + F * 3), r = Math.max(1, Math.round((3 + F * 0.7) * (t < 0.6 ? t / 0.6 : (1 - t) / 0.4 + 0.15))); m.luz(-r, -r, z + k, r * 2, r * 2, 1, corEsc(c, 0.85 + t * 0.3)); }
    for (const y of [-3, 1]) m.b(Math.round(3 + F * 0.7) - 1, y, z + 6 + F, 2, 2, 3, '#10203a', 0); m.luz(-1, -1, z + 11 + F * 3, 2, 2, 2, '#ffffff');
    if (F > 1) for (const [x, y] of [[0, -8], [0, 7], [-8, 0]]) { m.luz(x, y, z + 3, 2, 2, 4, '#dcb8ff'); m.luz(x, y, z + 7, 1, 1, 1, '#ffffff'); }
    if (F === 3) for (let k = 0; k < 8; k++) for (const s of [-1, 1]) m.luz(-3, s > 0 ? 4 + k : -5 - k, z + 5 + k - (k > 5 ? 2 : 0), 1, 1, 5 - (k >> 1), k % 2 ? '#7ee6f2' : '#f0c8ff');
  },
};
function spritePet(id, forma, passo, atq, q) {
  return spriteVox(`T${id}${forma}${passo}${atq ? 1 : 0}`, () => { const m = new Vox(40, 34); MODELO_PET[id](m, forma, passo, atq ? 2 : 0); return m; }, q, 1.15 + forma * 0.1, true);
}
// e: onde o pet está; dono: jogador remoto (ou nada para o seu)
function desenharPet(e, id, nv, tr, dono) {
  const d = PETS[id], F = formaPet(nv), p = iso(e.x, e.y), q = olharDe(e, dono ? null : e.alvo), o = olhares.get(e);
  const anda = o.t && performance.now() - o.t < 160, gosma = id === 'gosminha', t = tr / 1000;
  const passo = d.voa ? (Math.sin(t * 11) > 0 ? 1 : -1) : anda ? Math.round(Math.sin(t * 13)) : 0;
  const alt = d.voa ? 12 + Math.sin(t * 3) * 3 : anda ? Math.abs(Math.sin(t * (gosma ? 9 : 13))) * (gosma ? 6 : 2) : 0;
  sombra(p.x, p.y, 8 + F * 2);
  if (F === 3) brilhoChao(p.x, p.y, 30, '190,140,255', 0.3 + Math.sin(t * 3) * 0.08);
  const ach = gosma ? 1 + Math.sin(t * 7) * 0.07 : 1 + Math.sin(t * 2.4) * 0.015;
  porVox(spritePet(id, F, id === 'aurorinha' || gosma ? 0 : passo, e.animAtq > 0.05, q), p.x, p.y - alt, 1 / ach, ach);
}

// ---------------------------------------------------------------------
//  Tela de pets
// ---------------------------------------------------------------------
function abrirPets() { abrirPainel('Pets', [['pets', 'Pets']], 'pets', renderPets); }
function retratoPet(id, nv, tam) { const F = formaPet(nv); return telaVox(tam, tam, (poe) => poe(spritePet(id, F, id === 'dragonete' ? 1 : 0, false, 0), tam / 2, tam * (PETS[id].voa ? 0.96 : 0.84), tam / 62 * [1.5, 1.3, 1.05][F - 1])); }
function textoBonusPet(id, nv) { return Object.entries(bonusPet(id, nv)).map(([k, v]) => `+${v.toLocaleString('pt-BR')}${NOME_BONUS_PET[k][1]} ${NOME_BONUS_PET[k][0]}`).join(' · '); }
function linhaPet(id, nv, info, bt) {
  const l = el('div', `<div class="petRet"></div><div class="info">${info}</div>`, 'lin');
  l.firstChild.appendChild(retratoPet(id, nv, 56));
  if (bt) l.appendChild(bt);
  return l;
}
function renderPets(corpo) {
  if (!Object.keys(P.pets).length) {
    corpo.appendChild(el('div', '<div class="itnome">Escolha seu primeiro companheiro</div><div class="peq">Ele luta ao seu lado e cresce junto com você. Os outros podem aparecer depois, ao derrotar monstros.</div>', 'cartao'));
    for (const id in PETS) if (PETS[id].inicial) corpo.appendChild(linhaPet(id, 1, `<b>${PETS[id].nomes[0]}</b><div class="peq">${PETS[id].desc}</div><div class="af">${textoBonusPet(id, 1)}</div>`, botao('Escolher', () => { ganharPet(id); redesenharPainel(); })));
    return;
  }
  const pt = petAtual();
  if (pt) {
    const id = P.petAtivo, d = PETS[id], F = formaPet(pt.nv), nec = xpPet(pt.nv), teto = pt.nv >= P.hab.combate.nv;
    const c = el('div', `<div class="petRet"></div><div class="itnome">${nomePet(id, pt.nv)} · Nv ${pt.nv}</div>
      <div class="barra" style="height:12px;margin:8px 0 4px"><div style="width:${Math.min(100, pt.xp / nec * 100)}%;background:linear-gradient(90deg,#7a3fe8,#7ee6f2)"></div></div>
      <div class="peq">${teto ? 'No seu nível de Combate. Ele sobe quando você subir.' : `${fmt(pt.xp)} / ${fmt(nec)} XP`}</div>
      <div class="af" style="margin-top:8px">${textoBonusPet(id, pt.nv)}</div>
      <div style="margin-top:6px"><b>${d.hab.nome}</b> <span class="peq">${F === 1 ? `🔒 nível ${PET_FORMAS[1]}` : F === 3 ? 'melhorada' : ''}</span><div class="peq">${d.hab.desc}</div></div>
      <div class="petFormas"></div>`, 'cartao');
    c.style.textAlign = 'center';
    c.querySelector('.petRet').appendChild(retratoPet(id, pt.nv, 120));
    PET_FORMAS.forEach((n) => { const f = el('div', '', pt.nv >= n ? 'on' : ''); f.appendChild(retratoPet(id, n, 62)); f.appendChild(el('span', `Nv ${n}`)); c.querySelector('.petFormas').appendChild(f); });
    const bs = el('div', '', 'botoes');
    for (const mat in COMIDA_PET) if (qtdMat(mat) > 0) bs.appendChild(botao(`${MATERIAIS[mat].ic} ${MATERIAIS[mat].nome} (${qtdMat(mat)})<br><small>+${COMIDA_PET[mat]} XP</small>`, () => { alimentarPet(mat); redesenharPainel(); }, false, teto && pt.xp >= nec));
    if (!bs.children.length) c.appendChild(el('div', 'Cozinhe peixes na fogueira para alimentar seu pet e dar XP a ele.', 'peq'));
    bs.appendChild(botao('Descansar', () => { chamarPet(null); redesenharPainel(); }, true));
    c.appendChild(bs); corpo.appendChild(c);
  }
  for (const id in PETS) {
    if (id === P.petAtivo) continue;
    const d = PETS[id], q = P.pets[id];
    if (q) corpo.appendChild(linhaPet(id, q.nv, `<b>${nomePet(id, q.nv)}</b> <span class="peq">Nv ${q.nv}</span><div class="peq">${d.desc}</div><div class="af">${textoBonusPet(id, q.nv)}</div>`, botao('Chamar', () => { chamarPet(id); redesenharPainel(); })));
    else { const l = linhaPet(id, 1, `<b>???</b><div class="peq">Pode aparecer ao derrotar: ${MONSTROS[d.chefe || d.mob].nome}</div>`); l.classList.add('petFalta'); corpo.appendChild(l); }
  }
}
