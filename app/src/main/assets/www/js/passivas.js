'use strict';
// =====================================================================
//  Árvore de passivas: uma só para todas as classes. Aqui ficam o miolo e as
//  regras; as rodas de fora e os Mestres estão em passivas_mestre.js e a tela
//  em arvore_tela.js. Cada classe começa
//  num canto e pode atravessar os anéis até a área das outras.
//  1 ponto por nível de Combate a partir do 2. No save: P.passivas = { id: 1 }
// =====================================================================

const NOME_PASSIVA = {
  danoPct: ['Dano', '%', '⚔️'], vidaPct: ['Vida máxima', '%', '❤️'], defesa: ['Defesa', '', '🛡️'], defPct: ['Defesa', '%', '🛡️'], velAtq: ['Velocidade de ataque', '%', '⚡'],
  crit: ['Chance de crítico', '%', '🎯'], critDano: ['Dano crítico', '%', '💥'], regen: ['Vida por segundo', '', '🌿'], cdPct: ['Recarga mais rápida', '%', '⏳'], velMov: ['Movimento', '%', '👢'],
  roubo: ['do dano vira vida', '%', '🩸'], danoPet: ['Dano do pet', '%', '🐾'], xpPct: ['Experiência', '%', '📈'], coleta: ['Velocidade de coleta', '%', '⛏️'], ouroPct: ['Ouro dos monstros', '%', '🪙'], dropPct: ['Chance de itens', '%', '🍀'],
};
// tronco: [pequena, pequena, notável]; ramo: [pequena, pequena, notável, pequena, essencial]
const SETORES = [
  { classe: 'guerreiro', cor: '#ff6a5a', ang: -Math.PI / 2,
    tronco: [{ vidaPct: 4 }, { danoPct: 4 }, ['Coração de Ferro', { vidaPct: 8, defesa: 5 }]],
    ramos: [
      [{ danoPct: 4 }, { velAtq: 3 }, ['Golpe Brutal', { danoPct: 10, critDano: 15 }], { danoPct: 5 }, ['Berserker', { danoPct: 35, defPct: -30 }]],
      [{ defesa: 4 }, { vidaPct: 4 }, ['Escudo Vivo', { defPct: 15, regen: 2 }], { vidaPct: 5 }, ['Colosso', { vidaPct: 25, defPct: 20, danoPct: -15 }]]] },
  { classe: 'mago', cor: '#a56bff', ang: 0,
    tronco: [{ danoPct: 4 }, { cdPct: 3 }, ['Mente Afiada', { danoPct: 6, cdPct: 6 }]],
    ramos: [
      [{ danoPct: 4 }, { crit: 2 }, ['Arcano Puro', { danoPct: 12 }], { danoPct: 5 }, ['Sobrecarga', { danoPct: 40, vidaPct: -20 }]],
      [{ cdPct: 3 }, { regen: 0.8 }, ['Fluxo de Mana', { cdPct: 8, velAtq: 5 }], { cdPct: 4 }, ['Tempestade', { cdPct: 25, danoPct: -12 }]]] },
  { classe: 'clerigo', cor: '#ffd75e', ang: Math.PI / 2,
    tronco: [{ vidaPct: 4 }, { regen: 0.8 }, ['Fé', { vidaPct: 6, regen: 2 }]],
    ramos: [
      [{ roubo: 1 }, { danoPct: 4 }, ['Sede de Luz', { roubo: 2, danoPct: 6 }], { roubo: 1 }, ['Pacto de Luz', { roubo: 5, vidaPct: -12 }]],
      [{ defesa: 4 }, { danoPet: 10 }, ['Elo Fiel', { danoPet: 25, vidaPct: 4 }], { danoPet: 10 }, ['Alma Gêmea', { danoPet: 90, danoPct: -15 }]]] },
  { classe: 'arqueiro', cor: '#5cf09a', ang: Math.PI,
    tronco: [{ velAtq: 3 }, { crit: 2 }, ['Olho Treinado', { crit: 5, danoPct: 5 }]],
    ramos: [
      [{ crit: 2 }, { critDano: 10 }, ['Ponto Fraco', { critDano: 30 }], { crit: 3 }, ['Olho de Águia', { critDano: 60, velAtq: -12 }]],
      [{ velAtq: 3 }, { velMov: 3 }, ['Vento Veloz', { velAtq: 8, velMov: 5 }], { velAtq: 4 }, ['Ventania', { velAtq: 28, danoPct: -12 }]]] },
];
const ANEL_DENTRO = [{ xpPct: 4 }, { regen: 0.6 }, { coleta: 8 }];
const ANEL_FORA = [{ ouroPct: 12 }, { dropPct: 3 }];

