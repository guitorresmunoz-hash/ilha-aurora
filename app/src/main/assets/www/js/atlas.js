'use strict';
// =====================================================================
//  Atlas: mapa sem fim de ilhas, liberado depois da Aurora Primordial.
//  Cada ilha é aberta com uma Carta. O grau da Carta decide a força dos
//  monstros e o poder dos itens; os perigos dela dão mais prêmios. É uma
//  vida por Carta. Vencer o chefe acende a ilha e abre as vizinhas.
//  No save: P.atlas = {
//    aberto, max (maior grau vencido), casa (última ilha comum visitada),
//    feitas: { 'q,r': grau }, cartas: { 'grau:perigos': quantidade },
//    viagem: { no, i (índice da ilha), mortos: [], ev (já teve Fenda), venceu } ou null
//  }
//  A tela do mapa fica em atlas_tela.js.
// =====================================================================

// Força por grau: para deixar o Atlas mais fácil ou mais difícil, mude só aqui.
const NV_GRAU = (g) => 200 + 4 * g; // nível dos itens e dos monstros
const CURVA_ATLAS = {
  vida: (g) => 300000 * Math.pow(NV_GRAU(g) / 204, 2),
  dano: (g) => 90000 * Math.pow(NV_GRAU(g) / 204, 2.55),
  def: 125,
  golpe: (g) => Math.max(0.6, 1 - 0.006 * g), // espera entre os golpes avisados do chefe: grau 50 = 30% menor, do 67 em diante = 40%
  xp: (g) => 30000 + 1500 * g,
  ouro: (g) => 0.045 * NV_GRAU(g) * NV_GRAU(g),
};
const CHEFE_ATLAS = { vida: 28, dano: 3.4, def: 1.15, xp: 15, ouro: 22 };
const GRAU_MAX = 9999;

// Perigos da Carta. O bit de cada um é a posição na lista; `premio` soma nos drops.
const PERIGOS = [
  { ic: '🗡️', nome: 'Ferozes', txt: 'Monstros causam 25% mais dano', premio: 30, dano: 1.25 },
  { ic: '❤️', nome: 'Robustos', txt: 'Monstros têm 40% mais vida', premio: 30, vida: 1.4 },
  { ic: '👢', nome: 'Velozes', txt: 'Monstros andam 35% mais rápido', premio: 20, vel: 1.35 },
  { ic: '👥', nome: 'Horda', txt: '50% mais monstros na ilha', premio: 15, qtd: 1.5 },
  { ic: '👑', nome: 'Tirano', txt: 'O chefe tem 50% mais vida e 15% mais dano', premio: 35, chefeVida: 1.5, chefeDano: 1.15 },
  { ic: '🛡️', nome: 'Blindados', txt: 'Monstros têm 40% mais defesa', premio: 25, def: 1.4 },
  { ic: '🥀', nome: 'Ar pesado', txt: 'Sua regeneração e o roubo de vida caem pela metade', premio: 30, seca: true },
  { ic: '⏱️', nome: 'Golpes súbitos', txt: 'O chefe prepara os golpes 25% mais rápido', premio: 35, pressa: 0.75 },
];
const perigosDe = (m) => PERIGOS.filter((p, k) => m & (1 << k));
const premioPerigos = (m) => perigosDe(m).reduce((s, p) => s + p.premio, 0);

// O prêmio de cada ilha aparece no mapa antes de gastar a Carta
const PREMIOS_ILHA = [
  { id: 'equip', ic: '⚔️', nome: 'Mais equipamentos', txt: '60% mais equipamentos' },
  { id: 'cristal', ic: '💎', nome: 'Mais cristais', txt: 'O dobro de essências e cristais' },
  { id: 'ouro', ic: '💰', nome: 'Mais ouro', txt: 'O triplo de ouro' },
  { id: 'po', ic: '🌟', nome: 'Mais Pó Estelar', txt: 'O dobro de Pó Estelar' },
  { id: 'carta', ic: '📜', nome: 'Mais Cartas', txt: 'O dobro de Cartas dos monstros' },
  { id: 'epico', ic: '🟣', nome: 'Épico garantido', txt: 'O chefe sempre deixa um item Épico' },
];
const NOME_LUGAR = [['Ilha'], ['Atol', 1], ['Rochedo', 1], ['Enseada'], ['Recanto', 1], ['Baía'], ['Refúgio', 1], ['Ruína']];
const NOME_DE = ['do Eco', 'da Névoa', 'do Trovão', 'das Sombras', 'do Cometa', 'da Lua Partida', 'do Último Sol', 'das Marés', 'do Silêncio', 'dos Náufragos', 'da Estrela Caída', 'do Vento Norte',
  'das Mil Luas', 'do Farol Apagado', 'da Coruja', 'dos Sinos', 'do Corsário', 'da Brasa Fria', 'dos Gigantes', 'da Rosa dos Ventos', 'do Tempo Perdido', 'da Aurora Verde', 'do Coral Negro', 'das Sereias'];

