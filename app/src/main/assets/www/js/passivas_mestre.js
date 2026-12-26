'use strict';
// =====================================================================
//  Parte de fora da árvore de passivas: rodas de pontos com um Mestre no
//  centro, que muda o jeito de lutar (flecha adicional, conjuração dupla...).
//  O Mestre só abre depois do ponto notável da roda dele.
//  Qualquer classe pode aprender qualquer Mestre, se chegar até ele.
// =====================================================================

// efeitos que só existem aqui. t(v) = texto na tela; max = limite da soma
const EFEITO_MESTRE = {
  habPct: { n: 'Dano das habilidades', ic: '🔥' },
  atqPct: { n: 'Dano dos ataques comuns', ic: '🗡️' },
  chefePct: { n: 'Dano contra chefes', ic: '👑' },
  curaPct: { n: 'Curas das habilidades e do pet', ic: '💗' },
  esquiva: { ic: '💨', max: 35, t: (v) => `${v}% de chance de esquivar de um golpe (até 35%)` },
  reduz: { ic: '🧱', max: 40, t: (v) => `Você recebe ${v}% menos dano (até 40%)` },
  tiros: { ic: '🏹', t: (v) => `Ataques comuns soltam ${v} ${v > 1 ? 'projéteis adicionais' : 'projétil adicional'} (50% do dano), em outro inimigo ou no mesmo. Vale também no Disparo Triplo. Corpo a corpo: ${v > 1 ? 'golpes adicionais' : 'golpe adicional'}` },
  ricochete: { ic: '↩️', t: (v) => `Ataques comuns ricocheteiam para mais um inimigo perto, com ${v}% do dano` },
  veneno: { ic: '🧪', t: (v) => `Seus acertos envenenam: mais ${v}% do dano ao longo de 3s. Só o veneno mais forte conta` },
  execucao: { ic: '💀', t: (v) => `+${v}% de dano em inimigos com menos de 30% da vida` },
  longe: { ic: '🔭', t: (v) => `+${v}% de dano em inimigos a mais de 4 de distância` },
  perto: { ic: '👊', t: (v) => `+${v}% de dano em inimigos a menos de 2,5 de distância` },
  vidaCheia: { ic: '🌅', t: (v) => `+${v}% de dano em inimigos com mais de 80% da vida` },
  ecoHab: { ic: '🔁', max: 75, t: (v) => `${v}% de chance de uma habilidade de dano ser conjurada duas vezes, sem gastar recarga` },
  critExplode: { ic: '🎇', t: (v) => `Acertos críticos explodem: ${v}% do dano de um ataque em quem está em volta` },
  critCd: { ic: '🌀', t: (v) => `Acertos críticos adiantam as recargas em ${String(v).replace('.', ',')}s, uma vez por segundo` },
  barreira: { ic: '🔮', t: (v) => `Em combate, a cada 12s você ganha um escudo de ${v}% da vida` },
  comEscudo: { ic: '✴️', t: (v) => `+${v}% de dano enquanto tiver um escudo` },
  encanta: { ic: '⚜️', t: (v) => `Depois de usar uma habilidade, o próximo ataque comum causa +${v}% de dano` },
  arco: { ic: '🪓', t: (v) => `Ataques comuns acertam também quem está em volta do alvo, com ${v}% do dano` },
  duplo: { ic: '⚔️', max: 75, t: (v) => `${v}% de chance de o ataque comum sair duas vezes` },
  contra: { ic: '🌵', max: 75, t: (v) => `${v}% de chance de contra-atacar ao ser golpeado: 80% do seu dano em quem está em volta` },
  furia: { ic: '😡', t: (v) => `Cada ataque comum que acerta dá +${v}% de dano por 4s. Acumula 10 vezes` },
  firmeza: { ic: '⛰️', max: 60, t: (v) => `Com menos de 40% da vida, você recebe ${v}% menos dano` },
  explode: { ic: '💥', t: (v) => `Monstros derrotados explodem: ${v}% do dano de um ataque em quem está em volta` },
  transborda: { ic: '🏺', t: (v) => `Curas das habilidades que passam da vida cheia viram escudo, até ${v}% da vida` },
  renascer: { ic: '🕊️', max: 60, t: (v) => `Ao cair, você se levanta com ${v}% da vida. Uma vez a cada 2 minutos` },
  atordoa: { ic: '🔨', max: 30, t: (v) => `${v}% de chance de os seus acertos atordoarem por 1s (em chefes, no máximo a cada 8s)` },
  petDuplo: { ic: '🐾', max: 75, t: (v) => `${v}% de chance de o pet atacar duas vezes` },
};
for (const k in EFEITO_MESTRE) { const d = EFEITO_MESTRE[k]; NOME_PASSIVA[k] = [d.n || '', '%', d.ic]; }
const zerosMestre = () => { const r = {}; for (const k in EFEITO_MESTRE) r[k] = 0; return r; };
function efeitosMestre(s) { const r = {}; for (const k in EFEITO_MESTRE) r[k] = Math.min(EFEITO_MESTRE[k].max || 1e9, s[k]); return r; }

