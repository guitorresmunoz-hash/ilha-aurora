'use strict';
// =====================================================================
//  Missões e NPCs: cada ilha tem um morador perto da doca com uma
//  sequência de missões. Depois da última, ele oferece caçadas repetíveis.
// =====================================================================

// Tipos de objetivo:
//  matar    { mid, qtd }  derrotar monstros (conta para quem ajudou no grupo)
//  coletar  { item, qtd } coletar com as habilidades (árvore, rocha, pesca)
//  entregar { item, qtd } ter o material na mochila; é retirado ao entregar
//  forjar   { qtd }       criar equipamentos na forja
//  cozinhar { qtd }       cozinhar peixes sem queimar
// Recompensas: ouro, xp { habilidade: qtd }, mats { id: qtd }, item (raridade mínima), pontos de atributo
const NPCS = [
  {
    nome: 'Vovô Tobias', ic: '🧓', titulo: 'Faroleiro', cor: '#2563eb', chapeu: '#1e3a8a', barba: true,
    saudacao: 'Ah, sangue novo na Alvorada! Este velho faroleiro tem serviço para você.',
    fim: 'Você salvou a Alvorada! Ainda aparecem bichos, se quiser ganhar uns trocados.',
    missoes: [
      { nome: 'Primeiros passos', fala: 'As gosmas estão sujando a trilha da doca. Dê um jeito em 5 delas.',
        obj: { tipo: 'matar', mid: 'gosma', qtd: 5 }, rec: { ouro: 30, mats: { peixeAssado: 3 } } },
      { nome: 'Lenha para o farol', fala: 'O farol precisa de fogo à noite. Traga 8 de madeira de carvalho.',
        obj: { tipo: 'entregar', item: 'madeira', qtd: 8 }, rec: { ouro: 40, xp: { lenhador: 60 } } },
      { nome: 'Mãos na bigorna', fala: 'Todo aventureiro deve saber forjar. Crie qualquer equipamento na 🔨 Forja.',
        obj: { tipo: 'forjar', qtd: 1 }, rec: { ouro: 50, mats: { essencia: 3 }, xp: { forja: 40 } } },
      { nome: 'Barriga cheia', fala: 'Ninguém luta de barriga vazia. Pesque e cozinhe 5 peixes na 🔥 Fogueira.',
        obj: { tipo: 'cozinhar', qtd: 5 }, rec: { mats: { pocao: 3 }, xp: { cozinha: 50 } } },
      { nome: 'Caranguejos ladrões', fala: 'Os caranguejos roubaram minhas redes! Derrote 8 deles.',
        obj: { tipo: 'matar', mid: 'caranguejo', qtd: 8 }, rec: { ouro: 80, item: 2 } },
      { nome: 'Uivos na mata', fala: 'Os lobos atacam quem passa pela trilha. Derrote 6 Lobos Cinzentos.',
        obj: { tipo: 'matar', mid: 'lobo', qtd: 6 }, rec: { ouro: 120, pontos: 1 } },
      { nome: 'O Rei da praia', fala: 'O Rei Casco-de-Ferro manda nos caranguejos. Derrote-o e o barco fica livre!',
        obj: { tipo: 'matar', mid: 'reiCarang', qtd: 1 }, rec: { ouro: 300, mats: { cristal: 1 }, pontos: 1 } },
    ],
  },
  {
    nome: 'Irmã Lume', ic: '🏮', titulo: 'Vigia da Bruma', cor: '#0e7490', chapeu: '#e0f2fe', capuz: true,
    saudacao: 'Shh... a névoa esconde coisas antigas. Fique perto da luz e me ajude.',
    fim: 'A bruma está mais calma graças a você. Volte quando quiser caçar.',
    missoes: [
      { nome: 'Ossos inquietos', fala: 'Os esqueletos saíram das criptas. Derrote 8 deles.',
        obj: { tipo: 'matar', mid: 'esqueleto', qtd: 8 }, rec: { ouro: 150, mats: { essencia: 3 } } },
      { nome: 'Ferro para as lanternas', fala: 'Preciso de 6 minérios de ferro para consertar as lanternas.',
        obj: { tipo: 'entregar', item: 'ferro', qtd: 6 }, rec: { ouro: 180, xp: { mineracao: 200 } } },
      { nome: 'Teias na trilha', fala: 'As Aranhas da Névoa fecharam a trilha. Derrote 8 delas.',
        obj: { tipo: 'matar', mid: 'aranha', qtd: 8 }, rec: { ouro: 200, item: 2 } },
      { nome: 'Jantar das vigias', fala: 'As vigias estão famintas. Traga 4 Trutas Grelhadas.',
        obj: { tipo: 'entregar', item: 'trutaGrelhada', qtd: 4 }, rec: { ouro: 160, mats: { pocao: 4 }, xp: { cozinha: 150 } } },
      { nome: 'Pedras que andam', fala: 'Os golens estão esmagando os santuários. Derrote 6 Golens de Pedra.',
        obj: { tipo: 'matar', mid: 'golem', qtd: 6 }, rec: { ouro: 250, pontos: 1 } },
      { nome: 'Armas para a vigília', fala: 'Forje 2 equipamentos para armar as vigias.',
        obj: { tipo: 'forjar', qtd: 2 }, rec: { ouro: 200, mats: { essencia: 5 }, xp: { forja: 200 } } },
      { nome: 'O olho da bruma', fala: 'A Sentinela da Bruma desperta no centro da ilha. Acabe com ela.',
        obj: { tipo: 'matar', mid: 'sentinela', qtd: 1 }, rec: { ouro: 700, mats: { cristal: 2 }, pontos: 1 } },
    ],
  },
  {
    nome: 'Mestra Brasa', ic: '⚒️', titulo: 'Ferreira do Vulcão', cor: '#b45309', chapeu: '#7f1d1d', bandana: true,
    saudacao: 'Calor demais pra você? Ha! Aqui só fica quem aguenta o fogo.',
    fim: 'Você domou a Ilha Ígnea. A forja do vulcão é sua também.',
    missoes: [
      { nome: 'Escamas quentes', fala: 'Preciso de escamas para a forja. Derrote 8 Salamandras.',
        obj: { tipo: 'matar', mid: 'salamandra', qtd: 8 }, rec: { ouro: 350, mats: { essencia: 4 } } },
      { nome: 'Vidro de vulcão', fala: 'Minere e traga 6 Obsidianas.',
        obj: { tipo: 'entregar', item: 'obsidiana', qtd: 6 }, rec: { ouro: 400, xp: { mineracao: 500 } } },
      { nome: 'Pestinhas de cinza', fala: 'Os Diabretes roubam meu carvão. Derrote 8 deles.',
        obj: { tipo: 'matar', mid: 'diabrete', qtd: 8 }, rec: { ouro: 450, item: 2 } },
      { nome: 'Prato flamejante', fala: 'Traga 4 Peixes-Lava Flambados. É o único tempero que eu sinto.',
        obj: { tipo: 'entregar', item: 'lavaFlambado', qtd: 4 }, rec: { ouro: 380, mats: { pocao: 5 }, xp: { cozinha: 400 } } },
      { nome: 'Pele de pedra', fala: 'Os Trolls Vulcânicos estão nas encostas. Derrote 6 deles.',
        obj: { tipo: 'matar', mid: 'troll', qtd: 6 }, rec: { ouro: 550, pontos: 1 } },
      { nome: 'A luz da Fenda', fala: 'Quando a Fenda Aurora se abrir, derrote o Guardião da Aurora (em qualquer ilha).',
        obj: { tipo: 'matar', mid: 'guardiao', qtd: 1 }, rec: { ouro: 500, mats: { cristal: 2, essencia: 5 } } },
      { nome: 'O coração do vulcão', fala: 'O Wyrm de Magma dorme na cratera. Derrote-o e entre para a história.',
        obj: { tipo: 'matar', mid: 'wyrm', qtd: 1 }, rec: { ouro: 1500, mats: { cristal: 3 }, item: 3, pontos: 2 } },
    ],
  },
  {
    nome: 'Sábia Helena', ic: '📖', titulo: 'Guardiã de Solara', cor: '#f0ead8', chapeu: '#d8a83a', capuz: true,
    saudacao: 'Bem-vindo a Solara, a última cidade do céu. Nossos guardiões viraram contra nós.',
    fim: 'Solara voltou a brilhar por sua causa. A cidade será sempre sua casa.',
    missoes: [
      { nome: 'Asas no céu', fala: 'As harpias atacam quem sai pelos portões. Derrote 8 delas.',
        obj: { tipo: 'matar', mid: 'harpia', qtd: 8 }, rec: { ouro: 700, mats: { essencia: 6 } } },
      { nome: 'Pedra do sol', fala: 'As luzes da cidade estão fracas. Traga 6 de Solarita.',
        obj: { tipo: 'entregar', item: 'solarita', qtd: 6 }, rec: { ouro: 800, xp: { mineracao: 1000 } } },
      { nome: 'Armaduras sem dono', fala: 'Os Cavaleiros Ocos ainda fazem a ronda, mas não reconhecem ninguém. Derrote 8.',
        obj: { tipo: 'matar', mid: 'cavaleiro', qtd: 8 }, rec: { ouro: 900, item: 2 } },
      { nome: 'Banquete na praça', fala: 'Vamos animar o povo! Traga 4 Dourados Reais.',
        obj: { tipo: 'entregar', item: 'douradoReal', qtd: 4 }, rec: { ouro: 800, mats: { pocao: 6 }, xp: { cozinha: 900 } } },
      { nome: 'Estátuas vivas', fala: 'Os Colossos de Mármore saíram dos pedestais. Derrote 6.',
        obj: { tipo: 'matar', mid: 'colosso', qtd: 6 }, rec: { ouro: 1100, pontos: 1 } },
      { nome: 'Aço de Solara', fala: 'Forje 3 equipamentos para a nova guarda.',
        obj: { tipo: 'forjar', qtd: 3 }, rec: { ouro: 900, mats: { essencia: 8, cristal: 1 }, xp: { forja: 1000 } } },
      { nome: 'O guardião caído', fala: 'O Serafim protegia a cidade antes de cair. Dê a ele o descanso que merece.',
        obj: { tipo: 'matar', mid: 'serafim', qtd: 1 }, rec: { ouro: 4000, mats: { cristal: 5 }, item: 3, pontos: 3 } },
    ],
  },
];
ILHAS_ALTAS.forEach((a, k) => NPCS.push(npcAlto(a, k)));
// moradores que só enfeitam a cidade
const MORADORES = [
  { nome: 'morador0', cor: '#3a7ac8', chapeu: '#1e3a8a', bandana: true },
  { nome: 'morador1', cor: '#c84a6a', chapeu: '#f0d8e0', capuz: true },
  { nome: 'morador2', cor: '#4a9a5a', chapeu: '#7a4e30', barba: true },
  { nome: 'morador3', cor: '#8a5ac8', chapeu: '#e8b04a', capuz: true },
];

