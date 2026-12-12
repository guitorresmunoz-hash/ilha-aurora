'use strict';
// =====================================================================
//  Itens: geração, raridade, afixos com tier, forja e reforja
// =====================================================================

const rnd = (a, b) => a + Math.random() * (b - a);
const rndInt = (a, b) => Math.floor(rnd(a, b + 1));
const escolher = (arr) => arr[(Math.random() * arr.length) | 0];
let proxIdItem = Date.now() % 1e7;

// Sorteia o tier de um afixo: tiers melhores são mais raros e exigem nível de item maior
function sortearTierAfixo(ilvl, sorte) {
  const disponiveis = [];
  for (let t = 0; t < 5; t++) if (ilvl >= ILVL_TIER[t]) disponiveis.push(t); // 0 = T5 ... 4 = T1
  // peso: tiers mais altos pesam menos; "sorte" (cristal) favorece os altos
  const pesos = disponiveis.map((t) => Math.pow(sorte ? 0.75 : 0.5, t) * 10);
  let s = pesos.reduce((a, b) => a + b, 0) * Math.random();
  for (let i = 0; i < disponiveis.length; i++) { s -= pesos[i]; if (s <= 0) return disponiveis[i]; }
  return disponiveis[0];
}

function sortearAfixos(item, sorte) {
  const r = RARIDADES[item.raridade];
  const qtd = rndInt(r.afixos[0], r.afixos[1]);
  const chaves = Object.keys(AFIXOS);
  const lista = [];
  while (lista.length < qtd && chaves.length) {
    const k = chaves.splice((Math.random() * chaves.length) | 0, 1)[0];
    const t = sortearTierAfixo(item.ilvl, sorte);
    const [a, b] = AFIXOS[k].v[t];
    const v = AFIXOS[k].dec ? Math.round(rnd(a, b) * 10) / 10 : rndInt(a, b);
    lista.push({ k, t: 5 - t, v }); // t guardado como T1..T5
  }
  item.afixos = lista;
}

function novoItem(tipo, tier, raridade, ilvl, sorte) {
  const b = baseItem(tipo, tier);
  const item = { id: ++proxIdItem, tipo, tier, raridade, ilvl: ilvl || tier * 10 - 9, afixos: [] };
  item.ilvl = Math.max(1, Math.min(35, item.ilvl));
  sortearAfixos(item, sorte);
  return item;
}

function sortearRaridade(bonus) {
  const r = Math.random();
  if (r < 0.01 + bonus * 0.4) return 3;
  if (r < 0.07 + bonus) return 2;
  if (r < 0.35 + bonus * 1.5) return 1;
  return 0;
}

// Equipamento aleatório que monstros soltam
function itemAleatorio(tier, classe, raridadeMin) {
  const tipos = ['elmo', 'peito', 'luvas', 'botas', 'anel', 'amuleto', CLASSES[classe].arma, CLASSES[classe].arma];
  const tipo = escolher(tipos);
  let rar = Math.max(raridadeMin || 0, sortearRaridade(0));
  const ilvl = tier * 10 - 9 + rndInt(0, 9);
  return novoItem(tipo, tier, rar, ilvl);
}

function itemConjunto(slot, tier, classe) {
  const tipo = slot === 'arma' ? CLASSES[classe].arma : slot;
  const p = CONJUNTO.pecas[slot];
  const item = { id: ++proxIdItem, tipo, tier, raridade: 4, ilvl: tier * 10, conjunto: true, nomeProprio: p.nome, afixos: [] };
  const mult = [0, 1, 1.8, 2.8][tier];
  for (const k in p.afixos) {
    const v = AFIXOS[k].dec ? Math.round(p.afixos[k] * mult * 10) / 10 : Math.round(p.afixos[k] * mult);
    item.afixos.push({ k, t: 0, v });
  }
  return item;
}

function nomeItem(item) {
  return item.nomeProprio || baseItem(item.tipo, item.tier).nome;
}
function iconeItem(item) { return IC_SLOT[item.tipo]; }
function corItem(item) { return RARIDADES[item.raridade].cor; }
function valorItem(item) { return Math.floor((4 + item.tier * item.tier * 6) * [1, 2, 4, 8, 10][item.raridade]); }

function txtAfixo(a) {
  const d = AFIXOS[a.k];
  return d.nome.replace('#', d.dec ? a.v.toFixed(1).replace('.', ',') : a.v) + (a.t ? ` <span class="tier">T${a.t}</span>` : '');
}
function htmlItem(item, comparar) {
  const b = baseItem(item.tipo, item.tier);
  let h = `<div class="itnome" style="color:${corItem(item)}">${iconeItem(item)} ${nomeItem(item)}</div>`;
  h += `<div class="peq">${RARIDADES[item.raridade].nome} · ${NOME_SLOT[b.slot]} · Nível de item ${item.ilvl} · Requer nível ${b.nivelReq}</div>`;
  if (b.base.dano) h += `<div>Dano base: ${Math.round(b.base.dano)}</div>`;
  if (b.base.defesa) h += `<div>Defesa base: ${b.base.defesa}</div>`;
  if (b.base.vida) h += `<div>Vida base: ${b.base.vida}</div>`;
  for (const a of item.afixos) h += `<div class="af">${txtAfixo(a)}</div>`;
  if (item.conjunto) {
    h += `<div class="peq" style="color:#4ade80;margin-top:4px">${CONJUNTO.nome}:</div>`;
    for (const bn of CONJUNTO.bonus) h += `<div class="peq" style="color:#86efac">(${bn.pecas}) ${bn.txt}</div>`;
  }
  if (comparar) h += `<div class="peq" style="margin-top:6px">Equipado agora: ${comparar}</div>`;
  return h;
}

// ---------------------------------------------------------------------
//  Forja
// ---------------------------------------------------------------------
// Chance de criar com cada raridade, conforme o nível de Forja
function chancesCriar(nvForja) {
  const bonus = nvForja * 0.006;
  return { incomum: 0.28 + bonus * 1.5, raro: 0.06 + bonus, epico: 0.01 + bonus * 0.4 };
}

const CUSTO_REFORJA = [
  { essencia: 2,  ouro: 20 },
  { essencia: 4,  ouro: 60 },
  { essencia: 8,  ouro: 150 },
  { essencia: 14, ouro: 350 },
];
const CHANCE_SUBIR = [0.30, 0.18, 0.08, 0];

function chanceSubir(item, nvForja, usarCristal) {
  let c = CHANCE_SUBIR[item.raridade];
  if (!c) return 0;
  c += nvForja * 0.004;
  if (usarCristal) c *= 2;
  return Math.min(0.95, c);
}

// Reforja: pode subir a raridade e sorteia todos os bônus de novo
function reforjar(item, nvForja, usarCristal) {
  const subiu = Math.random() < chanceSubir(item, nvForja, usarCristal);
  if (subiu) item.raridade++;
  // a forja também pode subir um pouco o nível do item (até o limite do tier)
  item.ilvl = Math.min(item.tier * 10 + 5, item.ilvl + rndInt(0, 2));
  sortearAfixos(item, usarCristal);
  return subiu;
}