// ---------------------------------------------------------------------
//  Rodas de cada classe
//  peq: os 3 tipos de ponto pequeno · not: o notável · m: Mestre · k: essencial (tem um preço)
// ---------------------------------------------------------------------
const RODAS = {
  guerreiro: { trilha: [{ danoPct: 2 }, { vidaPct: 2 }, { defPct: 2 }], rodas: {
    A1: { peq: [{ atqPct: 3 }, { danoPct: 2 }, { velAtq: 1 }], not: ['Lâmina Larga', { atqPct: 12, danoPct: 4 }], m: ['Mestre do Arco de Aço', { arco: 50 }] },
    B1: { peq: [{ defPct: 3 }, { vidaPct: 3 }, { regen: 0.8 }], not: ['Pele de Pedra', { defPct: 10, vidaPct: 6 }], m: ['Mestre do Contra-ataque', { contra: 35 }] },
    A2: { peq: [{ velAtq: 1 }, { atqPct: 3 }, { critDano: 4 }], not: ['Mãos Rápidas', { velAtq: 5, atqPct: 6 }], m: ['Mestre do Golpe Duplo', { duplo: 20 }] },
    C2: { peq: [{ danoPct: 2 }, { atqPct: 3 }, { vidaPct: 3 }], not: ['Sangue Quente', { danoPct: 10, roubo: 1 }], m: ['Mestre da Fúria', { furia: 1.5 }] },
    B2: { peq: [{ vidaPct: 3 }, { defPct: 4 }, { reduz: 1 }], not: ['Inquebrável', { reduz: 4, vidaPct: 6 }], m: ['Mestre Inabalável', { firmeza: 35 }] },
    A3: { peq: [{ danoPct: 2 }, { critDano: 5 }, { atqPct: 3 }], not: ['Sentença', { execucao: 20, danoPct: 6 }], k: ['Carrasco', { execucao: 70, vidaPct: -15 }] },
    B3: { peq: [{ defPct: 4 }, { vidaPct: 4 }, { reduz: 1 }], not: ['Bastião', { defPct: 14, regen: 3 }], k: ['Fortaleza Viva', { reduz: 20, defPct: 25, danoPct: -25 }] } } },
  mago: { trilha: [{ danoPct: 2 }, { habPct: 2 }, { vidaPct: 2 }], rodas: {
    A1: { peq: [{ habPct: 3 }, { danoPct: 2 }, { cdPct: 1 }], not: ['Palavras de Poder', { habPct: 14, cdPct: 2 }], m: ['Mestre da Conjuração Dupla', { ecoHab: 30 }] },
    B1: { peq: [{ vidaPct: 3 }, { defPct: 3 }, { regen: 0.8 }], not: ['Véu Místico', { vidaPct: 8, reduz: 3 }], m: ['Mestre da Barreira Arcana', { barreira: 15 }] },
    A2: { peq: [{ crit: 1 }, { cdPct: 1 }, { habPct: 3 }], not: ['Mente Veloz', { crit: 3, cdPct: 4 }], m: ['Mestre do Fluxo Infinito', { critCd: 0.4 }] },
    C2: { peq: [{ crit: 1 }, { critDano: 4 }, { danoPct: 2 }], not: ['Centelha', { crit: 3, critDano: 12 }], m: ['Mestre da Reação em Cadeia', { critExplode: 50 }] },
    B2: { peq: [{ vidaPct: 3 }, { danoPct: 2 }, { defPct: 3 }], not: ['Escudo Brilhante', { vidaPct: 6, comEscudo: 10 }], m: ['Mestre do Escudo Ardente', { comEscudo: 25 }] },
    A3: { peq: [{ habPct: 3 }, { danoPct: 2 }, { critDano: 5 }], not: ['Grimório Antigo', { habPct: 18 }], k: ['Arquimago', { ecoHab: 35, habPct: 20, atqPct: -50 }] },
    B3: { peq: [{ atqPct: 3 }, { velAtq: 1 }, { danoPct: 2 }], not: ['Cajado Vivo', { atqPct: 16, velAtq: 3 }], k: ['Mago de Batalha', { atqPct: 90, habPct: -40 }] } } },
  clerigo: { trilha: [{ vidaPct: 2 }, { danoPct: 2 }, { regen: 0.6 }], rodas: {
    A1: { peq: [{ danoPct: 2 }, { habPct: 3 }, { vidaPct: 3 }], not: ['Chama Pura', { habPct: 12, danoPct: 4 }], m: ['Mestre da Explosão Sagrada', { explode: 80 }] },
    B1: { peq: [{ curaPct: 5 }, { vidaPct: 3 }, { regen: 0.8 }], not: ['Mãos que Curam', { curaPct: 20, regen: 2 }], m: ['Mestre da Luz Transbordante', { transborda: 25 }] },
    A2: { peq: [{ atqPct: 3 }, { danoPct: 2 }, { velAtq: 1 }], not: ['Peso da Justiça', { atqPct: 12, critDano: 8 }], m: ['Mestre do Martelo', { atordoa: 10 }] },
    C2: { peq: [{ vidaPct: 3 }, { defPct: 3 }, { curaPct: 5 }], not: ['Fé Inabalável', { vidaPct: 8, defPct: 8 }], m: ['Mestre do Renascer', { renascer: 40 }] },
    B2: { peq: [{ danoPet: 8 }, { vidaPct: 3 }, { danoPet: 8 }], not: ['Laço de Sangue', { danoPet: 30, danoPct: 4 }], m: ['Mestre das Feras', { petDuplo: 40 }] },
    A3: { peq: [{ habPct: 3 }, { cdPct: 1 }, { danoPct: 2 }], not: ['Julgamento Final', { habPct: 14, chefePct: 6 }], k: ['Zelote', { habPct: 60, curaPct: -60 }] },
    B3: { peq: [{ curaPct: 5 }, { defPct: 4 }, { vidaPct: 4 }], not: ['Graça Eterna', { curaPct: 20, vidaPct: 8 }], k: ['Mártir', { curaPct: 60, vidaPct: 25, danoPct: -20 }] } } },
  arqueiro: { trilha: [{ danoPct: 2 }, { velAtq: 1 }, { atqPct: 3 }], rodas: {
    A1: { peq: [{ atqPct: 3 }, { danoPct: 2 }, { velAtq: 1 }], not: ['Aljava Cheia', { atqPct: 10, velAtq: 3 }], m: ['Mestre do Arco', { tiros: 1 }] },
    B1: { peq: [{ danoPct: 2 }, { velMov: 2 }, { velAtq: 1 }], not: ['Ponta Venenosa', { danoPct: 6, veneno: 10 }], m: ['Mestre do Veneno', { veneno: 35 }] },
    A2: { peq: [{ critDano: 4 }, { danoPct: 2 }, { crit: 1 }], not: ['Instinto Caçador', { critDano: 12, danoPct: 4 }], m: ['Mestre da Caçada', { execucao: 45 }] },
    C2: { peq: [{ atqPct: 3 }, { crit: 1 }, { velAtq: 1 }], not: ['Tiro Curvo', { atqPct: 12, crit: 3 }], m: ['Mestre do Ricochete', { ricochete: 60 }] },
    B2: { peq: [{ esquiva: 1 }, { velMov: 2 }, { vidaPct: 3 }], not: ['Pés de Vento', { esquiva: 4, velMov: 6 }], m: ['Mestre da Esquiva', { esquiva: 12, velAtq: 3 }] },
    A3: { peq: [{ critDano: 5 }, { danoPct: 2 }, { crit: 1 }], not: ['Mira Distante', { longe: 15, critDano: 8 }], k: ['Franco-atirador', { longe: 60, velAtq: -25 }] },
    B3: { peq: [{ velAtq: 1 }, { atqPct: 3 }, { atqPct: 3 }], not: ['Dedos Ágeis', { velAtq: 4, atqPct: 8 }], k: ['Chuva de Aço', { tiros: 2, atqPct: -30, habPct: -20 }] } } },
};
// rodas entre uma classe e a próxima, na ordem dos SETORES
const DIVISAS = [
  { D1: { peq: [{ danoPct: 2 }, { vidaPct: 3 }, { danoPct: 2 }], not: ['Aço e Magia', { atqPct: 8, habPct: 8 }], m: ['Mestre da Arma Encantada', { encanta: 80 }] },
    D2: { peq: [{ vidaPct: 3 }, { defPct: 4 }, { vidaPct: 3 }], not: ['Corpo Fechado', { vidaPct: 10 }], m: ['Mestre do Corpo a Corpo', { perto: 20 }] },
    D3: { peq: [{ danoPct: 2 }, { vidaPct: 4 }, { habPct: 3 }], not: ['Força Primordial', { danoPct: 10, vidaPct: 5 }], k: ['Titã Arcano', { vidaPct: 45, habPct: 25, velAtq: -25 }] } },
  { D1: { peq: [{ xpPct: 3 }, { cdPct: 1 }, { habPct: 3 }], not: ['Estudioso', { xpPct: 8, habPct: 6 }], m: ['Mestre da Sabedoria', { xpPct: 20 }] },
    D2: { peq: [{ habPct: 3 }, { vidaPct: 3 }, { regen: 0.8 }], not: ['Eco da Alma', { habPct: 10, vidaPct: 5 }], m: ['Mestre do Eco', { ecoHab: 15, curaPct: 15 }] },
    D3: { peq: [{ roubo: 0.5 }, { danoPct: 2 }, { vidaPct: 3 }], not: ['Fome de Luz', { roubo: 1.5, danoPct: 5 }], k: ['Vampiro de Luz', { roubo: 6, regen: -10, defPct: -15 }] } },
  { D1: { peq: [{ ouroPct: 8 }, { dropPct: 2 }, { coleta: 6 }], not: ['Bolsos Fundos', { ouroPct: 25, coleta: 10 }], m: ['Mestre da Fortuna', { dropPct: 15, ouroPct: 30 }] },
    D2: { peq: [{ danoPet: 8 }, { danoPct: 2 }, { velAtq: 1 }], not: ['Emboscada', { danoPct: 6, vidaCheia: 20 }], m: ['Mestre do Primeiro Golpe', { vidaCheia: 50 }] },
    D3: { peq: [{ danoPet: 10 }, { vidaPct: 3 }, { danoPet: 10 }], not: ['Matilha', { danoPet: 35 }], k: ['Senhor das Feras', { danoPet: 150, petDuplo: 30, danoPct: -25 }] } },
  { D1: { peq: [{ danoPct: 2 }, { critDano: 4 }, { chefePct: 2 }], not: ['Rastreador', { chefePct: 8, danoPct: 4 }], m: ['Mestre Caçador de Chefes', { chefePct: 25 }] },
    D2: { peq: [{ velAtq: 1 }, { danoPct: 2 }, { roubo: 0.5 }], not: ['Dança de Lâminas', { velAtq: 4, roubo: 1 }], m: ['Mestre das Mil Lâminas', { duplo: 10, tiros: 1 }] },
    D3: { peq: [{ danoPct: 2 }, { critDano: 5 }, { crit: 1 }], not: ['Risco Calculado', { crit: 3, critDano: 12 }], k: ['Tudo ou Nada', { critDano: 80, vidaPct: -30 }] } },
];
// [ângulo a partir do centro da classe, distância do meio]
const LUGAR_RODA = { A1: [-18, 480], B1: [18, 480], A2: [-22, 700], C2: [0, 730], B2: [22, 700], A3: [-15, 940], B3: [15, 940], D1: [45, 500], D2: [45, 730], D3: [45, 950] };
const COR_DIVISA = '#8fb2ff';

