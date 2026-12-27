'use strict';
// =====================================================================
//  ILHA AURORA - dados do jogo (classes, itens, monstros, ilhas)
//  Para equilibrar o jogo, quase tudo pode ser ajustado aqui.
// =====================================================================

const CLASSES = {
  guerreiro: {
    nome: 'Guerreiro', ic: '⚔️', cor: '#dc2626',
    desc: 'Muita vida e defesa. Luta corpo a corpo.',
    vida: 120, vidaNv: 14, alcance: 1.4, intervalo: 1.0, projetil: null,
    habilidade: { nome: 'Redemoinho', ic: '🌀', desc: 'Gira a arma e acerta todos ao redor (180%).', mult: 1.8, raio: 2.2, emVolta: true, cd: 6 },
    arma: 'espada',
  },
  mago: {
    nome: 'Mago', ic: '🪄', cor: '#7c3aed',
    desc: 'Pouca vida, ataques mágicos de longe com muito dano.',
    vida: 80, vidaNv: 9, alcance: 5.0, intervalo: 1.25, projetil: 'magia',
    habilidade: { nome: 'Meteoro', ic: '☄️', desc: 'Um meteoro cai no alvo e em quem estiver perto (240%).', mult: 2.4, raio: 1.8, emVolta: false, cd: 7 },
    arma: 'cajado',
  },
  arqueiro: {
    nome: 'Arqueiro', ic: '🏹', cor: '#16a34a',
    desc: 'Ataques rápidos de longe e bastante crítico.',
    vida: 95, vidaNv: 11, alcance: 6.0, intervalo: 0.85, projetil: 'flecha', critBase: 8,
    habilidade: { nome: 'Chuva de Flechas', ic: '🌧️', desc: 'Flechas caem numa área em volta do alvo (160%).', mult: 1.6, raio: 2.4, emVolta: false, cd: 6 },
    arma: 'arco',
  },
  clerigo: {
    nome: 'Clérigo', ic: '✨', cor: '#e0b030',
    desc: 'Luta de meia distância com luz. Cura a si mesmo e aos amigos.',
    vida: 105, vidaNv: 12, alcance: 3.2, intervalo: 1.1, projetil: 'magia', corProjetil: '255,220,120',
    habilidade: { nome: 'Luz Sagrada', ic: '🌟', desc: 'Fere quem está em volta (130%) e cura você e os amigos perto.', mult: 1.3, raio: 2.6, emVolta: true, cd: 7 },
    arma: 'maca',
  },
};