// ---------------------------------------------------------------------
//  Índice da ilha: guarda semente, grau e perigos num número só, para o
//  multijogador e o save saberem montar a mesma ilha
// ---------------------------------------------------------------------
const ATLAS_BASE = 1e6, SEMENTES = 10000, MASCARAS = 256;
const ehAtlas = (idx) => idx >= ATLAS_BASE;
const idxAtlas = (s, g, m) => ATLAS_BASE + (g * MASCARAS + m) * SEMENTES + s;
function lerIdxAtlas(idx) {
  const v = Math.max(0, Math.floor(idx) - ATLAS_BASE), alto = Math.floor(v / SEMENTES);
  return { s: v % SEMENTES, m: alto % MASCARAS, g: Math.max(1, Math.min(GRAU_MAX, Math.floor(alto / MASCARAS))) };
}
// o que é fixo de cada ilha: tema (uma das ilhas do jogo), nome e prêmio
function sorteIlha(s) {
  const r = rngSemente(90001 + s * 17), tema = (r() * ILHAS.length) | 0, [lugar, masc] = NOME_LUGAR[(r() * NOME_LUGAR.length) | 0];
  return { tema, masc: !!masc, nome: `${lugar} ${NOME_DE[(r() * NOME_DE.length) | 0]}`, premio: PREMIOS_ILHA[(r() * PREMIOS_ILHA.length) | 0] };
}
let ultimaDefAtlas = null; // só a última fica guardada: o Atlas não tem fim
function defAtlas(idx) {
  if (ultimaDefAtlas && ultimaDefAtlas.idx === idx) return ultimaDefAtlas.def;
  const { s, m, g } = lerIdxAtlas(idx), so = sorteIlha(s), tema = ILHAS[so.tema], per = perigosDe(m), vezes = (k) => per.reduce((v, p) => v * (p[k] || 1), 1);
  const forca = (mid, papel, chefe) => {
    const b = MONSTROS[mid], C = CURVA_ATLAS, f = chefe ? CHEFE_ATLAS : PAPEIS[papel], ouro = C.ouro(g) * (chefe ? f.ouro : f.xp);
    return Object.assign({}, b, {
      nv: NV_GRAU(g) + (chefe ? 5 : papel), agressivo: b.agressivo || !!chefe, vel: b.vel * vezes('vel'),
      vida: Math.round(C.vida(g) * f.vida * vezes('vida') * (chefe ? vezes('chefeVida') : 1)),
      dano: Math.round(C.dano(g) * f.dano * vezes('dano') * (chefe ? vezes('chefeDano') : 1)),
      def: Math.round(C.def * f.def * vezes('def')), xp: Math.round(C.xp(g) * f.xp),
      ouro: [Math.round(ouro * 0.7), Math.round(ouro * 1.3)], golpe: chefe ? 1.45 : undefined, tier: undefined,
    });
  };
  const defs = {};
  const monstros = tema.monstros.map(([mid], k) => { defs[mid] = forca(mid, k); return [mid, Math.round((k < 2 ? 8 : 6) * vezes('qtd'))]; });
  defs[tema.chefe] = forca(tema.chefe, 0, true);
  const def = {
    nome: so.nome, masc: so.masc, nivel: `${NV_GRAU(g)}`, tier: 14, grau: g, semente: 20000 + s * 7, cores: tema.cores, som: tema.som,
    recorte: tema.recorte, mata: tema.mata, lagos: tema.lagos, monstros, chefe: tema.chefe, defs, recursos: tema.recursos,
    atlas: { m, premio: so.premio.id, bonus: 1 + premioPerigos(m) / 100 }, seca: per.some((p) => p.seca), pressa: vezes('pressa'),
  };
  ultimaDefAtlas = { idx, def };
  return def;
}

