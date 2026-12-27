'use strict';
// =====================================================================
//  Habilidades dos níveis 50, 90, 130 e 180 de Combate, zonas no chão,
//  bônus temporários (P.bf) e a escolha das que ficam na barra.
//  Cada habilidade:
//    semAlvo  não precisa de um monstro ao alcance
//    longe    alcance extra para achar o alvo
//    auto()   quando o AUTO pode usar (sem isso, sempre que estiver pronta)
//    usar(alvo, base)   base = dano de um ataque comum, já com os bônus
// =====================================================================

// ----- bônus temporários: P.bf = { nome: segundos que faltam } -----
const temBf = (id) => !!(P.bf && P.bf[id] > 0);
function darBf(id, t, txt, cor) { (P.bf || (P.bf = {}))[id] = t; aviso(txt, cor); }
function limparEfeitosHab() {
  P.bf = {};
  if (ilha && ilha.zonas) ilha.zonas = ilha.zonas.filter((z) => z.segue !== P);
}
const multVelAtq = () => (temBf('sangue') ? 1.25 : 1) * (temBf('falcao') ? 1.3 : 1);
const critExtra = () => (temBf('falcao') ? 25 : 0);
const rouboExtra = () => (temBf('sangue') ? 0.06 : 0);
// Muralha: cada golpe recebido machuca quem está em volta
function revidarMuralha() {
  if (P.bf.revide > 0) return;
  P.bf.revide = 0.5;
  const base = ATR.dano * multDano();
  for (const m of vivosPerto(P.x, P.y, 2.4)) ferirMob(m, base * 0.8);
  avisarEfeito('revide', P.x, P.y, 2.4);
}
// Anjo da Guarda: devolve true se evitou a queda
function salvarDaQueda() {
  if (!temBf('anjo')) return false;
  P.bf.anjo = 0;
  P.hp = Math.round(ATR.vidaMax * 0.4);
  aviso('👼 O anjo salvou você!', '#ffe9a0');
  avisarEfeito('anjo', P.x, P.y, 2);
  tocarSom('nivel');
  return true;
}

// ----- controle de monstros: quem decide é o anfitrião -----
// Depois de cada atordoamento o monstro resiste aos próximos por um tempo, venham de onde vierem
// (habilidade, passiva, pet ou amigo). Sem isso, quem bate rápido deixa todos parados para sempre.
const RESISTE_ATORDOAR = 5, RESISTE_ATORDOAR_CHEFE = 12; // segundos, contados do fim do atordoamento
const resisteAtordoar = (m) => m.resisteAte > tempoIlha;
function atordoar(m, s, gelo, quieto) {
  if (m.morto) return;
  if (resisteAtordoar(m)) { if (!quieto && !(m.atordoado > 0)) texto(m.x, m.y - 0.5, 'Resistiu!', '#cbd5e1', 0.9); return; }
  m.atordoado = s;
  if (gelo) m.congelado = s;
  m.resisteAte = tempoIlha + s + (m.chefe ? RESISTE_ATORDOAR_CHEFE : RESISTE_ATORDOAR);
  if (rede.modo === 'cliente') redeEnviar({ t: 'atordoar', i: ilha.idx, u: m.uid, s, g: gelo ? 1 : 0 });
}