// ---------------------------------------------------------------------
//  Materiais e consumíveis
// ---------------------------------------------------------------------
const MATERIAIS = {
  madeira:     { nome: 'Madeira',              ic: '🪵', valor: 2 },
  cobre:       { nome: 'Minério de Cobre',     ic: '🟤', valor: 3 },
  couro:       { nome: 'Couro de Lobo',        ic: '🟫', valor: 3 },
  casca:       { nome: 'Casca de Caranguejo',  ic: '🦀', valor: 3 },
  gel:         { nome: 'Gel de Gosma',         ic: '🟢', valor: 2 },

  madeiraS:    { nome: 'Madeira Sombria',      ic: '🪵', valor: 6 },
  ferro:       { nome: 'Minério de Ferro',     ic: '⚙️', valor: 7 },
  seda:        { nome: 'Seda de Aranha',       ic: '🕸️', valor: 7 },
  osso:        { nome: 'Osso Antigo',          ic: '🦴', valor: 7 },
  nucleo:      { nome: 'Núcleo de Pedra',      ic: '🪨', valor: 8 },

  madeiraB:    { nome: 'Madeira de Brasa',     ic: '🔥', valor: 12 },
  obsidiana:   { nome: 'Obsidiana',            ic: '🖤', valor: 14 },
  escama:      { nome: 'Escama de Salamandra', ic: '🐉', valor: 14 },
  presa:       { nome: 'Presa de Troll',       ic: '🦷', valor: 14 },
  cinza:       { nome: 'Cinza Arcana',         ic: '🌫️', valor: 15 },

  madeiraC:    { nome: 'Madeira Dourada',      ic: '🪵', valor: 22 },
  solarita:    { nome: 'Solarita',             ic: '🌕', valor: 26 },
  pluma:       { nome: 'Pluma de Harpia',      ic: '🪶', valor: 26 },
  insignia:    { nome: 'Insígnia Antiga',      ic: '🎖️', valor: 26 },
  marmore:     { nome: 'Mármore Vivo',         ic: '🏛️', valor: 28 },

  essencia:    { nome: 'Essência Arcana',      ic: '✨', valor: 10, desc: 'Usada para reforjar itens.' },
  poEstelar:   { nome: 'Pó Estelar',           ic: '🌟', valor: 80, desc: 'Vem das ilhas do Atlas. Sobe o grau das peças do Conjunto da Aurora na Forja.' },
  cristal:     { nome: 'Cristal Aurora',       ic: '💎', valor: 60, desc: 'Raro. Na reforja, dobra a chance de subir a raridade e melhora os bônus.' },

  peixe:       { nome: 'Peixe Cru',            ic: '🐟', valor: 3,  desc: 'Cozinhe na fogueira para poder comer.' },
  truta:       { nome: 'Truta Crua',           ic: '🐠', valor: 7,  desc: 'Cozinhe na fogueira para poder comer.' },
  peixeLava:   { nome: 'Peixe-Lava Cru',       ic: '🐡', valor: 14, desc: 'Cozinhe na fogueira para poder comer.' },
  dourado:     { nome: 'Dourado Cru',          ic: '🐟', valor: 24, desc: 'Cozinhe na fogueira para poder comer.' },
  peixeAssado: { nome: 'Peixe Assado',         ic: '🍢', valor: 6,  cura: 35,  desc: 'Recupera 35 de vida.' },
  trutaGrelhada: { nome: 'Truta Grelhada',     ic: '🍱', valor: 14, cura: 85,  desc: 'Recupera 85 de vida.' },
  lavaFlambado: { nome: 'Peixe-Lava Flambado', ic: '🍲', valor: 28, cura: 170, desc: 'Recupera 170 de vida.' },
  douradoReal: { nome: 'Dourado Real',         ic: '🍛', valor: 48, cura: 300, desc: 'Recupera 300 de vida.' },
  queimado:    { nome: 'Comida Queimada',      ic: '⚫', valor: 1,  desc: 'Passou do ponto...' },
  pocao:       { nome: 'Poção de Vida',        ic: '🧪', valor: 10, curaPct: 0.5, desc: 'Recupera 50% da vida.' },
};

// Materiais usados em cada tier de equipamento
const TIER_MAT = {
  1: { metal: 'cobre',     madeira: 'madeira',  a: 'couro',  b: 'casca', c: 'gel' },
  2: { metal: 'ferro',     madeira: 'madeiraS', a: 'seda',   b: 'osso',  c: 'nucleo' },
  3: { metal: 'obsidiana', madeira: 'madeiraB', a: 'escama', b: 'presa', c: 'cinza' },
  4: { metal: 'solarita',  madeira: 'madeiraC', a: 'pluma',  b: 'insignia', c: 'marmore' },
};
// comidas prontas, da mais fraca para a mais forte
const COMIDAS = ['peixeAssado', 'trutaGrelhada', 'lavaFlambado', 'douradoReal'];

// ---------------------------------------------------------------------
//  Equipamentos base
// ---------------------------------------------------------------------
const SLOTS = ['arma', 'elmo', 'peito', 'luvas', 'botas', 'anel', 'amuleto'];
const NOME_SLOT = { arma: 'Arma', elmo: 'Elmo', peito: 'Peitoral', luvas: 'Luvas', botas: 'Botas', anel: 'Anel', amuleto: 'Amuleto' };
const NOME_TIER = { 1: 'de Cobre', 2: 'de Ferro', 3: 'de Obsidiana', 4: 'de Solarita' };
const NOME_BASE = { espada: 'Espada', cajado: 'Cajado', arco: 'Arco', maca: 'Maça', elmo: 'Elmo', peito: 'Peitoral', luvas: 'Luvas', botas: 'Botas', anel: 'Anel', amuleto: 'Amuleto' };
const NOME_TIER_MADEIRA = { 1: 'de Carvalho', 2: 'Sombrio', 3: 'de Brasa', 4: 'Dourado' };