// ---------------------------------------------------------------------
//  Estado salvo: P.missoes[ilha] = { i: missão atual, prog, aceita, caca }
// ---------------------------------------------------------------------
function estadoMissoes(idx) {
  if (!P.missoes) P.missoes = {};
  if (!P.missoes[idx]) P.missoes[idx] = { i: 0, prog: 0, aceita: false };
  return P.missoes[idx];
}
// a missão que está na vez nesta ilha (da sequência ou uma caçada repetível)
function missaoAtual(idx) {
  const e = estadoMissoes(idx), npc = NPCS[idx];
  if (e.i < npc.missoes.length) return npc.missoes[e.i];
  if (!e.caca) e.caca = novaCacada(idx);
  return e.caca;
}
function novaCacada(idx) {
  const def = ILHAS[idx], [mid] = escolher(def.monstros), m = MONSTROS[mid];
  const qtd = rndInt(10, 15);
  return {
    nome: `Caçada: ${m.nome}`, fala: `Os monstros voltaram a incomodar. Derrote ${qtd}× ${m.nome} e eu pago bem.`, repetivel: true,
    obj: { tipo: 'matar', mid, qtd },
    rec: { ouro: Math.round((m.ouro[0] + m.ouro[1]) / 2 * qtd * 1.5), mats: { essencia: 2 + def.tier }, xp: { combate: Math.round(m.xp * qtd * 0.5) } },
  };
}
function progressoObj(ms, e) {
  return ms.obj.tipo === 'entregar' ? Math.min(qtdMat(ms.obj.item), ms.obj.qtd) : Math.min(e.prog, ms.obj.qtd);
}
function missaoPronta(idx) {
  const e = estadoMissoes(idx), ms = missaoAtual(idx);
  return e.aceita && progressoObj(ms, e) >= ms.obj.qtd;
}
// marcador acima do NPC: '!' tem missão nova, '?' pronta para entregar, '…' em andamento
function marcadorNpc(idx) {
  const e = estadoMissoes(idx);
  if (!e.aceita) return '!';
  return missaoPronta(idx) ? '?' : '…';
}