// ----- zonas no chão -----
//  t duração · int segundos entre os pulsos · lento/puxa valem também para as zonas dos amigos
//  aoPulsar(z) troca o dano padrão (todos na área) · pulso(z) é só visual e roda em todos os celulares
const ZONAS = {
  nevasca: { t: 4, int: 0.5, cor: '191,219,254', part: 'neve', lento: 1.5 },
  brasas: { t: 3, int: 0.5, cor: '251,146,60', part: 'fogo' },
  orbe: { t: 4, int: 0.5, cor: '91,33,182', part: 'vazio', puxa: 2.4 },
  meteoros: { t: 4, int: 0.5, cor: '248,113,60', part: 'fogo', aoPulsar(z) {
    const l = vivosPerto(z.x, z.y, z.r), a = Math.random() * 6.3, d = Math.random() * z.r;
    const c = l.length ? escolher(l) : { x: z.x + Math.cos(a) * d, y: z.y + Math.sin(a) * d }, x = c.x, y = c.y;
    for (const m of vivosPerto(x, y, 1.6)) ferirMob(m, z.dano);
    ilha.efeitos.push({ tipo: 'mago', x, y, t: 0.5, r: 1.6 });
    avisarEfeito('mago', x, y, 1.6);
  } },
  flechas: { t: 5, int: 0.5, cor: '134,239,172', part: null, pulso: (z) => efeitoHabilidade('arqueiro', z.x, z.y, z.r) },
  solo: { t: 6, int: 0.5, cor: '255,226,130', part: 'luz', aoPulsar(z) {
    for (const m of vivosPerto(z.x, z.y, z.r)) ferirMob(m, z.dano);
    z.n = (z.n || 0) + 1;
    if (z.n % 2) return; // a cura vem uma vez por segundo
    const q = Math.round(ATR.vidaMax * 0.04);
    if (Math.hypot(P.x - z.x, P.y - z.y) < z.r) curarJogador(q);
    if (rede.modo) redeEnviar({ t: 'cura', i: ilha.idx, x: z.x, y: z.y, r: z.r, q });
  } },
  titas: { t: 4.7, int: 0.8, cor: '248,113,60', part: 'fogo', segue: true, pulso: (z) => efeitoHabilidade('ondaTita', z.x, z.y, z.r) },
  ira: { t: 2.9, int: 0.5, cor: '255,226,130', part: 'luz', aoPulsar(z) {
    const l = vivosPerto(z.x, z.y, z.r).slice(0, 8);
    for (const m of l) ferirMob(m, z.dano);
    curarJogador(Math.round(ATR.vidaMax * 0.03));
    if (l.length) avisarEfeito('julgamento', z.x, z.y, 1, { pts: l.map((m) => [Math.round(m.x * 100) / 100, Math.round(m.y * 100) / 100]) });
  } },
};
// cria a zona aqui e avisa os amigos (eles só desenham; o dano é seu)
function criarZona(tipo, x, y, r, dano) {
  porZona(tipo, x, y, r, dano, ZONAS[tipo].segue ? P : null, true);
  avisarEfeito(tipo, x, y, r);
}
function porZona(tipo, x, y, r, dano, segue, minha) {
  (ilha.zonas || (ilha.zonas = [])).push({ tipo, x, y, r, t: ZONAS[tipo].t, tick: 0, dano, segue, minha });
}
function atualizarZonas(dt) {
  if (!ilha.zonas || !ilha.zonas.length) return;
  const nesta = ilha;
  for (const z of nesta.zonas) {
    const d = ZONAS[z.tipo];
    z.t -= dt; z.tick -= dt;
    if (z.segue) { z.x = z.segue.x; z.y = z.segue.y; }
    if (d.puxa && rede.modo !== 'cliente') {
      for (const m of vivosPerto(z.x, z.y, z.r)) if (!m.chefe && Math.hypot(m.x - z.x, m.y - z.y) > 0.5) moverMob(m, z.x, z.y, d.puxa, dt);
    }
    if (z.tick > 0 || z.t < 0.02) continue;
    z.tick += d.int;
    if (d.lento) for (const m of vivosPerto(z.x, z.y, z.r)) m.lento = d.lento;
    if (z.minha) { if (d.aoPulsar) d.aoPulsar(z); else for (const m of vivosPerto(z.x, z.y, z.r)) ferirMob(m, z.dano); }
    if (d.pulso) d.pulso(z);
  }
  nesta.zonas = nesta.zonas.filter((z) => z.t > 0);
}

// ----- movimento: cai perto de (x, y), mas só onde dá para voltar andando -----
function saltarPara(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  if (!andavel(ilha, i, j) || !acharCaminho(ilha, Math.floor(P.x), Math.floor(P.y), i, j)) return false;
  P.x = x; P.y = y; P.caminho = [];
  return true;
}