// Nível de Combate mínimo de cada tier (os tiers 5 em diante vêm de ilhas_altas.js)
const NV_TIER = { 1: 1, 2: 11, 3: 21, 4: 31 };
const NV_MAX = 250; // nível máximo de todas as habilidades
function tierDoNivel(nv) { let r = 1; for (const t in NV_TIER) if (nv >= NV_TIER[t]) r = +t; return r; }
// Curva de poder das armas; até o tier 4 bate com a tabela de baseItem
const curvaArma = (nv) => { const x = (nv - 1) / 10; return 3 * x * x + 7 * x + 6; };
// Acima do nível 45, os bônus de valor fixo crescem com o nível do item, senão perderiam o sentido
const escalaAlta = (nv) => (nv <= 45 ? 1 : curvaArma(nv) / curvaArma(45));
const escalaDefesa = (nv) => (nv <= 45 ? 1 : nv / 45);
const CURA_ALTA = (nv) => 330 * escalaAlta(nv + 8) * Math.pow((nv + 8) / 52, 0.4); // vida que a comida da ilha recupera
const escalaAfixo = (k, ilvl) => (k === 'defesa' ? escalaDefesa(ilvl) : k === 'vida' || k === 'dano' || k === 'regen' ? escalaAlta(ilvl) : 1);

// Receita e atributo base de cada peça, por tier
function baseItem(tipo, tier) {
  const m = TIER_MAT[tier];
  const slot = ['espada', 'cajado', 'arco', 'maca'].includes(tipo) ? 'arma' : tipo;
  const madeiraArma = tipo === 'cajado' || tipo === 'arco';
  const nome = NOME_BASE[tipo] + ' ' + (madeiraArma ? NOME_TIER_MADEIRA[tier] : NOME_TIER[tier]);
  const receitas = {
    espada:  { [m.metal]: 5, [m.a]: 2 },
    cajado:  { [m.madeira]: 5, [m.c]: 2 },
    arco:    { [m.madeira]: 5, [m.a]: 2 },
    maca:    { [m.metal]: 3, [m.madeira]: 2, [m.c]: 2 },
    elmo:    { [m.metal]: 3, [m.b]: 2 },
    peito:   { [m.metal]: 5, [m.a]: 3 },
    luvas:   { [m.a]: 3, [m.b]: 1 },
    botas:   { [m.a]: 3, [m.c]: 1 },
    anel:    { [m.metal]: 2, [m.c]: 3 },
    amuleto: { [m.b]: 2, [m.c]: 3 },
  };
  const nv = NV_TIER[tier], alto = tier > 4, base = {};
  const porTier = (l, f) => (alto ? Math.round(l[4] * f) : l[tier]), fV = curvaArma(nv) / curvaArma(31), fD = nv / 31;
  if (slot === 'arma') base.dano = porTier([0, 6, 16, 32, 54], fV) * (tipo === 'cajado' ? 1.25 : tipo === 'arco' ? 0.9 : tipo === 'maca' ? 1.05 : 1);
  if (tipo === 'elmo') base.defesa = porTier([0, 3, 8, 16, 26], fD);
  if (tipo === 'peito') base.defesa = porTier([0, 6, 15, 30, 48], fD);
  if (tipo === 'luvas') base.defesa = porTier([0, 2, 5, 10, 16], fD);
  if (tipo === 'botas') base.defesa = porTier([0, 2, 5, 10, 16], fD);
  if (tipo === 'anel') base.vida = porTier([0, 8, 20, 40, 65], fV);
  if (tipo === 'amuleto') base.vida = porTier([0, 12, 28, 55, 90], fV);
  return { tipo, slot, tier, nome, receita: receitas[tipo], base, nivelReq: nv };
}