function textoObjetivo(o) {
  if (o.tipo === 'matar' && !o.mid) return 'Derrotar monstros';
  if (o.tipo === 'chefe') return 'Derrotar um chefe';
  if (o.tipo === 'matar') return `Derrotar ${MONSTROS[o.mid].nome}`;
  if (o.tipo === 'coletar') return `Coletar ${MATERIAIS[o.item].nome}`;
  if (o.tipo === 'entregar') return `Entregar ${MATERIAIS[o.item].nome}`;
  if (o.tipo === 'forjar') return 'Forjar equipamentos';
  if (o.tipo === 'cozinhar') return 'Cozinhar peixes';
  return '';
}
// html: com os ícones em blocos, para os painéis
function textoRecompensa(r, html) {
  const l = [];
  if (r.ouro) l.push(`${fmt(r.ouro)} 🪙`);
  for (const id in r.mats || {}) l.push(`${r.mats[id]}× ${html ? icMat(id) + ' ' : ''}${MATERIAIS[id].nome}`);
  for (const h in r.xp || {}) l.push(`${fmt(r.xp[h])} XP de ${HABILIDADES[h].nome}`);
  if (r.item) l.push(`Equipamento ${RARIDADES[r.item].nome} ou melhor`);
  if (r.pontos) l.push(`${r.pontos} ponto${r.pontos > 1 ? 's' : ''} de atributo`);
  return l.join(' · ');
}