// ---------------------------------------------------------------------
//  As habilidades
// ---------------------------------------------------------------------
const HABS_ALTAS = {
  guerreiro: [
    { id: 'salto', nome: 'Salto Esmagador', ic: '🦘', nv: 50, cd: 10, longe: 6, desc: 'Salta sobre o alvo (até 9 de distância): 260% em volta da queda e atordoa por 1s.', usar(alvo, base) {
      const ox = P.x, oy = P.y, d = Math.hypot(alvo.x - P.x, alvo.y - P.y) || 1, ux = (alvo.x - P.x) / d, uy = (alvo.y - P.y) / d;
      for (let k = d - 0.8; k > 0; k -= 0.25) if (saltarPara(ox + ux * k, oy + uy * k)) break;
      const { x, y } = alvo;
      for (const m of vivosPerto(x, y, 2.4)) { ferirMob(m, base * 2.6); atordoar(m, 1); }
      avisarEfeito('salto', x, y, 2.4, { ox, oy });
    } },
    { id: 'sangue', nome: 'Sede de Sangue', ic: '🩸', nv: 90, cd: 24, semAlvo: true, som: 'nivel', desc: 'Por 10s: +25% de velocidade de ataque e 6% do dano que você causa vira vida.', usar() {
      darBf('sangue', 10, '🩸 Sede de Sangue!', '#ff8a8a'); avisarEfeito('grito', P.x, P.y, 2.5);
    } },
    { id: 'muralha', nome: 'Muralha', ic: '🧱', nv: 130, cd: 28, semAlvo: true, som: 'nivel', auto: () => P.hp < ATR.vidaMax * 0.7, desc: 'Por 7s você recebe 60% menos dano, e cada golpe recebido fere quem está em volta (80%).', usar() {
      darBf('muralha', 7, '🧱 Muralha!', '#d6c7a8'); avisarEfeito('muralha', P.x, P.y, 1.6);
    } },
    { id: 'titas', nome: 'Fúria dos Titãs', ic: '🌋', nv: 180, cd: 30, semAlvo: true, auto: () => vivosPerto(P.x, P.y, 2.5).length > 0, desc: 'O chão explode 6 vezes em volta de você, por onde você andar: 170% em cada onda.', usar(alvo, base) {
      texto(P.x, P.y - 1, 'Fúria dos Titãs!', '#ffb27a', 1.2); criarZona('titas', P.x, P.y, 3.2, base * 1.7);
    } },
  ],
  mago: [
    { id: 'passo', nome: 'Passo Arcano', ic: '🌌', nv: 50, cd: 12, auto: () => vivosPerto(P.x, P.y, 2.2).length > 0, desc: 'Você some e reaparece longe do alvo. Onde estava, explode: 220% e atordoa por 1,5s.', usar(alvo, base) {
      const ox = P.x, oy = P.y, a0 = Math.atan2(P.y - alvo.y, P.x - alvo.x), sp = alvo.spawn, l = [];
      for (const d of [4, 3, 2]) for (let k = -4; k <= 4; k++) l.push([ox + Math.cos(a0 + k * 0.4) * d, oy + Math.sin(a0 + k * 0.4) * d]);
      // longe do alvo, mas sem arrastá-lo para fora da área dele (ele desistiria e voltaria com a vida cheia)
      const nota = ([x, y]) => Math.min(4, Math.hypot(x - alvo.x, y - alvo.y)) * 2 - Math.max(0, Math.hypot(x - sp.x, y - sp.y) - 3);
      l.sort((q, r) => nota(r) - nota(q));
      for (const [x, y] of l) if (saltarPara(x, y)) break;
      for (const m of vivosPerto(ox, oy, 2.4)) { ferirMob(m, base * 2.2); atordoar(m, 1.5); }
      direcional.pausa = Math.max(direcional.pausa, 1.2); // não volta logo para perto do monstro
      avisarEfeito('passo', P.x, P.y, 2.4, { ox, oy });
    } },
    { id: 'orbe', nome: 'Orbe do Vazio', ic: '🕳️', nv: 90, cd: 16, desc: 'Por 4s puxa os monstros para o centro e causa 50% a cada meio segundo. Não arrasta chefes.', usar(alvo, base) {
      criarZona('orbe', alvo.x, alvo.y, 3, base * 0.5);
    } },
    { id: 'tempo', nome: 'Distorção do Tempo', ic: '⏳', nv: 130, cd: 40, semAlvo: true, som: 'nivel', auto: () => habsEmUso().filter((h) => cdDe(h) > 3).length >= 3, desc: 'Zera a recarga das outras habilidades e dá +20% de dano por 8s.', usar() {
      P.cds = {}; darBf('tempo', 8, '⏳ Distorção do Tempo!', '#c4b5fd'); avisarEfeito('tempo', P.x, P.y, 2);
    } },
    { id: 'meteoros', nome: 'Chuva de Meteoros', ic: '🌠', nv: 180, cd: 28, desc: 'Por 4s caem 8 meteoros sobre os inimigos da área: 130% cada, em volta de onde cair.', usar(alvo, base) {
      texto(P.x, P.y - 1, 'Chuva de Meteoros!', '#ffb27a', 1.2); criarZona('meteoros', alvo.x, alvo.y, 3.4, base * 1.3);
    } },
  ],
  arqueiro: [
    { id: 'explosiva', nome: 'Flecha Explosiva', ic: '💣', nv: 50, cd: 9, desc: 'Explode no alvo (200% em área) e deixa o chão em chamas por 3s: 20% a cada meio segundo.', usar(alvo, base) {
      const { x, y } = alvo;
      for (const m of vivosPerto(x, y, 2)) ferirMob(m, base * 2);
      avisarEfeito('explosiva', x, y, 2);
      criarZona('brasas', x, y, 2, base * 0.2);
    } },
    { id: 'falcao', nome: 'Olhar do Falcão', ic: '🦅', nv: 90, cd: 24, semAlvo: true, som: 'nivel', desc: 'Por 10s: +30% de velocidade de ataque e +25% de chance de crítico.', usar() {
      darBf('falcao', 10, '🦅 Olhar do Falcão!', '#a8ffb0'); avisarEfeito('falcao', P.x, P.y, 2);
    } },
    { id: 'marca', nome: 'Marca do Caçador', ic: '🔻', nv: 130, cd: 20, desc: 'Acerta 180% e marca o alvo por 10s: ele recebe 30% a mais do seu dano.', usar(alvo, base) {
      alvo.marca = 10; ferirMob(alvo, base * 1.8); avisarEfeito('marca', alvo.x, alvo.y, 1);
    } },
    { id: 'flechas', nome: 'Tempestade de Flechas', ic: '🌪️', nv: 180, cd: 28, desc: 'Flechas cobrem uma área grande por 5s: 95% a cada meio segundo.', usar(alvo, base) {
      texto(P.x, P.y - 1, 'Tempestade de Flechas!', '#a8ffb0', 1.2); criarZona('flechas', alvo.x, alvo.y, 3.4, base * 0.95);
    } },
  ],
  clerigo: [
    { id: 'solo', nome: 'Solo Sagrado', ic: '⛪', nv: 50, cd: 16, semAlvo: true, auto: () => vivosPerto(P.x, P.y, 3.2).length > 0, desc: 'O chão em volta brilha por 6s: fere 30% a cada meio segundo e cura 4% da vida por segundo, sua e dos amigos dentro.', usar(alvo, base) {
      criarZona('solo', P.x, P.y, 3.2, base * 0.3);
    } },
    { id: 'lanca', nome: 'Lança de Luz', ic: '🔆', nv: 90, cd: 9, longe: 2, desc: 'Atravessa todos em linha (260%) e cura 3% da sua vida por inimigo atingido, até 15%.', usar(alvo, base) {
      const dx = alvo.x - P.x, dy = alvo.y - P.y, dd = Math.hypot(dx, dy) || 1, l = emLinha(dx, dy, 7, 0.8);
      for (const m of l) ferirMob(m, base * 2.6);
      curarJogador(Math.round(ATR.vidaMax * Math.min(0.15, l.length * 0.03)));
      avisarEfeito('lanca', P.x + dx / dd * 7, P.y + dy / dd * 7, 1);
    } },
    { id: 'anjo', nome: 'Anjo da Guarda', ic: '👼', nv: 130, cd: 75, semAlvo: true, som: 'nivel', auto: () => P.hp < ATR.vidaMax * 0.5, desc: 'Por 12s, se você fosse cair, fica de pé com 40% da vida.', usar() {
      darBf('anjo', 12, '👼 Anjo da Guarda!', '#ffe9a0'); avisarEfeito('bencao', P.x, P.y, 2);
    } },
    { id: 'ira', nome: 'Ira Celestial', ic: '🌅', nv: 180, cd: 28, desc: 'Seis ondas de luz em 3s: 150% em até 8 inimigos, e cada onda cura 3% da sua vida.', usar(alvo, base) {
      texto(P.x, P.y - 1, 'Ira Celestial!', '#ffe9a0', 1.2); criarZona('ira', alvo.x, alvo.y, 4.2, base * 1.5);
    } },
  ],
};
for (const c in HABS_ALTAS) HABS_CLASSE[c].push(...HABS_ALTAS[c]);