// ---------------------------------------------------------------------
//  Raridades e bônus (afixos) com tiers — T1 é o melhor
// ---------------------------------------------------------------------
const RARIDADES = [
  { nome: 'Comum',    cor: '#e5e7eb', afixos: [0, 0] },
  { nome: 'Incomum',  cor: '#60a5fa', afixos: [1, 2] },
  { nome: 'Raro',     cor: '#facc15', afixos: [3, 4] },
  { nome: 'Épico',    cor: '#c084fc', afixos: [5, 6] },
  { nome: 'Conjunto', cor: '#4ade80', afixos: [0, 0] },
];
// Nível de item mínimo para cada tier de afixo aparecer: T5, T4, T3, T2, T1
const ILVL_TIER = [1, 6, 12, 20, 27];
const AFIXOS = {
  vida:     { nome: '+# Vida',                 v: [[5, 10], [11, 20], [21, 35], [36, 55], [56, 80]] },
  dano:     { nome: '+# Dano',                 v: [[1, 2], [3, 4], [5, 7], [8, 11], [12, 16]] },
  danoPct:  { nome: '+#% Dano',                v: [[3, 5], [6, 9], [10, 14], [15, 20], [21, 28]] },
  velAtq:   { nome: '+#% Velocidade de ataque', v: [[2, 3], [4, 5], [6, 8], [9, 11], [12, 15]] },
  crit:     { nome: '+#% Chance de crítico',   v: [[1, 2], [3, 4], [5, 6], [7, 8], [9, 11]] },
  defesa:   { nome: '+# Defesa',               v: [[2, 4], [5, 8], [9, 13], [14, 20], [21, 30]] },
  regen:    { nome: '+# Vida por segundo',     v: [[0.3, 0.5], [0.6, 0.9], [1.0, 1.5], [1.6, 2.2], [2.3, 3.2]], dec: 1 },
  velMov:   { nome: '+#% Velocidade de movimento', v: [[2, 3], [4, 5], [6, 7], [8, 9], [10, 12]] },
  coleta:   { nome: '+#% Velocidade de coleta', v: [[5, 8], [9, 13], [14, 18], [19, 24], [25, 32]] },
  xpPct:    { nome: '+#% Experiência',         v: [[2, 4], [5, 7], [8, 10], [11, 14], [15, 18]] },
};

// Bônus que só saem em itens com grau, do Atlas
const AFIXOS_ATLAS = {
  vidaPct:  { nome: '+#% Vida máxima',         v: [[2, 4], [5, 7], [8, 10], [11, 14], [15, 18]] },
  defPct:   { nome: '+#% Defesa',              v: [[4, 7], [8, 12], [13, 18], [19, 25], [26, 34]] },
  critDano: { nome: '+#% Dano crítico',        v: [[8, 14], [15, 22], [23, 32], [33, 44], [45, 60]] },
  habPct:   { nome: '+#% Dano das habilidades', v: [[8, 13], [14, 20], [21, 29], [30, 40], [41, 55]] },
  atqPct:   { nome: '+#% Dano dos ataques comuns', v: [[8, 13], [14, 20], [21, 29], [30, 40], [41, 55]] },
  chefePct: { nome: '+#% Dano contra chefes',  v: [[8, 13], [14, 20], [21, 29], [30, 40], [41, 55]] },
};
for (const k in AFIXOS_ATLAS) AFIXOS[k] = Object.assign({ atlas: true }, AFIXOS_ATLAS[k]);

// Conjunto da Aurora (peças vindas do chefe de evento)
const CONJUNTO = {
  nome: 'Conjunto da Aurora',
  pecas: {
    arma:    { nome: 'Lâmina da Aurora',   afixos: { danoPct: 18, crit: 5 } },
    elmo:    { nome: 'Coroa da Aurora',    afixos: { vida: 30, xpPct: 8 } },
    peito:   { nome: 'Manto da Aurora',    afixos: { vida: 45, defesa: 12 } },
    luvas:   { nome: 'Garras da Aurora',   afixos: { velAtq: 10, dano: 5 } },
    botas:   { nome: 'Passos da Aurora',   afixos: { velMov: 10, regen: 1.5 } },
    anel:    { nome: 'Anel da Aurora',     afixos: { crit: 6, danoPct: 10 } },
    amuleto: { nome: 'Pingente da Aurora', afixos: { vida: 25, coleta: 20 } },
  },
  bonus: [
    { pecas: 2, txt: '+10% Dano', af: { danoPct: 10 } },
    { pecas: 4, txt: '+12% Vel. ataque e +50 Vida', af: { velAtq: 12, vida: 50 } },
    { pecas: 7, txt: '+30% Dano e +10% Crítico', af: { danoPct: 30, crit: 10 } },
  ],
};