// ---------------------------------------------------------------------
//  O mapa: grade sem fim para o norte da Coroa da Aurora. O ponto (0, 0) é
//  a própria Coroa. Todo ponto tem uma rota até um vizinho mais perto dela,
//  então sempre existe caminho; algumas rotas a mais ligam os vizinhos.
// ---------------------------------------------------------------------
const chaveNo = (q, r) => `${q},${r}`;
const lerNo = (k) => k.split(',').map(Number);
const ehNo = (q, r) => (q === 0 && r === 0) || (r >= 1 && Number.isInteger(q) && Number.isInteger(r));
const sorteNo = (q, r, k) => rngSemente((Math.imul(q, 73856093) ^ Math.imul(r, 19349663) ^ Math.imul(k, 83492791)) | 0)();
const sementeNo = (q, r) => (sorteNo(q, r, 1) * SEMENTES) | 0;
function paiDoNo(q, r) {
  if (r === 1 && Math.abs(q) <= 1) return [0, 0];
  const lado = [q - Math.sign(q), r], baixo = [q, r - 1];
  if (r === 1) return lado;
  return q === 0 || sorteNo(q, r, 2) < 0.6 ? baixo : lado;
}
const mesmoNo = (a, q, r) => a[0] === q && a[1] === r;
function temRota(a, b) { // a e b são pontos lado a lado
  if (mesmoNo(paiDoNo(a[0], a[1]), b[0], b[1]) || mesmoNo(paiDoNo(b[0], b[1]), a[0], a[1])) return true;
  if (!a[1] || !b[1]) return false;
  const [x, y] = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? [a, b] : [b, a];
  return sorteNo(x[0] * 3 + y[0], x[1] * 3 + y[1], 3) < 0.16;
}
function vizinhosDoNo(q, r) {
  const l = q === 0 && r === 0 ? [[-1, 1], [0, 1], [1, 1]] : [[q - 1, r], [q + 1, r], [q, r - 1], [q, r + 1]].filter(([a, b]) => b >= 1);
  if (r === 1 && Math.abs(q) <= 1) l.push([0, 0]);
  return l.filter((v) => temRota([q, r], v));
}
const noVencido = (q, r) => (q === 0 && r === 0) || temChave(P.atlas.feitas, chaveNo(q, r));
const noAberto = (q, r) => !noVencido(q, r) && vizinhosDoNo(q, r).some(([a, b]) => noVencido(a, b));

// ---------------------------------------------------------------------
//  Cartas
// ---------------------------------------------------------------------
const chaveCarta = (g, m) => `${g}:${m}`;
const lerCarta = (k) => { const [g, m] = k.split(':').map(Number); return { g, m }; };
// a cada 10 graus vencidos, aquele grau passa a ter Cartas grátis
const grauLivre = () => Math.max(1, Math.floor(P.atlas.max / 10) * 10);
const qtdCarta = (g, m) => P.atlas.cartas[chaveCarta(g, m)] || 0;
function darCarta(g, m, q) { const k = chaveCarta(g, m); P.atlas.cartas[k] = Math.min(999, (P.atlas.cartas[k] || 0) + (q || 1)); }
function tirarCarta(g, m) {
  const k = chaveCarta(g, m);
  if (!P.atlas.cartas[k]) return false;
  if (--P.atlas.cartas[k] <= 0) delete P.atlas.cartas[k];
  return true;
}
// da mais forte para a mais fraca; a Carta grátis fica no grau dela
function listaCartas() {
  const l = Object.keys(P.atlas.cartas).map((k) => Object.assign(lerCarta(k), { q: P.atlas.cartas[k] }));
  l.push({ g: grauLivre(), m: 0, livre: true });
  return l.sort((a, b) => b.g - a.g || (a.livre ? 1 : 0) - (b.livre ? 1 : 0) || premioPerigos(b.m) - premioPerigos(a.m));
}
const custoCarta = (g) => ({ mats: { essencia: 5 + Math.min(20, Math.floor(g / 3)) }, ouro: 3000 + 500 * g });
// sorteia de 1 a 3 perigos; devolve a máscara nova, diferente da atual
function reforjarCarta(g, m) {
  const custo = custoCarta(g);
  if (!podePagar(custo) || !tirarCarta(g, m)) return m;
  pagar(custo);
  let novo = m;
  while (novo === m) { novo = 0; for (let k = rndInt(1, 3); k > 0; k--) novo |= 1 << rndInt(0, PERIGOS.length - 1); }
  darCarta(g, novo);
  tocarSom('forja'); salvar();
  return novo;
}