function atualizarHabsAltas(dt) {
  if (P.bf) for (const k in P.bf) if (P.bf[k] > 0) P.bf[k] -= dt;
  for (const m of ilha.mobs) if (m.marca > 0) m.marca -= dt;
  atualizarZonas(dt);
}

// ---------------------------------------------------------------------
//  Barra de atalhos: 3 espaços, mais um no nível 50 e outro no 90.
//  No save: P.barra = [ids]. A primeira habilidade fica no botão grande.
// ---------------------------------------------------------------------
const NV_ESPACO = [1, 1, 1, 50, 90];
const espacosLivres = () => NV_ESPACO.filter((n) => P.hab.combate.nv >= n).length;
function limparBarra(l, classe) {
  const ids = HABS_CLASSE[classe].slice(1).map((h) => h.id), r = [];
  for (const id of Array.isArray(l) ? l : []) if (ids.includes(id) && !r.includes(id) && r.length < NV_ESPACO.length) r.push(id);
  for (const id of ids) if (r.length < NV_ESPACO.length && !r.includes(id)) r.push(id);
  return r;
}
const habPorId = (id) => habsClasse().find((h) => h.id === id);
const habsEmUso = () => [habsClasse()[0], ...P.barra.slice(0, espacosLivres()).map(habPorId)];
function porNaBarra(id, k) {
  const antes = P.barra.indexOf(id);
  if (antes >= 0) P.barra[antes] = P.barra[k]; // já estava na barra: as duas trocam de lugar
  P.barra[k] = id;
  montarBarraHab(); salvar(); tocarSom('botao');
}
function anunciarHabs(de, ate) {
  for (const h of habsClasse()) if (h.nv > de && h.nv <= ate) {
    aviso(`${h.ic} Nova habilidade: ${h.nome}!`, '#d3b4ff');
    log(`${h.ic} ${h.nome} liberada! ${habsEmUso().includes(h) ? 'Já está na barra.' : 'Para usar, coloque na barra em 📜 Habilidades.'}`, '#d3b4ff');
  }
}
// painel 📜: os espaços da barra e a lista de habilidades
function renderHabilidadesClasse(corpo, pa) {
  const n = espacosLivres(), c = el('div', '<b>Habilidades de classe</b><div class="peq">Liberadas pelo nível de Combate. Toque num espaço da barra e depois em "Usar" na habilidade que quer ali. Quem é atordoado ou congelado resiste (🛡️) por 5s depois; chefes, por 12s.</div>', 'cartao');
  if (!(pa.espHab < n)) pa.espHab = n - 1;
  const g = el('div', '', 'espHab');
  NV_ESPACO.forEach((nv, k) => {
    const b = el('div', k < n ? habPorId(P.barra[k]).ic : `🔒<small>${nv}</small>`, 'slot' + (k < n && k === pa.espHab ? ' sel' : ''));
    if (k < n) b.onclick = () => { pa.espHab = k; tocarSom('botao'); redesenharPainel(); };
    g.appendChild(b);
  });
  c.appendChild(g);
  habsClasse().forEach((h, i) => {
    const lib = habLiberada(h), k = P.barra.indexOf(h.id), rec = String(Math.round(h.cd * ATR.cdHab * 10) / 10).replace('.', ',');
    const l = el('div', `<div class="ic">${h.ic}</div><div class="info"><b>${h.nome}</b> <span class="peq">· ${lib ? `recarga ${rec}s` : `🔒 nível ${h.nv} de Combate`}</span><div class="peq">${h.desc}</div></div>`, 'lin');
    if (!lib) l.style.opacity = 0.55;
    else if (i === 0) l.appendChild(el('span', 'Botão<br>grande', 'peq'));
    else l.appendChild(k === pa.espHab ? botao('Aqui', null, true, true) : botao('Usar', () => { porNaBarra(h.id, pa.espHab); redesenharPainel(); }, k >= 0));
    c.appendChild(l);
  });
  corpo.appendChild(c);
}