(function montarRodas() {
  const C = 390, ids = {};
  const no = (id, x, y, dado, tipo, cor) => {
    const [nome, af] = Array.isArray(dado) ? dado : [null, dado], k0 = Object.keys(af)[0];
    NOS[id] = { id, x, y, af, tipo, nome: nome || NOME_PASSIVA[k0][0] || { esquiva: 'Esquiva', reduz: 'Resistência' }[k0], cor, liga: [] };
    return id;
  };
  const ligar = (a, b) => { NOS[a].liga.push(b); NOS[b].liga.push(a); };
  const roda = (pre, ang, r, d, cor) => {
    const cx = C + Math.cos(ang) * r, cy = C + Math.sin(ang) * r, l = [];
    for (let k = 0; k < 6; k++) { // 0 aponta para o meio da árvore, 3 (o notável) para fora
      const a = ang + Math.PI + k * Math.PI / 3;
      l.push(no(pre + k, cx + Math.cos(a) * 60, cy + Math.sin(a) * 60, k === 3 ? d.not : d.peq[[0, 1, 2, 0, 2, 1][k]], k === 3 ? 'n' : 'p', cor));
      if (k) ligar(l[k - 1], l[k]);
    }
    ligar(l[5], l[0]);
    ligar(l[3], no(pre + 'm', cx, cy, d.m || d.k, d.m ? 'm' : 'k', cor));
    return (ids[pre] = l);
  };
  // liga dois grupos pelos pontos mais próximos, com pontos de passagem no caminho
  let nt = 0;
  const trilha = (g1, g2, afs, cor, pre) => {
    let m = null;
    for (const a of g1) for (const b of g2) { const d = Math.hypot(NOS[a].x - NOS[b].x, NOS[a].y - NOS[b].y); if (!m || d < m.d - 0.01) m = { a, b, d }; }
    const A = NOS[m.a], B = NOS[m.b], n = Math.max(1, Math.round(m.d / 56) - 1);
    let ant = m.a;
    for (let k = 1; k <= n; k++) { const f = k / (n + 1), id = no(`${pre}${k}`, A.x + (B.x - A.x) * f, A.y + (B.y - A.y) * f, afs[nt++ % afs.length], 'p', cor); ligar(ant, id); ant = id; }
    ligar(ant, m.b);
  };
  const rad = Math.PI / 180;
  SETORES.forEach((s, i) => {
    const R = RODAS[s.classe].rodas;
    for (const k in R) roda(`${i}${k}`, s.ang + LUGAR_RODA[k][0] * rad, LUGAR_RODA[k][1], R[k], s.cor);
    for (const k in DIVISAS[i]) roda(`${i}${k}`, s.ang + LUGAR_RODA[k][0] * rad, LUGAR_RODA[k][1], DIVISAS[i][k], COR_DIVISA);
  });
  const GERAL = [{ danoPct: 2 }, { vidaPct: 2 }, { defPct: 2 }];
  SETORES.forEach((s, i) => {
    const j = (i + 1) % 4, t = RODAS[s.classe].trilha, g = (k) => ids[`${i}${k}`], n = (k) => ids[`${j}${k}`];
    trilha([`${i}a2`], g('A1'), t, s.cor, `${i}ta`); trilha([`${i}b2`], g('B1'), t, s.cor, `${i}tb`);
    [['A1', 'A2'], ['A1', 'C2'], ['B1', 'C2'], ['B1', 'B2'], ['A2', 'A3'], ['C2', 'A3'], ['C2', 'B3'], ['B2', 'B3']].forEach(([a, b]) => trilha(g(a), g(b), t, s.cor, `${i}${a}${b}t`));
    trilha([`f${i}0`], g('D1'), GERAL, COR_DIVISA, `${i}tc`); trilha([`f${i}1`], g('D1'), GERAL, COR_DIVISA, `${i}td`);
    [['B1', 'D1'], ['D1', 'D2'], ['B2', 'D2'], ['D2', 'D3'], ['B3', 'D3']].forEach(([a, b]) => trilha(g(a), g(b), GERAL, COR_DIVISA, `${i}${a}${b}t`));
    [['D1', 'A1'], ['D2', 'A2'], ['D3', 'A3']].forEach(([a, b]) => trilha(g(a), n(b), GERAL, COR_DIVISA, `${i}${a}n${b}t`));
  });
})();

