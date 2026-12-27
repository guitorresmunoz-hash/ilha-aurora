'use strict';
// =====================================================================
//  Progresso: missões diárias, baú do dia, conquistas e código de backup
//  No save: P.diario (missões de hoje), P.stats (contadores) e P.conq
//  (conquistas já recebidas).
// =====================================================================

// ---------------------------------------------------------------------
//  Contadores: tudo que o jogador faz passa por aqui
// ---------------------------------------------------------------------
const STATS_BASE = { mortes: 0, chefes: 0, coletas: 0, forjas: 0, reforjas: 0, pratos: 0, baus: 0, seqMax: 0, desvios: 0 };
function registrarFeito(tipo, id, qtd) {
  if (!P) return;
  const q = qtd || 1, s = P.stats;
  if (tipo === 'matar') { s.mortes += q; if (MONSTROS[id] && MONSTROS[id].chefe) { s.chefes += q; progressoDiario('chefe', id, q); } }
  else if (tipo === 'coletar') s.coletas += q;
  else if (tipo === 'forjar') s.forjas += q;
  else if (tipo === 'reforjar') s.reforjas += q;
  else if (tipo === 'cozinhar') s.pratos += q;
  progressoDiario(tipo, id, q);
  tutorialFeito(tipo, id);
}

// ---------------------------------------------------------------------
//  Missões diárias
// ---------------------------------------------------------------------
function diaDeHoje(menos) {
  const d = new Date(); d.setDate(d.getDate() - (menos || 0));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
// ilha mais avançada em que o jogador consegue lutar bem
function ilhaDoNivel() {
  let r = 0;
  for (let i = 0; i < Math.min(P.ilhasLib, ILHAS.length); i++) if (P.hab.combate.nv >= MONSTROS[ILHAS[i].monstros[0][0]].nv - 1) r = i;
  return r;
}
function sortearDiarias() {
  const idx = ilhaDoNivel(), def = ILHAS[idx], t = def.tier, nv = P.hab.combate.nv;
  const podem = def.monstros.map(([mid]) => mid).filter((mid) => MONSTROS[mid].nv <= nv + 2);
  const mid = escolher(podem.length ? podem : [def.monstros[0][0]]);
  const recs = Object.values(def.recursos).filter((r) => P.hab[RECURSOS[r].hab].nv >= RECURSOS[r].nv);
  if (!recs.length) recs.push('arvore1', 'rocha1', 'pesca1');
  const outras = [
    { tipo: 'coletar', item: RECURSOS[escolher(recs)].item, qtd: rndInt(8, 14) },
    { tipo: 'cozinhar', qtd: rndInt(4, 7) },
    { tipo: 'forjar', qtd: 1 },
    { tipo: 'matar', qtd: rndInt(18, 26) },
  ];
  if (nv >= MONSTROS[def.chefe].nv - 1) outras.push({ tipo: 'chefe', qtd: 1 });
  const lista = [{ tipo: 'matar', mid, qtd: rndInt(8, 12) }];
  while (lista.length < 3) lista.push(outras.splice((Math.random() * outras.length) | 0, 1)[0]);
  return lista.map((obj) => ({ obj, prog: 0, pego: false, rec: { ouro: 40 * t * t + 10 * nv, mats: { essencia: 1 + t }, xp: { combate: 15 + Math.round(xpPara(nv) * 0.12) } } }));
}
// troca as missões quando o dia vira
function conferirDia() {
  const hoje = diaDeHoje(), d = P.diario;
  if (d && d.dia === hoje) return d;
  const seguiu = d && d.bau && d.dia === diaDeHoje(1);
  P.diario = { dia: hoje, lista: sortearDiarias(), bau: false, seq: seguiu ? d.seq : 0, tier: ILHAS[ilhaDoNivel()].tier };
  return P.diario;
}
function progressoDiario(tipo, id, qtd) {
  for (const ms of conferirDia().lista) {
    const o = ms.obj;
    if (o.tipo !== tipo || (o.mid && o.mid !== id) || (o.item && o.item !== id) || ms.prog >= o.qtd) continue;
    ms.prog = Math.min(o.qtd, ms.prog + qtd);
    if (ms.prog >= o.qtd) { log('🎁 Missão diária completa! Toque no presente para receber.', '#ffd75e'); tocarSom('missao'); }
  }
}
// entrega ouro, materiais, XP, item e pontos; devolve false se não couber
function darRecompensa(r, tier) {
  const novos = Object.keys(r.mats || {}).filter((id) => qtdMat(id) === 0).length + (r.item != null ? 1 : 0);
  if (espacoLivre() < novos) { log('Libere espaço na mochila para receber a recompensa.', '#f87171'); return false; }
  if (r.ouro) P.ouro += r.ouro;
  for (const id in r.mats || {}) addMat(id, r.mats[id]);
  if (r.item != null) { const it = itemAleatorio(tier || 1, P.classe, r.item); addItem(it); log(`Você ganhou: ${nomeItem(it)} (${RARIDADES[it.raridade].nome})`, corItem(it)); }
  if (r.pontos) P.pontos = (P.pontos || 0) + r.pontos;
  for (const h in r.xp || {}) ganharXp(h, r.xp[h]);
  tocarSom('moeda');
  return true;
}
function receberDiaria(ms) {
  if (ms.pego || ms.prog < ms.obj.qtd || !darRecompensa(ms.rec)) return;
  ms.pego = true; salvar(); redesenharPainel();
}
const bauPronto = (d) => !d.bau && d.lista.every((m) => m.prog >= m.obj.qtd);
function premioBau(dia, tier) { // dia da sequência, de 1 a 7
  return { ouro: 60 * tier * tier + 40 * dia * tier, mats: { cristal: dia >= 7 ? 3 : dia >= 4 ? 2 : 1, essencia: 2 + tier + dia }, item: dia >= 7 ? 3 : dia >= 4 ? 2 : 1 };
}
function abrirBauDoDia() {
  const d = conferirDia();
  if (!bauPronto(d)) return;
  const dia = d.seq % 7 + 1;
  if (!darRecompensa(premioBau(dia, d.tier), d.tier)) return;
  d.bau = true; d.seq++;
  P.stats.baus++; P.stats.seqMax = Math.max(P.stats.seqMax, d.seq);
  aviso('🎁 Baú do dia!', '#ffd75e'); tocarSom('evento');
  salvar(); redesenharPainel();
}

// ---------------------------------------------------------------------
//  Conquistas: v() diz quanto já foi feito, inclusive em saves antigos
// ---------------------------------------------------------------------
const nivelTotal = () => Object.values(P.hab).reduce((a, h) => a + h.nv, 0);
const CONQUISTAS = [
  { id: 'cac1', ic: '⚔️', nome: 'Caçador', desc: 'Derrote 50 monstros', meta: 50, v: () => P.stats.mortes, rec: { ouro: 100, mats: { essencia: 3 } } },
  { id: 'cac2', ic: '⚔️', nome: 'Exterminador', desc: 'Derrote 500 monstros', meta: 500, v: () => P.stats.mortes, rec: { ouro: 600, mats: { cristal: 2 }, pontos: 1 } },
  { id: 'cac3', ic: '⚔️', nome: 'Lenda das ilhas', desc: 'Derrote 3.000 monstros', meta: 3000, v: () => P.stats.mortes, rec: { ouro: 3000, mats: { cristal: 5 }, pontos: 3 } },
  { id: 'che1', ic: '👑', nome: 'Derruba-reis', desc: 'Derrote 1 chefe', meta: 1, v: () => Math.max(P.stats.chefes, P.ilhasLib - 1), rec: { ouro: 200, mats: { cristal: 1 } } },
  { id: 'che2', ic: '👑', nome: 'Terror dos chefes', desc: 'Derrote 25 chefes', meta: 25, v: () => P.stats.chefes, rec: { ouro: 1500, mats: { cristal: 4 }, pontos: 2 } },
  { id: 'des1', ic: '💨', nome: 'Pés ligeiros', desc: 'Escape de 20 golpes de chefe', meta: 20, v: () => P.stats.desvios, rec: { ouro: 400, mats: { cristal: 2 }, pontos: 1 } },
  { id: 'nv10', ic: '⭐', nome: 'Aventureiro', desc: 'Chegue ao nível 10 de Combate', meta: 10, v: () => P.hab.combate.nv, rec: { ouro: 200, mats: { pocao: 5 } } },
  { id: 'nv20', ic: '⭐', nome: 'Veterano', desc: 'Chegue ao nível 20 de Combate', meta: 20, v: () => P.hab.combate.nv, rec: { ouro: 600, mats: { cristal: 2 } } },
  { id: 'nv30', ic: '⭐', nome: 'Herói', desc: 'Chegue ao nível 30 de Combate', meta: 30, v: () => P.hab.combate.nv, rec: { ouro: 1500, mats: { cristal: 3 }, pontos: 1 } },
  { id: 'nv50', ic: '⭐', nome: 'Campeão', desc: 'Chegue ao nível 50 de Combate', meta: 50, v: () => P.hab.combate.nv, rec: { ouro: 5000, mats: { cristal: 5 }, pontos: 2 } },
  { id: 'nv100', ic: '🌟', nome: 'Centurião', desc: 'Chegue ao nível 100 de Combate', meta: 100, v: () => P.hab.combate.nv, rec: { ouro: 20000, mats: { cristal: 10 }, pontos: 5 } },
  { id: 'nv150', ic: '🌟', nome: 'Mito vivo', desc: 'Chegue ao nível 150 de Combate', meta: 150, v: () => P.hab.combate.nv, rec: { ouro: 50000, mats: { cristal: 15 }, pontos: 8 } },
  { id: 'nv200', ic: '👑', nome: 'Além da aurora', desc: 'Chegue ao nível 200 de Combate', meta: 200, v: () => P.hab.combate.nv, rec: { ouro: 120000, mats: { cristal: 25 }, pontos: 15 } },
  { id: 'ilh7', ic: '🧭', nome: 'Navegador', desc: 'Libere 7 ilhas', meta: 7, v: () => P.ilhasLib, rec: { ouro: 8000, mats: { cristal: 5 }, pontos: 2 } },
  { id: 'ilh14', ic: '🧭', nome: 'Dono dos mares', desc: 'Libere todas as 14 ilhas', meta: 14, v: () => P.ilhasLib, rec: { ouro: 60000, mats: { cristal: 15 }, pontos: 8 } },
  { id: 'prim', ic: '🌅', nome: 'A primeira luz', desc: 'Complete as missões da Coroa da Aurora', meta: 7, v: () => (P.missoes[13] ? P.missoes[13].i : 0), rec: { ouro: 150000, mats: { cristal: 30 }, pontos: 15 } },
  { id: 'tot', ic: '📚', nome: 'Faz de tudo', desc: 'Some 100 níveis nas habilidades', meta: 100, v: nivelTotal, rec: { ouro: 1000, mats: { cristal: 2 }, pontos: 2 } },
  { id: 'col1', ic: '⛏️', nome: 'Mãos calejadas', desc: 'Colete 100 recursos', meta: 100, v: () => P.stats.coletas, rec: { ouro: 150, mats: { essencia: 4 } } },
  { id: 'col2', ic: '⛏️', nome: 'Mestre coletor', desc: 'Colete 1.000 recursos', meta: 1000, v: () => P.stats.coletas, rec: { ouro: 1000, mats: { cristal: 3 }, pontos: 1 } },
  { id: 'for1', ic: '🔨', nome: 'Aprendiz de ferreiro', desc: 'Forje 10 equipamentos', meta: 10, v: () => P.stats.forjas, rec: { ouro: 200, mats: { essencia: 6 } } },
  { id: 'for2', ic: '🔨', nome: 'Mestre ferreiro', desc: 'Forje 60 equipamentos', meta: 60, v: () => P.stats.forjas, rec: { ouro: 1200, mats: { cristal: 4 }, pontos: 1 } },
  { id: 'epi', ic: '🟣', nome: 'Brilho roxo', desc: 'Equipe um item Épico', meta: 1, v: () => (Object.values(P.equip).some((i) => i && i.raridade === 3) ? 1 : 0), rec: { ouro: 500, mats: { cristal: 1 } } },
  { id: 'conj', ic: '🟩', nome: 'Vestido de aurora', desc: 'Use 4 peças do Conjunto da Aurora', meta: 4, v: () => ATR.pecasConj, rec: { ouro: 1500, mats: { cristal: 4 }, pontos: 1 } },
  { id: 'coz', ic: '🍳', nome: 'Cozinheiro de mão cheia', desc: 'Cozinhe 80 pratos', meta: 80, v: () => P.stats.pratos, rec: { ouro: 400, mats: { pocao: 8 } } },
  { id: 'pet1', ic: '🐾', nome: 'Amigo fiel', desc: 'Tenha um pet no nível 25', meta: 25, v: () => Math.max(0, ...Object.values(P.pets).map((p) => p.nv)), rec: { ouro: 800, mats: { cristal: 2 } } },
  { id: 'pet2', ic: '🐾', nome: 'Colecionador', desc: 'Tenha os 6 pets', meta: 6, v: () => Object.keys(P.pets).length, rec: { ouro: 2000, mats: { cristal: 5 }, pontos: 2 } },
  { id: 'pas', ic: '🌟', nome: 'Caminho próprio', desc: 'Aprenda 25 passivas', meta: 25, v: () => passivasGastas(), rec: { ouro: 800, mats: { cristal: 2 } } },
  { id: 'aure', ic: '🏛️', nome: 'Luz de Solara', desc: 'Complete as missões da Ilha Áurea', meta: 7, v: () => (P.missoes[3] ? P.missoes[3].i : 0), rec: { ouro: 4000, mats: { cristal: 5 }, pontos: 2 } },
  { id: 'aba', ic: '🌀', nome: 'Olhar o abismo', desc: 'Libere o andar 10 do Abismo', meta: 10, v: () => P.abismo || 0, rec: { ouro: 3000, mats: { cristal: 5 }, pontos: 2 } },
  { id: 'atl1', ic: '🗺️', nome: 'Além do mapa', desc: 'Vença 10 ilhas do Atlas', meta: 10, v: () => Object.keys(P.atlas.feitas).length, rec: { ouro: 150000, mats: { cristal: 15 }, pontos: 5 } },
  { id: 'atl2', ic: '🗺️', nome: 'Cartógrafo da Aurora', desc: 'Vença uma ilha de grau 25', meta: 25, v: () => P.atlas.max, rec: { ouro: 500000, mats: { cristal: 40 }, pontos: 15 } },
  { id: 'seq', ic: '🎁', nome: 'Semana cheia', desc: 'Abra o baú do dia 7 dias seguidos', meta: 7, v: () => P.stats.seqMax, rec: { ouro: 1500, mats: { cristal: 3 }, pontos: 1 } },
];
function receberConquista(c) {
  if (P.conq[c.id] || c.v() < c.meta || !darRecompensa(c.rec)) return;
  P.conq[c.id] = 1;
  aviso(`🏅 ${c.nome}`, '#ffd75e'); efeitoNivel();
  salvar(); redesenharPainel();
}
function premiosEsperando() {
  const d = conferirDia();
  return d.lista.filter((m) => !m.pego && m.prog >= m.obj.qtd).length + (bauPronto(d) ? 1 : 0) + CONQUISTAS.filter((c) => !P.conq[c.id] && c.v() >= c.meta).length;
}
let premiosT = 0;
function atualizarPremiosHud(agora) {
  if (agora - premiosT < 500) return;
  premiosT = agora;
  const n = premiosEsperando();
  $('premBadge').style.display = n ? 'flex' : 'none'; $('premBadge').textContent = n;
}

// ----- tela 🎁 -----
const barraProg = (f) => `<div class="barra" style="height:8px;margin-top:5px"><div style="width:${Math.min(100, f * 100)}%;background:linear-gradient(90deg,#7a3fe8,#7ee6f2)"></div></div>`;
function abrirPremios() {
  abrirPainel('Prêmios', [['hoje', 'Hoje'], ['conq', 'Conquistas']], 'hoje', (corpo, pa) => (pa.aba === 'hoje' ? renderHoje(corpo) : renderConquistas(corpo)));
}
function renderHoje(corpo) {
  const d = conferirDia(), dia = (d.bau ? d.seq - 1 : d.seq) % 7 + 1, pronto = bauPronto(d), feitas = d.lista.filter((m) => m.prog >= m.obj.qtd).length;
  const c = el('div', `<div class="itnome">Baú do dia</div>
    <div class="peq">${d.bau ? 'Já aberto hoje. Amanhã tem outro, com um prêmio melhor!' : `Complete as 3 missões de hoje para abrir (${feitas} de 3).`}</div>
    <div class="semana">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<div class="${n < dia || (n === dia && d.bau) ? 'on' : n === dia ? 'hoje' : ''}">${n === 7 ? '👑' : n}</div>`).join('')}</div>
    <div class="peq">Prêmio do dia ${dia}: ${textoRecompensa(premioBau(dia, d.tier), true)}. Pular um dia volta para o dia 1.</div>`, 'cartao');
  const bs = el('div', '', 'botoes');
  bs.appendChild(botao(d.bau ? 'Aberto' : 'Abrir baú', abrirBauDoDia, false, !pronto));
  c.appendChild(bs); corpo.appendChild(c);
  for (const ms of d.lista) {
    const ok = ms.prog >= ms.obj.qtd;
    const l = el('div', `<div class="info"><b>${textoObjetivo(ms.obj)}</b> <span class="${ok ? 'ok' : 'falta'}">${ms.prog} / ${ms.obj.qtd}</span>${barraProg(ms.prog / ms.obj.qtd)}
      <div class="peq" style="margin-top:4px">${textoRecompensa(ms.rec, true)}</div></div>`, 'lin');
    l.appendChild(botao(ms.pego ? 'Recebido' : 'Receber', () => receberDiaria(ms), false, ms.pego || !ok));
    corpo.appendChild(l);
  }
  corpo.appendChild(el('div', 'As missões trocam à meia-noite.', 'peq'));
}
function renderConquistas(corpo) {
  const ordem = (c) => (P.conq[c.id] ? 2 : c.v() >= c.meta ? 0 : 1);
  corpo.appendChild(el('div', `<b>${Object.keys(P.conq).length} de ${CONQUISTAS.length} conquistas</b>`, 'cartao'));
  for (const c of CONQUISTAS.slice().sort((a, b) => ordem(a) - ordem(b))) {
    const v = Math.min(c.meta, c.v()), tem = !!P.conq[c.id];
    const l = el('div', `<div class="ic">${tem ? '🏅' : c.ic}</div><div class="info"><b>${c.nome}</b><div class="peq">${c.desc} · ${fmt(v)} / ${fmt(c.meta)}</div>
      ${tem ? '' : barraProg(v / c.meta)}<div class="peq" style="margin-top:4px">${textoRecompensa(c.rec, true)}</div></div>`, 'lin');
    if (tem) l.style.opacity = '.6';
    else if (v >= c.meta) l.appendChild(botao('Receber', () => receberConquista(c)));
    corpo.appendChild(l);
  }
}

// ---------------------------------------------------------------------
//  Código de backup: o personagem inteiro num texto para copiar
//  Formato: AURORA1.<z comprimido | n normal>.<verificação>.<base64>
// ---------------------------------------------------------------------
const CHAVE_ANTERIOR = 'ilha_aurora_save_anterior';
function somaVerificacao(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }
async function passarFluxo(bytes, Fluxo) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new Fluxo('deflate'))).arrayBuffer()); }
async function gerarCodigo(p) {
  let bytes = new TextEncoder().encode(JSON.stringify(limparSave(p))), modo = 'n';
  if (typeof CompressionStream === 'function') { bytes = await passarFluxo(bytes, CompressionStream); modo = 'z'; }
  let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
  const b64 = btoa(bin);
  return `AURORA1.${modo}.${somaVerificacao(b64)}.${b64}`;
}
async function lerCodigo(txt) {
  const m = String(txt).slice(0, 400000).replace(/\s+/g, '').match(/AURORA1\.([zn])\.([0-9a-z]+)\.([A-Za-z0-9+/]+=*)/);
  if (!m) throw new Error('Isso não parece um código da Ilha Aurora.');
  if (somaVerificacao(m[3]) !== m[2]) throw new Error('O código está incompleto. Copie o texto inteiro e tente de novo.');
  if (m[1] === 'z' && typeof DecompressionStream !== 'function') throw new Error('Atualize o Android System WebView na Play Store para usar este código.');
  try {
    let bytes = Uint8Array.from(atob(m[3]), (c) => c.charCodeAt(0));
    if (m[1] === 'z') bytes = await passarFluxo(bytes, DecompressionStream);
    return limparSave(JSON.parse(new TextDecoder().decode(bytes)));
  } catch (e) { throw new Error('Não consegui ler este código.'); }
}

// monta um save só com campos conhecidos e valores válidos (o código pode vir de qualquer lugar)
const temChave = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const limparNome = (n) => String(n == null ? '' : n).replace(/[<>&"'`]/g, '').slice(0, 14).trim() || 'Aventureiro';
function limparItem(i) {
  if (!i || !temChave(NOME_BASE, i.tipo) || !TIER_MAT[i.tier] || !RARIDADES[i.raridade]) return null;
  const n = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(+v) ? +v : a));
  const it = { id: ++proxIdItem, tipo: i.tipo, tier: +i.tier, raridade: +i.raridade, ilvl: 1, afixos: [] };
  if (i.trava) it.trava = 1;
  if (i.grau && it.tier === 14) it.grau = Math.round(n(i.grau, 1, GRAU_MAX));
  it.ilvl = Math.round(n(i.ilvl, 1, it.grau ? NV_GRAU(it.grau) + 14 : NV_MAX));
  for (const a of Array.isArray(i.afixos) ? i.afixos.slice(0, 8) : []) if (a && temChave(AFIXOS, a.k)) it.afixos.push({ k: a.k, t: Math.round(n(a.t, 0, 5)), v: n(a.v, 0, 1e9) });
  if (i.conjunto) { const slot = baseItem(it.tipo, it.tier).slot; it.conjunto = true; it.nomeProprio = CONJUNTO.pecas[slot].nome; }
  return it;
}
function limparMochila(l, max) {
  const r = [], por = (e, n) => { if (e.x) n.x = 1; r.push(n); };
  for (const e of Array.isArray(l) ? l : []) {
    if (r.length >= max || !e) continue;
    if (e.mat && temChave(MATERIAIS, e.mat) && e.qtd > 0) por(e, { mat: e.mat, qtd: Math.floor(Math.min(1e6, e.qtd)) });
    else if (e.item) { const it = limparItem(e.item); if (it) por(e, { item: it }); }
  }
  return r;
}
function limparSave(s) {
  if (!s || typeof s !== 'object' || !temChave(CLASSES, s.classe) || !s.hab) throw new Error('save inválido');
  const int = (v, a, b) => Math.floor(Math.max(a, Math.min(b, Number.isFinite(+v) ? +v : a)));
  const p = novoPersonagem(limparNome(s.nome), s.classe);
  p.ouro = int(s.ouro, 0, 1e12); p.ilhasLib = int(s.ilhasLib, 1, ILHAS.length); p.abismo = int(s.abismo, 0, 9999); p.pontos = int(s.pontos, 0, 9999);
  p.ilha = int(s.ilha, 0, 9999); if (p.ilha >= p.ilhasLib && !(ehAbismo(p.ilha) && andarDe(p.ilha) <= p.abismo)) p.ilha = 0;
  p.x = +s.x || 0; p.y = +s.y || 0; p.hp = Math.max(0, +s.hp || 0); p.relogio = +s.relogio || 60;
  for (const h in HABILIDADES) if (s.hab[h]) p.hab[h] = { nv: int(s.hab[h].nv, 1, NV_MAX), xp: int(s.hab[h].xp, 0, 1e9) };
  for (const a in ATRIBUTOS) p.atr[a] = int(s.atr && s.atr[a], 0, 9999);
  p.bauEsp = int(Math.round(int(s.bauEsp, BAU_INICIAL, BAU_MAX) / 10) * 10, BAU_INICIAL, BAU_MAX); p.bau = limparMochila(s.bau, p.bauEsp); for (const e of p.bau) delete e.x;
  p.passivas = limparPassivas(s.passivas, p.classe, p.hab.combate.nv);
  p.arvV = s.arvV === 2 ? 2 : 0;
  p.maestria = limparMaestria(s.maestria, p.hab.combate.nv - 1 - Object.keys(p.passivas).length);
  p.barra = limparBarra(s.barra, p.classe);
  { const l = Array.isArray(s.inv) ? s.inv.filter(Boolean) : []; p.inv = [...limparMochila(l.filter((e) => !e.x), MAX_INV), ...limparMochila(l.filter((e) => e.x), MAX_INV)]; }
  p.autoVenda = limparAutoVenda(s.autoVenda); p.equip = {};
  for (const slot of SLOTS) { const it = s.equip && limparItem(s.equip[slot]); if (it && baseItem(it.tipo, it.tier).slot === slot) p.equip[slot] = it; }
  for (const k in s.missoes || {}) if (NPCS[k] && s.missoes[k]) { // caçadas repetíveis são sorteadas de novo
    const e = s.missoes[k], i = int(e.i, 0, NPCS[k].missoes.length);
    p.missoes[k] = { i, prog: int(e.prog, 0, 1e6), aceita: !!e.aceita && i < NPCS[k].missoes.length };
  }
  for (const id in s.pets || {}) if (temChave(PETS, id) && s.pets[id]) p.pets[id] = { nv: int(s.pets[id].nv, 1, NV_MAX), xp: int(s.pets[id].xp, 0, 1e9) };
  p.petAtivo = temChave(p.pets, s.petAtivo) ? s.petAtivo : null;
  for (const k in STATS_BASE) p.stats[k] = int(s.stats && s.stats[k], 0, 1e9);
  for (const c of CONQUISTAS) if (s.conq && s.conq[c.id]) p.conq[c.id] = 1;
  const d = s.diario; // guarda o baú já aberto; as missões do dia só passam se forem válidas
  const objOk = (o) => o && ['matar', 'coletar', 'cozinhar', 'forjar', 'chefe'].includes(o.tipo) && (!o.mid || temChave(MONSTROS, o.mid)) && (o.tipo !== 'coletar' || temChave(MATERIAIS, o.item)) && o.qtd > 0;
  if (d && /^\d{4}-\d\d-\d\d$/.test(d.dia) && Array.isArray(d.lista) && d.lista.length === 3 && d.lista.every((m) => m && objOk(m.obj))) {
    const tier = int(d.tier, 1, ILHAS.length), nv = p.hab.combate.nv;
    p.diario = { dia: d.dia, bau: !!d.bau, seq: int(d.seq, 0, 1e5), tier, lista: d.lista.map((m) => {
      const obj = { tipo: m.obj.tipo, qtd: int(m.obj.qtd, 1, 999) }; if (m.obj.mid) obj.mid = m.obj.mid; if (m.obj.tipo === 'coletar') obj.item = m.obj.item;
      return { obj, prog: int(m.prog, 0, obj.qtd), pego: !!m.pego, rec: { ouro: 40 * tier * tier + 10 * nv, mats: { essencia: 1 + tier }, xp: { combate: 15 + Math.round(xpPara(nv) * 0.12) } } };
    }) };
  }
  p.atlas = limparAtlas(s.atlas, p.ilhasLib);
  p.tut = s.tut == null ? TUT_FIM : int(s.tut, 0, TUT_FIM);
  return p;
}