// ---------------------------------------------------------------------
//  Efeitos na tela (chamados por efeitoHabilidade, em visual.js)
//  p = destino na tela, o = origem, r = raio em pixels
// ---------------------------------------------------------------------
const poeParts = (n, f) => { for (let k = 0; k < n; k++) { const q = f(k); q.t0 = q.t; particulas.push(q); } };
function explosao(p, r, n, tipo, cores) {
  poeParts(n, () => { const a = Math.random() * 6.3, v = 40 + Math.random() * r; return { tipo, x: p.x, y: p.y - 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5 - 40, g: tipo === 'lasca' ? 220 : 0, t: 0.6, r: 4 + Math.random() * 5, cor: cores && escolher(cores) }; });
}
const EFEITOS_ALTOS = {
  salto(p, o, r, u) {
    poeParts(10, (k) => ({ tipo: 'fumaca', x: o.x + (p.x - o.x) * k / 9, y: o.y + (p.y - o.y) * k / 9 - Math.sin(k / 9 * Math.PI) * 50, vx: 0, vy: 0, t: 0.45, r: 5 }));
    u.anel(p, r, '253,224,71', 0.45); u.anel(p, r * 0.6, '255,255,255', 0.35);
    explosao(p, r, 18, 'lasca', ['#78716c', '#a8a29e', '#57534e']); tremerTela(8);
  },
  revide(p, o, r, u) { u.anel(p, r, '214,199,168', 0.3); },
  muralha(p, o, r, u) { u.anel(p, r, '214,199,168', 0.5); explosao(p, r, 12, 'lasca', ['#a8a29e', '#d6c7a8', '#78716c']); tremerTela(4); },
  ondaTita(p, o, r, u) {
    u.anel(p, r, '251,146,60', 0.45); u.anel(p, r * 0.6, '253,224,71', 0.35);
    poeParts(12, (k) => { const a = k / 12 * 6.283; return { tipo: 'fogo', x: p.x + Math.cos(a) * r * 0.8, y: p.y + Math.sin(a) * r * 0.4, vx: 0, vy: -90 - Math.random() * 50, t: 0.5, r: 7 }; });
    tremerTela(5);
  },
  passo(p, o, r, u) {
    for (const q of [o, p]) { u.anel(q, q === o ? r : 24, '167,139,250', 0.45); explosao(q, q === o ? r : 20, 12, 'lasca', ['#c4b5fd', '#8b5cf6', '#ffffff']); }
    tremerTela(4);
  },
  tempo(p, o, r, u) { for (let k = 0; k < 4; k++) u.anel(p, r * (0.4 + k * 0.3), '196,181,253', 0.3 + k * 0.15); },
  explosiva(p, o, r, u) { u.linha('254,215,170', 3, 0.2); u.anel(p, r, '251,146,60', 0.45); explosao(p, r, 24, 'fogo'); tremerTela(6); },
  falcao(p, o, r, u) { u.anel(p, r, '134,239,172', 0.5); poeParts(14, (k) => { const a = k / 14 * 6.283; return { tipo: 'brilho', x: p.x + Math.cos(a) * 20, y: p.y - 10 + Math.sin(a) * 10, vx: Math.cos(a) * 20, vy: -70, t: 0.8 }; }); },
  marca(p, o, r, u) { u.linha('248,113,113', 5, 0.3); u.anel({ x: p.x, y: p.y - 16 }, 34, '248,113,113', 0.5); u.anel({ x: p.x, y: p.y - 16 }, 18, '255,255,255', 0.4); },
  lanca(p, o, r, u) { u.linha('255,226,130', 16, 0.4); u.linha('255,255,255', 6, 0.35); tremerTela(4); },
  anjo(p, o, r, u) { u.coluna(p); u.anel(p, r, '255,226,130', 0.7); tremerTela(5); },
};
// as que criam uma zona só marcam a área
for (const z of ['brasas', 'orbe', 'meteoros', 'flechas', 'solo', 'titas', 'ira']) EFEITOS_ALTOS[z] = (p, o, r, u) => u.anel(p, r, ZONAS[z].cor, 0.5);