// ---------------------------------------------------------------------
//  Os efeitos em combate. Tudo aqui é passageiro e não vai para o save.
// ---------------------------------------------------------------------
const MS = { ecos: [], furia: 0, furiaT: 0, encanta: false, barreiraT: 0, renascerT: 0, critCdT: 0, explodeT: 0 };
// dano dos ataques, das habilidades e contra chefes soma com o Dano comum, em vez de multiplicar
const somaDano = (v) => Math.max(0.2, 1 + v / ATR.somaPct);
const chanceM = (v) => v > 0 && Math.random() * 100 < v;
const outrosPerto = (m, x, y, r) => vivosPerto(x, y, r).filter((o) => o !== m).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));

// bônus que dependem do inimigo ou do momento; somam entre si
function multMestre(m) {
  const A = ATR, f = m.hp / m.hpMax, d = Math.hypot(m.x - P.x, m.y - P.y);
  return somaDano(m.chefe ? A.chefePct : 0) * (1 + ((f < 0.3 ? A.execucao : 0) + (f > 0.8 ? A.vidaCheia : 0) + (d > 4 ? A.longe : 0) + (d < 2.5 ? A.perto : 0) +
    (P.escudo > 0 ? A.comEscudo : 0) + MS.furia * A.furia) / 100);
}
// depois de cada acerto direto (os efeitos secundários não disparam outros)
function aposAcerto(m, d, crit) {
  const A = ATR;
  if (A.veneno > 0 && !m.morto) {
    const dps = d * A.veneno / 100 / 3;
    if (!m.veneno || m.veneno.t <= 0 || dps >= m.veneno.dps) m.veneno = { dps, t: 3, tick: m.veneno && m.veneno.t > 0 ? m.veneno.tick : 0.5 };
  }
  if (!m.morto && chanceM(A.atordoa) && !(m.chefe && m.semAtordoar > tempoIlha)) { atordoar(m, 1); if (m.chefe) m.semAtordoar = tempoIlha + 8; }
  if (!crit) return;
  if (A.critCd > 0 && MS.critCdT <= 0 && P.cds) { MS.critCdT = 1; for (const k in P.cds) P.cds[k] = Math.max(0, P.cds[k] - A.critCd); }
  if (A.critExplode > 0 && MS.explodeT <= 0) {
    MS.explodeT = 0.4;
    explodirEm(m.x, m.y, 1.8, A.critExplode, m);
  }
}
function explodirEm(x, y, r, pct, menos) {
  const l = vivosPerto(x, y, r).filter((o) => o !== menos);
  if (!l.length) return;
  efeitoHabilidade('gelo', x, y, r * 0.7);
  const base = ATR.dano * multDano() * pct / 100;
  for (const o of l) ferirMob(o, base, true);
}
// ataque comum: um golpe ou projétil principal, mais os adicionais dos Mestres
function ataqueComum(m, base) {
  const A = ATR, tiro = CLASSES[P.classe].projetil;
  base *= somaDano(A.atqPct);
  if (MS.encanta && A.encanta > 0) { base *= 1 + A.encanta / 100; MS.encanta = false; }
  soltarAtaque(m, base, true, 0);
  if (chanceM(A.duplo)) { soltarAtaque(m, base, true, 1); texto(P.x, P.y - 0.6, 'Duplo!', '#ffd75e', 0.8); }
  if (A.tiros > 0) {
    const l = outrosPerto(m, m.x, m.y, tiro ? 4 : 2).filter((o) => Math.hypot(o.x - P.x, o.y - P.y) < CLASSES[P.classe].alcance + 1);
    for (let k = 0; k < A.tiros; k++) soltarAtaque(l[k] || m, base * 0.5, false, k + 2);
  }
}
function soltarAtaque(m, dano, principal, k) {
  const cls = CLASSES[P.classe], lado = k ? (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.16 : 0;
  if (cls.projetil) projeteis.push({ x: P.x + lado, y: P.y - lado, alvo: m, dano, tipo: cls.projetil, cor: cls.corProjetil, vel: 12 - k * 0.6, comum: principal ? 1 : 0 });
  else acertarAtaque(m, dano, principal);
}
function acertarAtaque(m, dano, principal) {
  if (m.morto) return;
  const x = m.x, y = m.y;
  ferirMob(m, dano);
  if (!principal) return;
  const A = ATR, l = A.arco > 0 || A.ricochete > 0 ? outrosPerto(m, x, y, 4) : [];
  if (A.furia > 0) { MS.furia = Math.min(10, MS.furia + 1); MS.furiaT = 4; }
  if (A.arco > 0) for (const o of l) if (Math.hypot(o.x - x, o.y - y) < 1.8) ferirMob(o, dano * A.arco / 100, true);
  const r = A.ricochete > 0 && l.find((o) => !o.morto);
  if (r) projeteis.push({ x, y, alvo: r, dano: dano * A.ricochete / 100, tipo: CLASSES[P.classe].projetil || 'magia', cor: CLASSES[P.classe].corProjetil || '255,226,130', vel: 12, eco: true });
}
// Conjuração Dupla: não repete saltos, teleportes nem bônus em si mesmo
const SEM_ECO = ['investida', 'grito', 'escudo', 'bencao', 'salto', 'sangue', 'muralha', 'passo', 'tempo', 'falcao', 'anjo'];
function aposHabilidade(h, alvo) {
  if (ATR.encanta > 0) MS.encanta = true;
  if (!SEM_ECO.includes(h.id) && chanceM(ATR.ecoHab)) MS.ecos.push({ h, alvo, t: 0.35 });
}
const baseHab = () => ATR.dano * multDano() * somaDano(ATR.habPct);
function soltarEco(e) {
  let a = e.alvo;
  if (a && (a.morto || a.remover || !ilha.mobs.includes(a))) a = outrosPerto(a, a.x, a.y, 4)[0];
  if (P.hp <= 0 || (e.alvo && !a)) return;
  texto(P.x, P.y - 0.6, `${e.h.ic} Dupla!`, '#d3b4ff', 1);
  lancarHab(e.h, a, baseHab());
}
// escudo que não apaga um maior que já exista
function porEscudo(q, t) { P.escudo = Math.max(P.escudoT > 0 ? P.escudo || 0 : 0, Math.round(q)); P.escudoT = Math.max(P.escudoT || 0, t); }
function transbordarCura(sobra) {
  if (!(ATR.transborda > 0) || sobra <= 0) return;
  const lim = ATR.vidaMax * ATR.transborda / 100, tem = P.escudoT > 0 ? P.escudo || 0 : 0;
  if (tem < lim) porEscudo(Math.min(lim, tem + sobra), 8);
}
const defesaMestre = () => (1 - ATR.reduz / 100) * (P.hp < ATR.vidaMax * 0.4 ? 1 - ATR.firmeza / 100 : 1);
function contraAtacar() {
  if (!chanceM(ATR.contra)) return;
  const l = vivosPerto(P.x, P.y, 2.4);
  if (!l.length) return;
  const base = ATR.dano * multDano() * 0.8;
  for (const m of l) ferirMob(m, base, true);
  avisarEfeito('revide', P.x, P.y, 2.4);
}
// Mestre do Renascer: devolve true se evitou a queda
function renascerMestre() {
  if (!(ATR.renascer > 0) || MS.renascerT > 0) return false;
  MS.renascerT = 120;
  P.hp = Math.round(ATR.vidaMax * ATR.renascer / 100);
  aviso('🕊️ Você renasceu!', '#ffe9a0'); avisarEfeito('anjo', P.x, P.y, 2); tocarSom('nivel');
  return true;
}
function limparMestres() { MS.ecos = []; MS.furia = 0; MS.encanta = false; }
function atualizarMestres(dt) {
  for (const k of ['barreiraT', 'renascerT', 'critCdT', 'explodeT', 'furiaT']) if (MS[k] > 0) MS[k] -= dt;
  if (MS.furiaT <= 0) MS.furia = 0;
  if (MS.ecos.length) {
    for (const e of MS.ecos) e.t -= dt;
    const l = MS.ecos.filter((e) => e.t <= 0);
    MS.ecos = MS.ecos.filter((e) => e.t > 0);
    l.forEach(soltarEco);
  }
  if (ATR.barreira > 0 && MS.barreiraT <= 0 && P.hp > 0 && P.alvo && P.alvo.m && Math.hypot(P.alvo.m.x - P.x, P.alvo.m.y - P.y) < 7) {
    MS.barreiraT = 12; porEscudo(ATR.vidaMax * ATR.barreira / 100, 10); avisarEfeito('escudo', P.x, P.y, 1);
  }
  for (const m of ilha.mobs) {
    const v = m.veneno;
    if (!v) continue;
    if (m.morto || m.estado === 'voltando') { m.veneno = null; continue; }
    v.t -= dt; v.tick -= dt;
    if (v.tick <= 0) { v.tick += 0.5; const d = Math.max(1, Math.round(v.dps * 0.5)); texto(m.x, m.y, d, '#a3e635', 0.8); causarDano(m, d); }
    if (v.t <= 0.01) m.veneno = null;
  }
}