// ---------------------------------------------------------------------
//  Viagem: entrar, vencer, cair e voltar
// ---------------------------------------------------------------------
const atlasNovo = () => ({ aberto: false, max: 0, casa: 0, feitas: {}, cartas: {}, viagem: null });
const viagemAqui = () => (P.atlas.viagem && ilha && ilha.idx === P.atlas.viagem.i ? P.atlas.viagem : null);
function abrirAtlas() {
  if (P.atlas.aberto) return;
  P.atlas.aberto = true;
  aviso('🗺️ O Atlas se abriu!', '#ffd75e');
  log('Há mares além da Coroa da Aurora. Abra o ⛵ Barco e siga o mapa para o norte.', '#ffd75e');
}
function zarpar(q, r, carta) {
  if (!P.atlas.aberto || !noAberto(q, r) || rede.modo === 'cliente') return false;
  if (!(carta.livre && carta.g === grauLivre() && !carta.m) && !tirarCarta(carta.g, carta.m)) return false;
  const i = idxAtlas(sementeNo(q, r), carta.g, carta.m);
  P.atlas.viagem = { no: chaveNo(q, r), i, mortos: [], ev: Math.random() < 0.35 ? 0 : 1, venceu: false };
  entrarIlha(i, true); salvar();
  return true;
}
function continuarViagem() {
  const v = P.atlas.viagem;
  if (!v || v.venceu || rede.modo === 'cliente') return;
  entrarIlha(v.i, true); salvar();
}
const casaDoAtlas = () => Math.max(0, Math.min(P.ilhasLib - 1, P.atlas.casa));
function voltarParaCasa() { entrarIlha(casaDoAtlas(), true); salvar(); }

// chamado ao entrar numa ilha, já com os monstros criados
function chegarNaIlha() {
  if (P.auto && ilha.def.atlas) ligarAutoAtlas();
  else if (P.auto && P.auto.tipo === 'atlas') desligarAuto();
  if (!ehAbismo(ilha.idx) && !ehAtlas(ilha.idx)) P.atlas.casa = ilha.idx;
  if (!ilha.def.atlas) return;
  const v = viagemAqui();
  if (v) for (const m of ilha.mobs) if (v.mortos.includes(ilha.spawns.indexOf(m.spawn))) { m.morto = true; m.hp = 0; m.volta = Infinity; }
  proxEvento = v && !v.ev ? 40 : Infinity;
  const per = perigosDe(ilha.def.atlas.m);
  log(`🗺️ ${ilha.def.nome}, grau ${ilha.def.grau}. Chefe: ${MONSTROS[ilha.def.chefe].nome}. Você só tem uma vida!`, '#ffd75e');
  if (per.length) log(`Perigos: ${per.map((p) => `${p.ic} ${p.nome}`).join(', ')}.`, '#ff9a9a');
}
// contador da tela: inimigos que ainda faltam na ilha. O Guardião da Fenda não entra na conta.
function textoRestantes() {
  if (!ilha.def.atlas) return '';
  const l = ilha.mobs.filter((m) => !m.d.evento && !m.remover), vivos = l.filter((m) => !m.morto);
  if (!vivos.length) return '✅ Nenhum inimigo restante';
  return `👾 Restam ${vivos.length} de ${l.length}${vivos.some((m) => m.chefe) ? ' · 👑 chefe vivo' : ''}`;
}
// chamado quando um monstro morre (no solo ou no anfitrião)
function morteNoAtlas(m) {
  const v = viagemAqui();
  if (!v) return;
  const k = ilha.spawns.indexOf(m.spawn);
  if (k >= 0 && !v.mortos.includes(k)) v.mortos.push(k);
  if (m.chefe && !m.d.evento && !v.venceu) vencerIlha(v);
}
function vencerIlha(v) {
  const A = P.atlas, g = ilha.def.grau, livre = grauLivre();
  v.venceu = true; A.feitas[v.no] = g; A.max = Math.max(A.max, g);
  aviso(`🗺️ ${ilha.def.nome}: vencida!`, '#ffd75e');
  log('Novas rotas apareceram no Atlas. Um portal de volta se abriu ao lado do chefe.', '#ffd75e');
  if (grauLivre() > livre) log(`Ponto seguro! Agora você tem Cartas de grau ${grauLivre()} grátis para sempre.`, '#5eead4');
  abrirPortalDeVolta();
}
// portal ao lado de onde o chefe estava, para não precisar voltar andando
function abrirPortalDeVolta() {
  const c = ilha.chefe;
  for (let r = 1; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = c.x + dx, y = c.y + dy;
    if (!andavel(ilha, x, y) || (Math.floor(P.x) === x && Math.floor(P.y) === y)) continue;
    ilha.predios.push({ tipo: 'portal', x, y });
    ilha.bloqueio[y * ilha.N + x] = 1;
    return;
  }
}
// uma vida por Carta: ao cair, a ilha se fecha
function cairNoAtlas() {
  const venceu = P.atlas.viagem && P.atlas.viagem.venceu, nome = ilha.def.nome;
  P.atlas.viagem = null;
  P.hp = ATR.vidaMax;
  tocarSom('queda');
  desligarAuto();
  voltarParaCasa();
  aviso('Você caiu!', '#f87171');
  log(venceu ? 'Você caiu, mas a ilha já estava vencida.' : `Você caiu e a Carta se perdeu. ${nome} pode ser tentada de novo com outra Carta.`, '#f87171');
}