// ---------------------------------------------------------------------
//  Monstros
// ---------------------------------------------------------------------
const MONSTROS = {
  // Ilha 1
  gosma:      { nome: 'Gosma',            nv: 1,  vida: 30,   dano: 4,   def: 0,  xp: 8,    ouro: [1, 4],    drop: 'gel',   cor: '#22c55e', forma: 'gosma',  agressivo: false, vel: 1.2 },
  caranguejo: { nome: 'Caranguejo',       nv: 3,  vida: 55,   dano: 7,   def: 3,  xp: 14,   ouro: [2, 6],    drop: 'casca', cor: '#f97316', forma: 'carang', agressivo: false, vel: 1.4 },
  lobo:       { nome: 'Lobo Cinzento',    nv: 6,  vida: 90,   dano: 11,  def: 2,  xp: 24,   ouro: [3, 9],    drop: 'couro', cor: '#9ca3af', forma: 'lobo',   agressivo: true,  vel: 2.6 },
  reiCarang:  { nome: 'Rei Casco-de-Ferro', nv: 10, vida: 900, dano: 22,  def: 8,  xp: 320,  ouro: [80, 140], drop: 'casca', cor: '#b91c1c', forma: 'carang', agressivo: true,  vel: 1.6, chefe: true, escala: 2.2 },
  // Ilha 2
  esqueleto:  { nome: 'Esqueleto',        nv: 11, vida: 180,  dano: 18,  def: 8,  xp: 45,   ouro: [6, 14],   drop: 'osso',   cor: '#e5e7eb', forma: 'humano', agressivo: true,  vel: 1.9 },
  aranha:     { nome: 'Aranha da Névoa',  nv: 14, vida: 210,  dano: 22,  def: 6,  xp: 58,   ouro: [7, 16],   drop: 'seda',   cor: '#6b21a8', forma: 'aranha', agressivo: true,  vel: 2.6 },
  golem:      { nome: 'Golem de Pedra',   nv: 17, vida: 380,  dano: 28,  def: 18, xp: 80,   ouro: [10, 22],  drop: 'nucleo', cor: '#78716c', forma: 'golem',  agressivo: false, vel: 1.3 },
  sentinela:  { nome: 'Sentinela da Bruma', nv: 21, vida: 3200, dano: 45, def: 22, xp: 1100, ouro: [250, 400], drop: 'nucleo', cor: '#38bdf8', forma: 'golem', agressivo: true, vel: 1.6, chefe: true, escala: 2.0 },
  // Ilha 3
  salamandra: { nome: 'Salamandra',       nv: 22, vida: 480,  dano: 40,  def: 14, xp: 130,  ouro: [14, 30],  drop: 'escama', cor: '#ef4444', forma: 'lobo',   agressivo: true,  vel: 2.4 },
  diabrete:   { nome: 'Diabrete de Cinza', nv: 25, vida: 420, dano: 50,  def: 10, xp: 150,  ouro: [16, 34],  drop: 'cinza',  cor: '#57534e', forma: 'humano', agressivo: true,  vel: 2.8 },
  troll:      { nome: 'Troll Vulcânico',  nv: 28, vida: 900,  dano: 62,  def: 26, xp: 220,  ouro: [20, 45],  drop: 'presa',  cor: '#a16207', forma: 'golem',  agressivo: true,  vel: 1.7 },
  wyrm:       { nome: 'Wyrm de Magma',    nv: 32, vida: 9000, dano: 85,  def: 35, xp: 3500, ouro: [600, 900], drop: 'escama', cor: '#f59e0b', forma: 'lobo', agressivo: true, vel: 1.8, chefe: true, escala: 2.4, golpe: 1.35 },
  // Ilha 4
  harpia:     { nome: 'Harpia das Nuvens', nv: 33, vida: 1050, dano: 76, def: 26, xp: 300,  ouro: [28, 58],  drop: 'pluma',    cor: '#6fb8e8', forma: 'harpia', agressivo: true,  vel: 2.8, voa: true },
  cavaleiro:  { nome: 'Cavaleiro Oco',    nv: 36, vida: 1500, dano: 88,  def: 40, xp: 390,  ouro: [34, 70],  drop: 'insignia', cor: '#c9a24a', forma: 'humano', agressivo: true,  vel: 2.0 },
  colosso:    { nome: 'Colosso de Mármore', nv: 39, vida: 2300, dano: 100, def: 50, xp: 520, ouro: [42, 85], drop: 'marmore',  cor: '#dcd8ea', forma: 'golem',  agressivo: false, vel: 1.5 },
  serafim:    { nome: 'Serafim Caído',    nv: 43, vida: 25000, dano: 145, def: 52, xp: 9000, ouro: [1200, 1800], drop: 'pluma', cor: '#efe6ff', forma: 'serafim', agressivo: true, vel: 2.0, voa: true, chefe: true, escala: 1.9, golpe: 1.45 },
  // Evento
  guardiao:   { nome: 'Guardião da Aurora', nv: 0, vida: 0,   dano: 0,   def: 0,  xp: 0,    ouro: [0, 0],    drop: 'cristal', cor: '#2dd4bf', forma: 'golem', agressivo: true, vel: 1.8, chefe: true, evento: true, escala: 1.8 },
};