const NOS = {}; // id: { x, y, af, tipo: 'inicio' | 'p' | 'n' | 'k', nome, cor, liga: [ids] }
(function montarArvore() {
  const C = 390, por = (id, ang, r, t, dado, tipo, cor) => {
    const [nome, af] = Array.isArray(dado) ? dado : [null, dado];
    NOS[id] = { id, x: C + Math.cos(ang) * r - Math.sin(ang) * t, y: C + Math.sin(ang) * r + Math.cos(ang) * t, af, tipo, nome: nome || Object.keys(af).map((k) => NOME_PASSIVA[k][0])[0], cor, liga: [] };
    return id;
  };
  const ligar = (a, b) => { NOS[a].liga.push(b); NOS[b].liga.push(a); };
  SETORES.forEach((s, i) => {
    const n = (k) => `${i}${k}`;
    NOS[n('s')] = { id: n('s'), x: C + Math.cos(s.ang) * 58, y: C + Math.sin(s.ang) * 58, af: {}, tipo: 'inicio', nome: '', cor: s.cor, classe: s.classe, liga: [] };
    let ant = n('s');
    s.tronco.forEach((d, k) => { const id = por(n('t' + k), s.ang, [104, 146, 194][k], 0, d, k === 2 ? 'n' : 'p', s.cor); ligar(ant, id); ant = id; });
    s.ramos.forEach((r, b) => {
      const lado = b ? 1 : -1; let a = n('t2');
      r.forEach((d, k) => { const id = por(n('ab'[b] + k), s.ang, [228, 264, 302, 338, 352][k], lado * [42, 74, 100, 70, 27][k], d, k === 2 ? 'n' : k === 4 ? 'k' : 'p', s.cor); ligar(a, id); a = id; });
    });
  });
  // anéis que ligam um canto ao outro
  SETORES.forEach((s, i) => {
    const j = (i + 1) % 4, passo = Math.PI / 2;
    let a = `${i}t1`;
    ANEL_DENTRO.forEach((d, k) => { const id = por(`d${i}${k}`, s.ang + passo * (k + 1) / 4, 150, 0, d, 'p', '#8fb2ff'); ligar(a, id); a = id; });
    ligar(a, `${j}t1`);
    a = `${i}b2`;
    const e0 = Math.atan2(100, 302);
    ANEL_FORA.forEach((d, k) => { const id = por(`f${i}${k}`, s.ang + e0 + (passo - 2 * e0) * (k + 1) / 3, 322, 0, d, 'p', '#8fb2ff'); ligar(a, id); a = id; });
    ligar(a, `${j}a2`);
  });
})();