// troca o personagem do aparelho e guarda o que estava antes
function trocarPersonagem(novo) {
  if (P) salvar();
  const antes = localStorage.getItem(CHAVE_SAVE);
  P = null; rodando = false; // para não salvar por cima
  if (antes) localStorage.setItem(CHAVE_ANTERIOR, antes);
  localStorage.setItem(CHAVE_SAVE, JSON.stringify(novo));
  location.reload();
}
function blocoRecuperar() {
  const c = el('div', '<b>Recuperar personagem</b><div class="peq">Cole aqui o código que você guardou.</div>', 'cartao');
  const t = el('textarea'); t.rows = 3; t.placeholder = 'AURORA1...'; c.appendChild(t);
  const msg = el('div', '', 'peq'); msg.style.color = '#f87171'; c.appendChild(msg);
  const bs = el('div', '', 'botoes');
  bs.appendChild(botao('Recuperar', async () => {
    try {
      const p = await lerCodigo(t.value);
      if (carregarSave() && !confirm(`Trocar o personagem deste aparelho por ${p.nome} (${CLASSES[p.classe].nome}, nível ${p.hab.combate.nv})?`)) return;
      trocarPersonagem(p);
    } catch (e) { msg.textContent = e.message; }
  }));
  let ant = null; try { ant = JSON.parse(localStorage.getItem(CHAVE_ANTERIOR)); } catch (e) { /* nada guardado */ }
  if (ant && CLASSES[ant.classe]) bs.appendChild(botao(`Voltar para ${limparNome(ant.nome)}`, () => { if (confirm('Voltar para o personagem que estava antes neste aparelho?')) trocarPersonagem(ant); }, true));
  c.appendChild(bs);
  return c;
}
function blocoBackup() {
  const c = el('div', '<b>Código de backup</b><div class="peq">Guarde este código fora do celular (WhatsApp, e-mail, bloco de notas). Com ele você recupera o personagem em outro aparelho. Gere um novo de vez em quando.</div>', 'cartao');
  const t = el('textarea'); t.rows = 3; t.readOnly = true; t.value = 'Gerando...'; c.appendChild(t);
  const bs = el('div', '', 'botoes');
  const copiar = botao('Copiar código', () => {
    t.focus(); t.select(); t.setSelectionRange(0, t.value.length);
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* sem permissão */ }
    copiar.textContent = ok ? 'Copiado!' : 'Segure o texto para copiar';
  }, false, true);
  const enviar = temAndroid() && Android.compartilhar ? botao('Enviar', () => Android.compartilhar(t.value), true, true) : null;
  bs.appendChild(copiar); if (enviar) bs.appendChild(enviar);
  c.appendChild(bs);
  gerarCodigo(P).then((cod) => { t.value = cod; copiar.disabled = false; if (enviar) enviar.disabled = false; }, () => { t.value = 'Não consegui gerar o código.'; });
  return c;
}