// ---------------------------------------------------------------------
//  AUTO no Atlas: limpa a ilha inteira, sempre do inimigo mais perto para o
//  mais longe, depois o Guardião da Fenda (se houver) e, por último, o chefe
// ---------------------------------------------------------------------
function ligarAutoAtlas() {
  P.auto = { tipo: 'atlas', pular: {} };
  P.autoEspera = 0; P.autoMsg = '';
  P.alvo = null; P.coleta = null; P.caminho = [];
  log('🤖 Auto ligado: vou limpar a ilha e deixar o chefe por último.', '#86efac');
}
function proximoAlvoAtlas(a) {
  const vez = (m) => (!m.chefe ? 0 : m.d.evento ? 1 : 2), dist = (m) => Math.hypot(m.x - P.x, m.y - P.y);
  const vivos = ilha.mobs.filter((m) => !m.morto && !m.remover);
  if (!vivos.length) { desligarAuto('🤖 Ilha limpa! Auto desligado.'); return; }
  const l = vivos.filter((m) => !(a.pular[m.uid] > tempoIlha)).sort((x, y) => vez(x) - vez(y) || dist(x) - dist(y));
  // o chefe só entra quando não sobra mais ninguém, nem os que foram pulados por um instante
  const m = l.find((x) => vez(x) === Math.min(...vivos.map(vez)));
  if (!m) { P.autoMsg = 'procurando inimigos...'; return; }
  ordemMob(m);
  a.uid = m.uid; a.parado = 0; a.hp = m.hp; P.autoMsg = '';
}
// se passar 8 segundos sem andar nem ferir o alvo, tenta outro e volta nele depois
function vigiarAlvoAtlas(a, dt) {
  const m = P.alvo && P.alvo.m;
  if (!m || m.uid !== a.uid) return;
  if (m.hp < a.hp || Math.hypot(P.x - (a.x || 0), P.y - (a.y || 0)) > 0.5) { a.parado = 0; a.hp = m.hp; a.x = P.x; a.y = P.y; return; }
  a.hp = m.hp; a.parado += dt;
  if (a.parado > 8) { a.pular[m.uid] = tempoIlha + 6; P.alvo = null; P.caminho = []; }
}

