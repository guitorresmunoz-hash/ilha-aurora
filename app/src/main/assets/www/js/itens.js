'use strict';
// =====================================================================
//  Itens: geração, raridade, afixos com tier, forja e reforja
// =====================================================================

const rnd = (a, b) => a + Math.random() * (b - a);
const rndInt = (a, b) => Math.floor(rnd(a, b + 1));
const escolher = (arr) => arr[(Math.random() * arr.length) | 0];
let proxIdItem = Date.now() % 1e7;

// Atributos do personagem que influenciam os sorteios (Inteligência e Sorte)
function atrSorteio() {
  return (typeof P !== 'undefined' && P && P.atr) ? { int: P.atr.inteligencia || 0, sor: P.atr.sorte || 0 } : { int: 0, sor: 0 };
}

// Sorteia o tier de um afixo: tiers melhores são mais raros e exigem nível de item maior.
// A Sorte e o Cristal Aurora deixam os tiers altos mais prováveis.
function sortearTierAfixo(ilvl, cristal) {
  const disponiveis = [];
  for (let t = 0; t < 5; t++) if (ilvl >= ILVL_TIER[t]) disponiveis.push(t); // 0 = T5 ... 4 = T1
  const fator = Math.min(0.92, 0.5 + Math.min(0.3, atrSorteio().sor * 0.01) + (cristal ? 0.25 : 0));
  const pesos = disponiveis.map((t) => Math.pow(fator, t) * 10);
  let s = pesos.reduce((a, b) => a + b, 0) * Math.random();
  for (let i = 0; i < disponiveis.length; i++) { s -= pesos[i]; if (s <= 0) return disponiveis[i]; }
  return disponiveis[0];
}

function sortearAfixos(item, cristal) { item.afixos = listaAfixos(item.raridade, item.ilvl, cristal, [], item.grau); }
// Lista de bônus sorteados para uma raridade; os bônus em `fixos` contam no total e não se repetem.
// Itens com grau (do Atlas) também sorteiam os bônus do Atlas, e os Épicos deles têm um bônus a mais.
function listaAfixos(raridade, ilvl, cristal, fixos, grau) {
  const r = RARIDADES[raridade], A = atrSorteio();
  let qtd = rndInt(r.afixos[0], r.afixos[1]);
  // Inteligência: chance de vir um status a mais (até o máximo da raridade)
  if (qtd < r.afixos[1] && Math.random() < Math.min(0.6, A.int * 0.02)) qtd++;
  if (grau && raridade === 3) qtd++;
  qtd -= fixos.length;
  const chaves = Object.keys(AFIXOS).filter((k) => !fixos.includes(k) && (grau || !AFIXOS[k].atlas));
  const lista = [];
  while (lista.length < qtd && chaves.length) {
    const k = chaves.splice((Math.random() * chaves.length) | 0, 1)[0];
    const t = sortearTierAfixo(ilvl, cristal);
    const [a, b] = AFIXOS[k].v[t];
    // Sorte: valores puxam para o máximo do tier
    const q = Math.pow(Math.random(), 1 / (1 + A.sor * 0.03));
    const e = escalaAfixo(k, ilvl);
    const v = AFIXOS[k].dec ? Math.round((a + (b - a) * q) * e * 10) / 10 : Math.round(Math.min(b, a + Math.floor((b - a + 1) * q)) * e);
    lista.push({ k, t: 5 - t, v }); // t guardado como T1..T5
  }
  return lista;
}

// Atributos base da peça. O grau do Atlas aumenta a base de tier 14, sem limite.
function baseDe(item) {
  const b = baseItem(item.tipo, item.tier);
  if (!item.grau) return b;
  const nv = NV_GRAU(item.grau), fV = curvaArma(nv) / curvaArma(NV_TIER[item.tier]), fD = nv / NV_TIER[item.tier], base = {};
  for (const k in b.base) base[k] = Math.round(b.base[k] * (k === 'defesa' ? fD : fV));
  return Object.assign({}, b, { base });
}
function novoItem(tipo, tier, raridade, ilvl, sorte, grau) {
  const item = { id: ++proxIdItem, tipo, tier, raridade, ilvl: ilvl || NV_TIER[tier], afixos: [] };
  if (grau) { item.grau = grau; item.ilvl = NV_GRAU(grau) + rndInt(0, 9); }
  else item.ilvl = Math.max(1, Math.min(NV_MAX, item.ilvl));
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
  const ilvl = NV_TIER[tier] + rndInt(0, 9);
  return novoItem(tipo, tier, rar, ilvl);
}

function itemConjunto(slot, tier, classe, grau) {
  const tipo = slot === 'arma' ? CLASSES[classe].arma : slot;
  const item = { id: ++proxIdItem, tipo, raridade: 4, conjunto: true, nomeProprio: CONJUNTO.pecas[slot].nome };
  return ajustarConjunto(item, tier, grau);
}
// Adicionais sorteados da peça de conjunto (os bônus fixos têm t = 0)
const extrasConjunto = (item) => (item.afixos || []).filter((a) => a.t > 0);
// Põe a peça de conjunto no tier pedido: nível do item e bônus fixos daquele tier.
// Os adicionais já sorteados ficam na peça e crescem junto com o nível do item.
function ajustarConjunto(item, tier, grau) {
  const p = CONJUNTO.pecas[baseItem(item.tipo, tier).slot];
  const antes = item.ilvl, ilvl = (grau ? NV_GRAU(grau) : NV_TIER[tier]) + 9;
  const extras = extrasConjunto(item).map((a) => {
    const v = a.v * escalaAfixo(a.k, ilvl) / escalaAfixo(a.k, antes);
    return { k: a.k, t: a.t, v: AFIXOS[a.k].dec ? Math.round(v * 10) / 10 : Math.round(v) };
  });
  item.tier = tier; item.ilvl = ilvl; item.afixos = [];
  if (grau) item.grau = grau; else delete item.grau;
  const base = [0, 1, 1.8, 2.8, 3.8][Math.min(4, tier)] + Math.max(0, tier - 4) * 0.08;
  for (const k in p.afixos) {
    const mult = base * escalaAfixo(k, item.ilvl);
    const v = AFIXOS[k].dec ? Math.round(p.afixos[k] * mult * 10) / 10 : Math.round(p.afixos[k] * mult);
    item.afixos.push({ k, t: 0, v });
  }
  item.afixos.push(...extras);
  return item;
}