// partículas que saem da zona a cada quadro
function particulasZona(z) {
  const tipo = ZONAS[z.tipo].part, c = iso(z.x, z.y), rr = z.r * TW / 2;
  if (!tipo) return;
  for (let k = 0; k < (tipo === 'neve' ? 3 : 1); k++) {
    const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * rr, x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d * 0.5;
    if (tipo === 'neve') particulas.push({ tipo: 'neve', x: x + 15, y: y - 60, vx: -25, vy: 100, t: 0.6, t0: 0.6 });
    else if (tipo === 'fogo') particulas.push({ tipo: 'fogo', x, y, vx: 0, vy: -35, t: 0.45, t0: 0.45, r: 4 });
    else if (tipo === 'luz') particulas.push({ tipo: 'brilho', x, y, vx: 0, vy: -45, t: 0.7, t0: 0.7 });
    else particulas.push({ tipo: 'lasca', x, y: y - 8, vx: (c.x - x) * 2, vy: (c.y - 14 - y) * 2, t: 0.45, t0: 0.45, cor: escolher(['#a78bfa', '#6d28d9', '#ddd6fe']) });
  }
}
function desenharZona(z, tr) {
  const c = iso(z.x, z.y), rr = z.r * TW / 2, cor = ZONAS[z.tipo].cor, a = Math.min(1, z.t) * (0.3 + Math.sin(tr / 150) * 0.05);
  ctx.fillStyle = `rgba(${cor},${a.toFixed(3)})`; ctx.beginPath(); ctx.ellipse(c.x, c.y, rr, rr / 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = z.tipo === 'nevasca' ? `rgba(255,255,255,${(a * 1.5).toFixed(3)})` : `rgba(${cor},${Math.min(1, a * 2.4).toFixed(3)})`; ctx.lineWidth = 2; ctx.stroke();
  if (z.tipo !== 'orbe') return;
  const f = Math.min(1, z.t * 2); // o buraco no centro, com anéis girando
  for (let k = 0; k < 3; k++) { const q = ((tr / 900 + k / 3) % 1); ctx.strokeStyle = `rgba(196,181,253,${(q * 0.8 * f).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(c.x, c.y, rr * (1 - q), rr * (1 - q) / 2, 0, 0, Math.PI * 2); ctx.stroke(); }
  brilhoChao(c.x, c.y, 40, '139,92,246', 0.8 * f);
  ctx.fillStyle = '#0a0418'; ctx.beginPath(); ctx.ellipse(c.x, c.y, 17 * f, 8.5 * f, 0, 0, Math.PI * 2); ctx.fill();
}
// brilho em volta do jogador enquanto um bônus dura
const AURA_BF = { sangue: '239,68,68', muralha: '214,199,168', tempo: '167,139,250', falcao: '134,239,172', anjo: '255,233,160' };
function desenharAuras(p, t) {
  let k = 0;
  for (const id in AURA_BF) if (temBf(id)) {
    const fim = P.bf[id] < 2 ? 0.5 + 0.5 * Math.sin(t * 14) : 1; // pisca quando está acabando
    ctx.strokeStyle = `rgba(${AURA_BF[id]},${((0.7 + Math.sin(t * 6) * 0.2) * fim).toFixed(3)})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 30 + k * 5, 15 + k * 2.5, 0, 0, Math.PI * 2); ctx.stroke();
    k++;
  }
  if (temBf('muralha')) {
    ctx.fillStyle = 'rgba(214,199,168,.16)'; ctx.strokeStyle = 'rgba(214,199,168,.75)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); for (let n = 0; n < 6; n++) { const a = n * Math.PI / 3 + Math.PI / 6; ctx.lineTo(p.x + Math.cos(a) * 30, p.y - 24 + Math.sin(a) * 36); } ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (temBf('anjo')) { ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(p.x, p.y - (P.classe === 'mago' ? 88 : 76) + Math.sin(t * 3) * 2, 11, 4.5, 0, 0, Math.PI * 2); ctx.stroke(); }
}