// ---------------------------------------------------------------------
//  Prêmios
// ---------------------------------------------------------------------
function raridadeAtlas(bonus) {
  const r = Math.random();
  return r < 0.03 * bonus ? 3 : r < 0.18 * bonus ? 2 : 1;
}
function itemDoAtlas(g, raridade) {
  const c = CLASSES[P.classe].arma, tipo = escolher(['elmo', 'peito', 'luvas', 'botas', 'anel', 'amuleto', c, c]);
  return novoItem(tipo, 14, raridade, 0, false, g);
}
const sorteioParte = (v) => Math.floor(v) + (Math.random() < v % 1 ? 1 : 0); // 2,3 vira 2, ou 3 com 30% de chance
function premiosAtlas(m) {
  const d = m.d, g = ilha.def.grau, A = ilha.def.atlas, b = A.bonus, vezes = (id, x) => (A.premio === id ? x : 1), ganhou = [];
  const mat = (id, q) => { q = sorteioParte(q); if (q > 0 && addMat(id, q)) ganhou.push(`+${q} ${MATERIAIS[id].nome}`); };
  const equip = (rar) => { const it = itemDoAtlas(g, rar); if (receberDrop(it)) log(`${m.chefe ? 'Drop do chefe' : 'Drop'}: ${nomeItem(it)} (${RARIDADES[rar].nome}, grau ${g})`, corItem(it)); };
  const carta = (gr, q) => { q = sorteioParte(q); if (q > 0) { darCarta(gr, 0, q); ganhou.push(`+${q} Carta${q > 1 ? 's' : ''} de grau ${gr}`); } };
  if (m.chefe) {
    mat('poEstelar', (6 + rnd(0, 3)) * b * vezes('po', 2));
    mat('essencia', 5 * b * vezes('cristal', 2)); mat('cristal', 1.2 * b * vezes('cristal', 2));
    if (A.premio === 'epico') equip(3);
    for (let k = sorteioParte(2 * b * vezes('equip', 1.6)); k > 0; k--) equip(Math.random() < 0.2 * b ? 3 : 2);
    carta(Math.min(GRAU_MAX, g + 1), 1); // sempre abre o próximo grau
    carta(g, 0.4 * b * vezes('carta', 2));
  } else {
    if (Math.random() < 0.6 + ATR.sorte) { const q = Math.random() < 0.25 ? 2 : 1; if (addMat(d.drop, q)) texto(m.x, m.y - 1, `+${q}`, '#a7f3d0', 1, vxMat(d.drop)); }
    mat('poEstelar', 0.35 * b * vezes('po', 2)); mat('essencia', 0.2 * b * vezes('cristal', 2)); mat('cristal', 0.03 * b * vezes('cristal', 2));
    if (Math.random() < Math.min(0.6, (0.09 + ATR.sorte * 0.05) * b * vezes('equip', 1.6))) equip(raridadeAtlas(b));
    const q = 0.045 * b * vezes('carta', 2);
    if (Math.random() < q) carta(Math.max(1, g - (Math.random() < 0.6 ? 0 : rndInt(1, 2))), 1);
  }
  if (ganhou.length) log(ganhou.join(' · '), '#c4b5fd');
}

// ---------------------------------------------------------------------
//  Save
// ---------------------------------------------------------------------
function migrarAtlas(p) {
  p.atlas = Object.assign(atlasNovo(), p.atlas);
  // quem já tinha todas as ilhas e o nível máximo antes do Atlas existir
  if (!p.atlas.aberto && p.ilhasLib >= ILHAS.length && (p.hab.combate.nv >= NV_MAX || (p.missoes[13] && p.missoes[13].i >= 7))) p.atlas.aberto = true;
  const v = p.atlas.viagem;
  if (v && v.venceu) p.atlas.viagem = null;
  if (ehAtlas(p.ilha) && !(p.atlas.viagem && p.atlas.viagem.i === p.ilha)) { p.ilha = Math.min(p.atlas.casa, p.ilhasLib - 1); p.x = p.y = 0; }
}
function limparAtlas(o, ilhasLib) {
  const r = atlasNovo(), int = (v, a, b) => Math.floor(Math.max(a, Math.min(b, Number.isFinite(+v) ? +v : a)));
  if (!o || typeof o !== 'object') return r;
  r.aberto = !!o.aberto && ilhasLib >= ILHAS.length; r.max = int(o.max, 0, GRAU_MAX); r.casa = int(o.casa, 0, ilhasLib - 1);
  const pontoOk = (k) => /^-?\d{1,4},\d{1,4}$/.test(k) && ehNo(...lerNo(k));
  for (const k of Object.keys(o.feitas || {}).slice(0, 20000)) if (pontoOk(k)) r.feitas[k] = int(o.feitas[k], 1, GRAU_MAX);
  for (const k of Object.keys(o.cartas || {}).slice(0, 5000)) if (/^\d{1,4}:\d{1,3}$/.test(k)) {
    const { g, m } = lerCarta(k);
    if (g >= 1 && m < MASCARAS) r.cartas[chaveCarta(g, m)] = int(o.cartas[k], 1, 999);
  }
  const v = o.viagem;
  if (v && !v.venceu && pontoOk(String(v.no)) && ehAtlas(+v.i)) {
    const { m, g } = lerIdxAtlas(+v.i);
    r.viagem = { no: v.no, i: idxAtlas(sementeNo(...lerNo(v.no)), g, m), mortos: (Array.isArray(v.mortos) ? v.mortos : []).slice(0, 99).map((n) => int(n, 0, 99)), ev: v.ev ? 1 : 0, venceu: false };
  }
  return r;
}