// chamado pelo jogo quando algo acontece (tipo do objetivo e o id do monstro/item)
function progressoMissao(tipo, id, qtd) {
  registrarFeito(tipo, id, qtd);
  if (!P || !P.missoes) return;
  for (const k in P.missoes) {
    const idx = +k, e = P.missoes[k];
    if (!e.aceita || !NPCS[idx]) continue;
    const ms = missaoAtual(idx), o = ms.obj;
    if (o.tipo !== tipo || (o.mid && o.mid !== id) || (o.tipo === 'coletar' && o.item !== id)) continue;
    if (e.prog >= o.qtd) continue;
    e.prog = Math.min(o.qtd, e.prog + (qtd || 1));
    if (e.prog >= o.qtd) {
      aviso(`📜 ${ms.nome}: completa!`, '#fde047');
      tocarSom('missao');
      log(`Missão completa! Volte para ${NPCS[idx].nome} ${ILHAS[idx].masc ? 'no' : 'na'} ${ILHAS[idx].nome}.`, '#fde047');
    }
  }
}

function aceitarMissao(idx) {
  const e = estadoMissoes(idx);
  e.aceita = true; e.prog = 0;
  const ms = missaoAtual(idx);
  log(`📜 Nova missão: ${ms.nome}.`, '#fde68a');
  salvar();
  if (painelAtual) redesenharPainel();
}
function entregarMissao(idx) {
  if (!missaoPronta(idx)) return;
  const e = estadoMissoes(idx), ms = missaoAtual(idx), r = ms.rec;
  const itensNovos = r.item ? 1 : 0, matsNovos = Object.keys(r.mats || {}).filter((id) => qtdMat(id) === 0).length;
  const libera = ms.obj.tipo === 'entregar' && qtdMat(ms.obj.item) === ms.obj.qtd ? 1 : 0;
  if (espacoLivre() + libera < itensNovos + matsNovos) { log('Libere espaço na mochila para receber a recompensa.', '#f87171'); return; }
  if (ms.obj.tipo === 'entregar') tirarMat(ms.obj.item, ms.obj.qtd);
  if (r.ouro) P.ouro += r.ouro;
  for (const id in r.mats || {}) addMat(id, r.mats[id]);
  for (const h in r.xp || {}) ganharXp(h, r.xp[h]);
  if (r.item) {
    const it = itemAleatorio(ILHAS[idx].tier, P.classe, r.item);
    if (addItem(it)) log(`Recompensa: ${nomeItem(it)} (${RARIDADES[it.raridade].nome})`, corItem(it));
  }
  if (r.pontos) P.pontos = (P.pontos || 0) + r.pontos;
  aviso(`🏅 ${ms.nome}`, '#fde047');
  log(`Missão concluída: ${ms.nome}. ${textoRecompensa(r)}`, '#fde047');
  efeitoNivel();
  if (ms.repetivel) e.caca = null; else e.i++;
  e.aceita = false; e.prog = 0;
  recalcular();
  salvar();
  if (painelAtual) redesenharPainel();
}