// ---------------------------------------------------------------------
//  Recursos coletáveis
// ---------------------------------------------------------------------
const RECURSOS = {
  arvore1: { nome: 'Carvalho',          hab: 'lenhador',     nv: 1,  item: 'madeira',  xp: 8,   tempo: 2.2, cargas: [3, 5], forma: 'arvore', cor: '#15803d' },
  arvore2: { nome: 'Árvore Sombria',    hab: 'lenhador',     nv: 10, item: 'madeiraS', xp: 24,  tempo: 2.8, cargas: [3, 5], forma: 'arvore', cor: '#1e3a5f' },
  arvore3: { nome: 'Árvore de Brasa',   hab: 'lenhador',     nv: 20, item: 'madeiraB', xp: 55,  tempo: 3.2, cargas: [3, 5], forma: 'arvore', cor: '#9a3412' },
  arvore4: { nome: 'Árvore Dourada',    hab: 'lenhador',     nv: 30, item: 'madeiraC', xp: 105, tempo: 3.6, cargas: [3, 5], forma: 'arvore', cor: '#d9a83a' },
  rocha1:  { nome: 'Veio de Cobre',     hab: 'mineracao', nv: 1,  item: 'cobre',    xp: 10,  tempo: 2.6, cargas: [2, 4], forma: 'rocha',  cor: '#b45309' },
  rocha2:  { nome: 'Veio de Ferro',     hab: 'mineracao', nv: 10, item: 'ferro',    xp: 28,  tempo: 3.0, cargas: [2, 4], forma: 'rocha',  cor: '#94a3b8' },
  rocha3:  { nome: 'Veio de Obsidiana', hab: 'mineracao', nv: 20, item: 'obsidiana', xp: 60, tempo: 3.4, cargas: [2, 4], forma: 'rocha',  cor: '#1f2937' },
  rocha4:  { nome: 'Veio de Solarita',  hab: 'mineracao', nv: 30, item: 'solarita', xp: 115, tempo: 3.8, cargas: [2, 4], forma: 'rocha',  cor: '#ffd75e' },
  pesca1:  { nome: 'Cardume',           hab: 'pesca',     nv: 1,  item: 'peixe',    xp: 9,   tempo: 3.0, cargas: [99, 99], forma: 'pesca' },
  pesca2:  { nome: 'Cardume de Trutas', hab: 'pesca',     nv: 10, item: 'truta',    xp: 26,  tempo: 3.4, cargas: [99, 99], forma: 'pesca' },
  pesca3:  { nome: 'Cardume Fervente',  hab: 'pesca',     nv: 20, item: 'peixeLava', xp: 58, tempo: 3.8, cargas: [99, 99], forma: 'pesca' },
  pesca4:  { nome: 'Cardume Dourado',   hab: 'pesca',     nv: 30, item: 'dourado',  xp: 110, tempo: 4.2, cargas: [99, 99], forma: 'pesca' },
  cristal: { nome: 'Cristal Aurora',    hab: 'mineracao', nv: 1,  item: 'cristal',  xp: 80,  tempo: 4.0, cargas: [1, 2], forma: 'cristal', cor: '#2dd4bf', evento: true },
};