function nomeItem(item) {
  return item.nomeProprio || baseItem(item.tipo, item.tier).nome;
}
function corItem(item) { return RARIDADES[item.raridade].cor; }
function valorItem(item) { return Math.floor((4 + item.tier * item.tier * 6) * (1 + (item.grau || 0) * 0.1) * [1, 2, 4, 8, 10][item.raridade]); }

function txtAfixo(a) {
  const d = AFIXOS[a.k];
  return d.nome.replace('#', d.dec ? a.v.toFixed(1).replace('.', ',') : a.v) + (a.t ? ` <span class="tier">T${a.t}</span>` : '');
}
function htmlItem(item, comparar) {
  const b = baseDe(item);
  let h = cabecalho(icItem(item), nomeItem(item), corItem(item), `<b style="color:${corItem(item)}">${RARIDADES[item.raridade].nome}</b> · ${NOME_SLOT[b.slot]} · Tier ${item.tier}${item.grau ? ` · <b style="color:#ffd75e">Grau ${item.grau}</b>` : ''}<br>Nível de item ${item.ilvl} · Requer nível ${b.nivelReq}`, item.raridade);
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
function chancesCriar(nvForja, destreza) {
  const bonus = nvForja * 0.006 + (destreza || 0) * 0.004;
  const epico = Math.min(0.4, 0.01 + bonus * 0.4), raro = Math.min(1 - epico, 0.06 + bonus), incomum = Math.min(1 - epico - raro, 0.28 + bonus * 1.5);
  return { incomum, raro, epico };
}

const CUSTO_REFORJA = [
  { essencia: 2,  ouro: 20 },
  { essencia: 4,  ouro: 60 },
  { essencia: 8,  ouro: 150 },
  { essencia: 14, ouro: 350 },
];
// nos tiers altos a reforja custa mais ouro
function custoReforja(item) {
  const c = CUSTO_REFORJA[Math.min(3, item.raridade)];
  const g = item.grau || 0; // e, no Atlas, o grau também pesa
  return { essencia: c.essencia + Math.min(20, Math.floor(g / 5)), ouro: Math.round(c.ouro * Math.max(1, (item.tier - 3) * 2) * (1 + g * 0.1)) };
}
// Reforja do Conjunto da Aurora: não tem sorteio, a peça sobe direto para o tier escolhido.
// Usa os materiais daquele tier em dobro; pular vários tiers de uma vez gasta no máximo 3 cristais.
function custoConjunto(item, tier) {
  const mats = {};
  for (const [m, q] of Object.entries(baseItem(item.tipo, tier).receita)) mats[m] = q * 2;
  mats.essencia = 10 + tier * 2;
  mats.cristal = Math.min(3, tier - item.tier);
  return { mats, ouro: custoReforja({ raridade: 3, tier }).ouro };
}
// No Atlas a peça sobe de grau com Pó Estelar, até o maior grau que o jogador já venceu
function custoGrau(item, grau) {
  const n = grau - (item.grau || 0);
  return { mats: { poEstelar: PO_POR_GRAU * n, essencia: Math.min(30, 4 + n) }, ouro: 1500 * n + 200 * grau };
}
const PO_POR_GRAU = 3;
// Adicionais do Conjunto da Aurora: os bônus fixos ficam e a peça completa a quantidade de um
// item Épico. Custa bem mais que a reforja de um Épico, e os cristais já melhoram o sorteio.
function custoAdicionais(item) {
  const c = custoReforja({ raridade: 3, tier: item.tier, grau: item.grau });
  return { mats: { essencia: c.essencia * 3, cristal: 2 }, ouro: c.ouro * 3 };
}
function sortearAdicionais(item) {
  const fixos = item.afixos.filter((a) => !a.t);
  item.afixos = [...fixos, ...listaAfixos(3, item.ilvl, true, fixos.map((a) => a.k), item.grau)];
}
const CHANCE_SUBIR = [0.30, 0.18, 0.08, 0];

function chanceSubir(item, nvForja, usarCristal) {
  let c = CHANCE_SUBIR[item.raridade];
  if (!c) return 0;
  c += nvForja * 0.004 + atrSorteio().int * 0.003;
  if (usarCristal) c *= 2;
  return Math.min(0.95, c);
}

// Reforja: pode subir a raridade e sorteia todos os bônus de novo
function reforjar(item, nvForja, usarCristal) {
  const subiu = Math.random() < chanceSubir(item, nvForja, usarCristal);
  if (subiu) item.raridade++;
  // a forja também pode subir um pouco o nível do item (até o limite do tier)
  item.ilvl = Math.min((item.grau ? NV_GRAU(item.grau) : NV_TIER[item.tier]) + 14, item.ilvl + rndInt(0, 2));
  sortearAfixos(item, usarCristal);
  return subiu;
}