// ---------------------------------------------------------------------
//  Painel do NPC e diário
// ---------------------------------------------------------------------
function abrirNpc() {
  const idx = ilha.idx, npc = NPCS[idx];
  abrirPainel(`${npc.ic} ${npc.nome}`, [['missao', 'Missão'], ['diario', 'Diário']], 'missao', (corpo, pa) => {
    if (pa.aba === 'diario') { renderDiario(corpo); return; }
    const e = estadoMissoes(idx), ms = missaoAtual(idx), fezTodas = e.i >= npc.missoes.length;
    corpo.appendChild(el('div', `<div class="peq">${npc.titulo} · ${ILHAS[idx].nome}</div>
      <div style="margin-top:6px;font-style:italic">“${e.i === 0 && !e.aceita ? npc.saudacao : fezTodas ? npc.fim : ms.fala}”</div>`, 'cartao'));
    const pronta = missaoPronta(idx), prog = progressoObj(ms, e);
    const etapa = ms.repetivel ? 'Repetível' : `Missão ${e.i + 1} de ${npc.missoes.length}`;
    const c = el('div', `<div class="peq">${etapa}</div><div class="itnome">📜 ${ms.nome}</div>
      ${e.aceita || ms.repetivel ? '' : `<div style="margin:6px 0">${ms.fala}</div>`}
      <div style="margin-top:6px">${textoObjetivo(ms.obj)}: <span class="${prog >= ms.obj.qtd ? 'ok' : 'falta'}">${e.aceita ? prog : 0} / ${ms.obj.qtd}</span></div>
      <div class="peq" style="margin-top:6px">Recompensa: ${textoRecompensa(ms.rec, true)}</div>`, 'cartao');
    const bt = el('div', undefined, 'botoes');
    if (!e.aceita) bt.appendChild(botao('Aceitar missão', () => aceitarMissao(idx)));
    else bt.appendChild(botao(pronta ? 'Entregar' : 'Em andamento...', () => entregarMissao(idx), false, !pronta));
    c.appendChild(bt);
    corpo.appendChild(c);
    if (e.aceita && ms.obj.tipo === 'entregar' && !pronta) corpo.appendChild(el('div', '<div class="peq">O material fica na sua mochila até você entregar.</div>', 'cartao'));
  });
}
function renderDiario(corpo) {
  ILHAS.forEach((def, idx) => {
    if (idx > P.ilhasLib) return; // mostra só até a próxima ilha fechada
    const npc = NPCS[idx], e = estadoMissoes(idx), total = npc.missoes.length;
    const lib = idx < P.ilhasLib;
    let html = `<div class="itnome">${def.nome}</div><div class="peq">${npc.nome}, ${npc.titulo.toLowerCase()} · ${Math.min(e.i, total)} de ${total} missões</div>`;
    if (!lib) html += '<div class="peq" style="margin-top:6px">🔒 Derrote o chefe da ilha anterior para chegar aqui.</div>';
    else {
      const ms = missaoAtual(idx);
      if (e.aceita) html += `<div style="margin-top:6px">📜 ${ms.nome}: ${textoObjetivo(ms.obj)} <span class="${missaoPronta(idx) ? 'ok' : 'falta'}">${progressoObj(ms, e)} / ${ms.obj.qtd}</span></div>`;
      else html += `<div class="peq" style="margin-top:6px">❗ ${npc.nome} tem uma missão para você.</div>`;
    }
    corpo.appendChild(el('div', html, 'cartao'));
  });
  if (P.abismo > 0) corpo.appendChild(el('div', `<div class="itnome">🌀 Abismo da Aurora</div><div class="peq">Andar mais alto liberado: ${P.abismo}. Entre pelo barco de qualquer ilha.</div>`, 'cartao'));
}
// linha do HUD com a missão aceita da ilha atual
function textoMissaoHud() {
  if (P && ilha && ilha.def.atlas) { const v = viagemAqui(); return v && v.venceu ? '🗺️ Ilha vencida! Use o portal ao lado do chefe' : `🗺️ Vença o chefe, ${MONSTROS[ilha.def.chefe].nome}. Você só tem uma vida`; }
  if (!P || !ilha || !NPCS[ilha.idx]) return '';
  const e = estadoMissoes(ilha.idx);
  if (!e.aceita) return '';
  const ms = missaoAtual(ilha.idx), prog = progressoObj(ms, e);
  return prog >= ms.obj.qtd ? `📜 ${ms.nome}: volte para ${NPCS[ilha.idx].nome}` : `📜 ${ms.nome}: ${prog}/${ms.obj.qtd}`;
}

// ---------------------------------------------------------------------
//  Desenho do NPC (parado perto da doca)
// ---------------------------------------------------------------------
function desenharNpc(pr, tr) {
  const npc = NPCS[ilha.idx];
  if (!npc) return;
  const p = iso(pr.x + 0.5, pr.y + 0.5), t = tr / 1000;
  sombra(p.x, p.y, 13);
  porVox(spriteNpc(npc, (t % 4.3) < 0.12), p.x, p.y, 1, 1 + Math.sin(t * 2) * 0.01);
  rotulo(`${npc.ic} ${npc.nome}`, p.x, p.y - 66);
  // marcador de missão
  const mk = marcadorNpc(ilha.idx);
  const y = p.y - 86 + Math.sin(t * 3) * 3;
  ctx.font = `400 36px ${FONTE}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0b1430'; ctx.lineWidth = 5; ctx.strokeText(mk, p.x, y);
  ctx.fillStyle = mk === '…' ? '#cbd5e1' : '#fde047'; ctx.fillText(mk, p.x, y);
}