// ---------------------------------------------------------------------
//  Ilhas
// ---------------------------------------------------------------------
const ILHAS = [
  { nome: 'Ilha da Alvorada', nivel: '1–10', tier: 1, semente: 1337,
    cores: { grama: ['#4aa63a', '#86cf4e'], areia: '#ecd29a', agua: [60, 150, 215], borda: '#8a5f56', flores: ['#ffe07a', '#ff9ed0', '#ffffff', '#c79bff'] },
    monstros: [['gosma', 7], ['caranguejo', 6], ['lobo', 5]], chefe: 'reiCarang',
    recursos: { arvore: 'arvore1', rocha: 'rocha1', pesca: 'pesca1' } },
  { nome: 'Ilha Brumosa', nivel: '11–21', tier: 2, semente: 4242,
    cores: { grama: ['#3a8a86', '#66b8a4'], areia: '#c3c4d6', agua: [64, 110, 190], borda: '#5c5a80', flores: ['#c7d2fe', '#e9d5ff', '#ffffff'] },
    monstros: [['esqueleto', 6], ['aranha', 6], ['golem', 5]], chefe: 'sentinela',
    recursos: { arvore: 'arvore2', rocha: 'rocha2', pesca: 'pesca2' } },
  { nome: 'Ilha Ígnea', nivel: '22–32', tier: 3, semente: 9001,
    cores: { grama: ['#5e4660', '#82606e'], areia: '#a5838a', agua: [210, 80, 40], borda: '#4a3044', flores: ['#fdba74', '#fca5a5'] },
    monstros: [['salamandra', 6], ['diabrete', 6], ['troll', 5]], chefe: 'wyrm',
    recursos: { arvore: 'arvore3', rocha: 'rocha3', pesca: 'pesca3' } },
  { nome: 'Ilha Áurea', nivel: '33–43', tier: 4, semente: 7777, cidade: 'Solara',
    cores: { grama: ['#b8923a', '#e6c65c'], areia: '#f6ead0', agua: [84, 176, 226], borda: '#8a6a5a', flores: ['#ffffff', '#ff9ed0', '#7ee6f2', '#ff7a5a'] },
    monstros: [['harpia', 6], ['cavaleiro', 6], ['colosso', 5]], chefe: 'serafim',
    recursos: { arvore: 'arvore4', rocha: 'rocha4', pesca: 'pesca4' } },
];

const HABILIDADES = {
  combate:   { nome: 'Combate',   ic: '⚔️', desc: 'Sobe derrotando monstros. Aumenta vida e dano.' },
  defesa:    { nome: 'Defesa',    ic: '🛡️', desc: 'Sobe recebendo golpes. Cada nível dá +0,6 de defesa.' },
  mineracao: { nome: 'Mineração', ic: '⛏️', desc: 'Minerar veios de minério e cristais.' },
  forja:     { nome: 'Forja',     ic: '🔨', desc: 'Criar e reforjar equipamentos. Melhora as raridades.' },
  lenhador:  { nome: 'Lenhador',  ic: '🪓', desc: 'Cortar árvores para obter madeira.' },
  pesca:     { nome: 'Pesca',     ic: '🎣', desc: 'Pescar nos cardumes perto da costa.' },
  cozinha:   { nome: 'Cozinha',   ic: '🍳', desc: 'Cozinhar peixes na fogueira. Menos chance de queimar.' },
};

// Atributos: cada nível em qualquer habilidade dá 1 ponto para distribuir
const ATRIBUTOS = {
  forca:        { nome: 'Força',        sigla: 'FOR', ic: '💪', desc: '+1 dano para Guerreiro (+0,4 para as outras classes), +0,15 defesa e redução do dano recebido (até 20%)' },
  agilidade:    { nome: 'Agilidade',    sigla: 'AGI', ic: '💨', desc: '+1,5% velocidade de coleta, +1% velocidade de ataque e +0,3% de movimento' },
  destreza:     { nome: 'Destreza',     sigla: 'DES', ic: '🎯', desc: '+1 dano para Arqueiro (+0,4 para as outras), forja 3% mais rápida e +0,4% chance de raridade ao criar' },
  inteligencia: { nome: 'Inteligência', sigla: 'INT', ic: '🔮', desc: '+1 dano para Mago e Clérigo (+0,4 para as outras), +2% chance de status extra nos itens e +0,3% de subir raridade na reforja' },
  vitalidade:   { nome: 'Vitalidade',   sigla: 'VIT', ic: '❤️', desc: '+8 vida máxima e +0,08 regeneração' },
  sorte:        { nome: 'Sorte',        sigla: 'SOR', ic: '🍀', desc: '+0,4% crítico, +1% chance de drops e status com tiers e valores melhores' },
};
const ATRIB_CLASSE = { guerreiro: 'forca', mago: 'inteligencia', arqueiro: 'destreza', clerigo: 'inteligencia' };

// Receitas da fogueira
const COZINHA = [
  { cru: 'peixe',     pronto: 'peixeAssado',   nv: 1,  xp: 12 },
  { cru: 'truta',     pronto: 'trutaGrelhada', nv: 10, xp: 30 },
  { cru: 'peixeLava', pronto: 'lavaFlambado',  nv: 20, xp: 62 },
  { cru: 'dourado',   pronto: 'douradoReal',   nv: 30, xp: 115 },
];
function xpPara(nv) { return Math.floor(20 * Math.pow(nv, 1.55)); }