const inicioPassiva = (classe) => Object.values(NOS).find((n) => n.classe === classe).id;
const temPassiva = (id) => !!P.passivas[id] || NOS[id].classe === P.classe;
const passivasGastas = () => Object.keys(P.passivas).length;
// Maestria: depois do nível 45, os pontos também podem ir para bônus que se repetem.
// No save: P.maestria = { id: pontos }
const MAESTRIA_NV = 45, MAESTRIA_MAX = 60;
const MAESTRIAS = {
  furia: { nome: 'Fúria', ic: '⚔️', af: { danoPct: 1 } },
  vigor: { nome: 'Vigor', ic: '❤️', af: { vidaPct: 1 } },
  guarda: { nome: 'Guarda', ic: '🛡️', af: { defPct: 1 } },
  fortuna: { nome: 'Fortuna', ic: '🍀', af: { ouroPct: 1, xpPct: 0.5 } },
};
const maestriaGasta = () => Object.values(P.maestria).reduce((a, b) => a + b, 0);
const pontosPassiva = () => Math.max(0, P.hab.combate.nv - 1 - passivasGastas() - maestriaGasta());
function limparMaestria(o, livres) {
  const r = {};
  for (const id in MAESTRIAS) { const q = Math.floor(Math.max(0, Math.min(MAESTRIA_MAX, livres, +(o && o[id]) || 0))); if (q) { r[id] = q; livres -= q; } }
  return r;
}
function renderMaestria(corpo) {
  const livres = pontosPassiva(), lib = P.hab.combate.nv >= MAESTRIA_NV;
  corpo.appendChild(el('div', `<b>Maestria</b><div class="peq">${lib ? `Use aqui os pontos que sobrarem da árvore. Até ${MAESTRIA_MAX} em cada uma.` : `Libera no nível ${MAESTRIA_NV} de Combate: bônus que dá para aprender várias vezes.`}</div>`, 'cartao'));
  if (!lib) return;
  for (const id in MAESTRIAS) {
    const d = MAESTRIAS[id], q = P.maestria[id] || 0;
    const por = (n) => { n = Math.min(n, pontosPassiva(), MAESTRIA_MAX - (P.maestria[id] || 0)); if (n <= 0) return; P.maestria[id] = (P.maestria[id] || 0) + n; tocarSom('nivel'); recalcular(); salvar(); redesenharPainel(); };
    const l = el('div', `<div class="ic">${d.ic}</div><div class="info"><b>${d.nome}</b> <span class="peq">${q} / ${MAESTRIA_MAX}</span>${textoPassiva(d.af)}</div>`, 'lin');
    for (const n of [1, 10]) l.appendChild(botao(`+${n}`, () => por(n), n === 10, !livres || q >= MAESTRIA_MAX));
    corpo.appendChild(l);
  }
}
function somarPassivas(s) { for (const id in P.passivas) { const n = NOS[id]; if (n) for (const k in n.af) s[k] += n.af[k]; }
  for (const id in P.maestria) if (MAESTRIAS[id]) for (const k in MAESTRIAS[id].af) s[k] += MAESTRIAS[id].af[k] * P.maestria[id];
}
// caminho mais curto do que já foi aprendido até o ponto escolhido (sem passar pelo início de outra classe)
function caminhoPassiva(alvo) {
  if (temPassiva(alvo) || NOS[alvo].tipo === 'inicio') return [];
  const veio = { [alvo]: null }, fila = [alvo];
  while (fila.length) {
    const id = fila.shift();
    for (const v of NOS[id].liga) {
      if (temPassiva(v)) { const c = []; let x = id; while (x) { c.push(x); x = veio[x]; } return c; }
      if (v in veio || NOS[v].tipo === 'inicio' || NOS[v].tipo === 'k') continue;
      veio[v] = id; fila.push(v);
    }
  }
  return [];
}
function aprenderPassiva(alvo) {
  const c = caminhoPassiva(alvo);
  if (!c.length || c.length > pontosPassiva()) return;
  for (const id of c) P.passivas[id] = 1;
  tocarSom('nivel'); recalcular(); salvar(); redesenharPainel();
}
// só aceita passivas ligadas ao início da classe e dentro dos pontos do nível
function limparPassivas(o, classe, nv) {
  const pede = Object.keys(o || {}).filter((id) => temChave(NOS, id) && NOS[id].tipo !== 'inicio'), r = {};
  if (pede.length > nv - 1) return r;
  const fila = [inicioPassiva(classe)];
  while (fila.length) for (const v of NOS[fila.shift()].liga) if (pede.includes(v) && !r[v]) { r[v] = 1; fila.push(v); }
  return r;
}
