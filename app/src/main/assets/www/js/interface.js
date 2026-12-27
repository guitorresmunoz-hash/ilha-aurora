'use strict';
// =====================================================================
//  Interface: HUD, mensagens, painéis (mochila, forja, mercador, barco)
// =====================================================================

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.floor(n).toLocaleString('pt-BR');

// ----- mensagens -----
function log(txt, cor) {
  const el = document.createElement('div');
  el.textContent = txt; el.style.color = cor || '#e2e8f0'; trocarMoedas(el);
  const box = $('log');
  box.appendChild(el);
  while (box.children.length > 5) box.removeChild(box.firstChild);
  setTimeout(() => { el.style.opacity = '0'; }, 6000);
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 7200);
}
let avisoTimer = null;
function aviso(txt, cor, icone) { // icone: <img> opcional, de voxel_itens.js
  const a = $('aviso');
  a.textContent = txt; if (icone) a.insertAdjacentHTML('afterbegin', icone + '<br>'); a.style.color = cor || '#fff'; a.style.opacity = '1';
  clearTimeout(avisoTimer);
  avisoTimer = setTimeout(() => { a.style.opacity = '0'; }, 2200);
}

// ----- HUD -----
function atualizarHUD() {
  const c = P.hab.combate;
  $('nivelHud').innerHTML = `<span style="font-size:11px">NV</span><b style="font-size:20px;font-weight:400">${c.nv}</b>`;
  $('hpBar').style.width = Math.max(0, (P.hp / ATR.vidaMax) * 100) + '%';
  $('hpTxt').textContent = `${Math.max(0, Math.ceil(P.hp))} / ${ATR.vidaMax}`;
  $('xpBar').style.width = (c.xp / xpPara(c.nv)) * 100 + '%';
  $('ouroTxt').textContent = fmt(P.ouro);
  $('ilhaHud').textContent = `${eNoite() ? '🌙' : '☀️'} ${ilha.def.nome} · ${ilha.def.grau ? 'Grau ' + ilha.def.grau : 'Nv ' + ilha.def.nivel}`;
  $('btAuto').classList.toggle('on', !!P.auto);
  $('autoHud').textContent = P.auto ? `🤖 Auto: ${textoAuto()}${P.autoMsg && !P.alvo ? ' · ' + P.autoMsg : ''}` : '';
  const pts = P.pontos + pontosPassiva();
  $('ptsBadge').style.display = pts > 0 ? 'flex' : 'none';
  $('ptsBadge').textContent = pts;
  const nr = rede.modo && rede.status === 'ok' ? qtdJogadores() : 0;
  $('redeBadge').style.display = nr ? 'flex' : 'none';
  $('redeBadge').textContent = nr;
  $('petBadge').style.display = Object.keys(P.pets).length ? 'none' : 'flex';
  $('btChat').style.display = nr ? 'block' : 'none';
  $('missaoHud').textContent = textoMissaoHud();
  const restam = textoRestantes();
  $('restamHud').style.display = restam ? 'block' : 'none';
  $('restamHud').textContent = restam;
  $('eventoHud').textContent = evento ? `✨ Fenda Aurora: ${Math.ceil(evento.fim - tempoIlha)}s` : '';
  const m = P.alvo && P.alvo.m;
  if (m && !m.morto) {
    $('alvoHud').style.display = 'block';
    $('alvoNome').textContent = `${m.d.nome} · Nv ${m.d.nv}`;
    $('alvoBar').style.width = (m.hp / m.hpMax) * 100 + '%';
  } else $('alvoHud').style.display = 'none';
  const cura = [...COMIDAS, 'pocao'].reduce((s, id) => s + qtdMat(id), 0);
  $('curaQtd').textContent = cura;
  atualizarBarraHab();
}

// ----- painel genérico -----
let painelAtual = null;
const ICONE_PAINEL = { Mochila: 'mochila', 'Baú': 'bau', Forja: 'forja', Mercador: 'mercador', Fogueira: 'fogueira', 'Prêmios': 'presente' };
function abrirPainel(titulo, abas, abaInicial, render) {
  painelAtual = { titulo, abas, aba: abaInicial, render };
  $('painelTitulo').textContent = titulo;
  if (ICONE_PAINEL[titulo]) $('painelTitulo').insertAdjacentHTML('afterbegin', icFixo(ICONE_PAINEL[titulo]));
  $('painel').classList.add('ativa');
  soltarDirecional();
  if (!rede.modo) rodando = false; // em grupo o mundo não pode parar
  salvar();
  redesenharPainel();
}
function redesenharPainel() {
  const pa = painelAtual;
  const ab = $('painelAbas');
  ab.innerHTML = '';
  ab.style.display = pa.abas.length > 1 ? 'flex' : 'none';
  for (const [id, nome] of pa.abas) {
    const b = document.createElement('button');
    b.textContent = nome; if (id === pa.aba) b.className = 'on';
    b.onclick = () => { pa.aba = id; pa.sel = null; redesenharPainel(); };
    ab.appendChild(b);
  }
  const corpo = $('painelCorpo');
  const rolagem = corpo.scrollTop;
  corpo.innerHTML = '';
  pa.render(corpo, pa);
  corpo.querySelectorAll('.slot, .lin .ic').forEach(pixelarIcone);
  trocarMoedas(corpo);
  corpo.scrollTop = rolagem;
}
function fecharPainel() {
  $('painel').classList.remove('ativa');
  painelAtual = null;
  rodando = true;
  recalcular();
  salvar();
}
$('btFechar').onclick = fecharPainel;

// troca o emoji de um elemento por uma versão em pixel art
const cacheIcone = {};
function iconePixel(txt) {
  if (cacheIcone[txt]) return cacheIcone[txt];
  const n = 22, a = document.createElement('canvas'), g = a.getContext('2d', { willReadFrequently: true });
  a.width = a.height = n; g.font = '18px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, n / 2, n / 2 + 1);
  const im = g.getImageData(0, 0, n, n), d = im.data, op = (x, y) => x >= 0 && y >= 0 && x < n && y < n && d[(y * n + x) * 4 + 3] > 110;
  const o = new Uint8ClampedArray(d.length);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = (y * n + x) * 4;
    if (op(x, y)) { for (let c = 0; c < 3; c++) o[k + c] = Math.round(d[k + c] / 28) * 28; o[k + 3] = 255; }
    else if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1)) { o[k] = 8; o[k + 1] = 12; o[k + 2] = 36; o[k + 3] = 255; } // contorno
  }
  im.data.set(o); g.putImageData(im, 0, 0);
  return (cacheIcone[txt] = a.toDataURL());
}
function pixelarIcone(e) {
  const no = [...e.childNodes].find((x) => x.nodeType === 3 && x.textContent.trim());
  if (!no || no.textContent.trim() === '·') return;
  const img = document.createElement('img'); img.className = 'icPx'; img.alt = no.textContent.trim(); img.src = iconePixel(img.alt);
  no.replaceWith(img);
}

function el(tag, html, cls) { const e = document.createElement(tag); if (html !== undefined) e.innerHTML = html; if (cls) e.className = cls; return e; }
function botao(txt, fn, sec, desab) { const b = el('button', txt); if (sec) b.className = 'sec'; b.onclick = fn; if (desab) b.disabled = true; return b; }

// ---------------------------------------------------------------------
//  Mochila e equipamento
// ---------------------------------------------------------------------
function abrirMochila() {
  abrirPainel('Mochila', [['itens', 'Itens'], ...(temAbaExtra() || naAba(1).length ? [['extra', 'Extra']] : []), ['equip', 'Equipado'], ['venda', 'Auto venda']], 'itens', renderMochila);
}
// um espaço da grade; e = { mat, qtd } ou { item }, ou nada para um espaço vazio
function slotItem(e, sel, aoTocar) {
  const s = el('div', '', 'slot' + (e ? '' : ' vazio') + (sel ? ' sel' : ''));
  if (!e) return s;
  if (e.mat) s.innerHTML = `${icMat(e.mat)}<small>${e.qtd > 99999 ? fmt(e.qtd / 1000) + 'k' : e.qtd}</small>`;
  else { s.innerHTML = `${icItem(e.item)}<i class="tr">${e.item.grau ? 'G' + e.item.grau : 'T' + e.item.tier}</i>`; s.classList.add('r' + e.item.raridade); if (e.item.trava) s.insertAdjacentHTML('beforeend', '<i class="cad">🔒</i>'); }
  s.onclick = aoTocar;
  return s;
}
// grade com os espaços ocupados e os vazios até o limite
function gradeItens(lista, max, sel, aoTocar) {
  const g = el('div', '', 'grade');
  for (let i = 0; i < Math.max(max, lista.length); i++) g.appendChild(slotItem(lista[i], sel != null && sel === i, () => aoTocar(i)));
  return g;
}
const contagem = (nome, n, max) => `<div class="conta"><b>${nome}</b><span class="${n >= max ? 'falta' : ''}">${n} / ${max}</span></div>`;
// topo dos cartões de item: ícone grande, nome e detalhes
function cabecalho(icone, nome, cor, detalhe, rar) {
  return `<div class="itCab"><div class="slot${rar == null ? '' : ' r' + rar}">${icone}</div><div><div class="itnome" style="color:${cor}">${nome}</div><div class="peq">${detalhe}</div></div></div>`;
}
const cabecalhoMat = (id, qtd) => cabecalho(icMat(id), `${MATERIAIS[id].nome} ×${fmt(qtd)}`, '#f2f5ff', `${MATERIAIS[id].desc ? MATERIAIS[id].desc + '<br>' : ''}Valor: ${MATERIAIS[id].valor} 🪙 cada`);

function renderMochila(corpo, pa) {
  if (pa.aba === 'venda') renderAutoVenda(corpo);
  else if (pa.aba === 'itens' || pa.aba === 'extra') {
    const lista = naAba(pa.aba === 'extra'); // pa.sel é a posição em P.inv
    corpo.appendChild(el('div', contagem('Espaços', lista.length, MAX_INV)));
    corpo.appendChild(gradeItens(lista, MAX_INV, pa.sel == null ? null : lista.indexOf(P.inv[pa.sel]), (i) => { const k = P.inv.indexOf(lista[i]); pa.sel = pa.sel === k ? null : k; redesenharPainel(); }));
    if (pa.sel != null && P.inv[pa.sel]) corpo.appendChild(cartaoInv(pa.sel, pa));
  } else {
    // o personagem no meio, com as peças em volta
    const b = el('div', '', 'boneco'), lado = (slots) => {
      const c = el('div', '', 'coluna');
      for (const slot of slots) {
        const it = P.equip[slot], q = el('div', '', 'encaixe');
        const s = slotItem(it && { item: it }, pa.selEq === slot, () => { pa.selEq = pa.selEq === slot ? null : slot; redesenharPainel(); });
        if (!it) s.innerHTML = icTipo(slot === 'arma' ? CLASSES[P.classe].arma : slot, 2); // sombra da peça que falta
        q.appendChild(s); q.appendChild(el('span', NOME_SLOT[slot])); c.appendChild(q);
      }
      return c;
    };
    b.appendChild(lado(['elmo', 'peito', 'luvas', 'botas']));
    b.appendChild(retratoJogador());
    b.appendChild(lado(['arma', 'amuleto', 'anel']));
    corpo.appendChild(b);
    const it = pa.selEq && P.equip[pa.selEq];
    if (it) {
      const c = el('div', htmlItem(it), 'cartao r' + it.raridade), bs = el('div', '', 'botoes');
      bs.appendChild(botao('Desequipar', () => {
        if (espacoLivre() <= 0) { log('Mochila cheia!', '#f87171'); return; }
        porNaMochila({ item: it }); delete P.equip[pa.selEq]; recalcular(); pa.selEq = null; redesenharPainel();
      }, true));
      c.appendChild(bs); corpo.appendChild(c);
    }
    corpo.appendChild(el('div', resumoAtributos(), 'cartao'));
  }
}
// o personagem, com o equipamento atual, em cima de um bloco de grama
function retratoJogador() {
  const eq = visualEquip(), c = el('div', '', 'retrato');
  const chao = assarVox(new Vox(34, 12).b(-13, -13, 0, 26, 26, 5, '#8a5f56', 0.12).b(-13, -13, 5, 26, 26, 3, '#5fb544', 0.16), 1.5, 4);
  const eu = comBorda(assarVox(modeloJogador(P.classe, 0, false, false, eq).gira(P.classe === 'mago' ? 1 : 0), 1.5, 4));
  c.appendChild(telaVox(150, 190, (poe) => { poe(chao, 75, 165, 1.8); poe(eu, 75, 140, 1.8); }));
  c.appendChild(el('div', `<b>${P.nome}</b><span>${CLASSES[P.classe].nome} · Nv ${P.hab.combate.nv}</span>`));
  return c;
}
function cartaoInv(i, pa) {
  const e = P.inv[i];
  const c = el('div', '', 'cartao preso' + (e.item ? ' r' + e.item.raridade : ''));
  const bs = el('div', '', 'botoes');
  if (e.mat) {
    const m = MATERIAIS[e.mat];
    c.innerHTML = cabecalhoMat(e.mat, e.qtd);
    if (m.cura || m.curaPct) bs.appendChild(botao('Comer / usar', () => { comer(e.mat); if (P.inv[i] !== e) pa.sel = null; redesenharPainel(); }));
  } else {
    const it = e.item, b = baseItem(it.tipo, it.tier), atual = P.equip[b.slot];
    c.innerHTML = htmlItem(it, atual ? `<span class="icTxt">${icItem(atual)}</span> <span style="color:${corItem(atual)}">${nomeItem(atual)}</span>` : 'nada');
    const pode = P.hab.combate.nv >= b.nivelReq && (b.slot !== 'arma' || it.tipo === CLASSES[P.classe].arma);
    bs.appendChild(botao(pode ? 'Equipar' : (b.slot === 'arma' && it.tipo !== CLASSES[P.classe].arma ? 'Outra classe' : `Requer Nv ${b.nivelReq}`), () => {
      P.inv.splice(i, 1);
      if (atual) porNaMochila({ item: atual });
      P.equip[b.slot] = it; recalcular(); pa.sel = null; redesenharPainel();
    }, false, !pode));
    bs.appendChild(botao(it.trava ? '🔓 Desproteger' : '🔒 Proteger', () => { if (it.trava) delete it.trava; else it.trava = 1; salvar(); redesenharPainel(); }, true));
  }
  if (!(e.item && e.item.trava)) bs.appendChild(botao(`Vender${e.mat && e.qtd > 1 ? ' tudo' : ''} · ${fmt(valorEntrada(e))} 🪙`, () => {
    const nome = e.mat ? MATERIAIS[e.mat].nome : nomeItem(e.item), v = valorEntrada(e);
    if ((e.mat || e.item.raridade >= 3) && !confirm(`Vender ${nome}${e.mat ? ` ×${fmt(e.qtd)}` : ''} por ${fmt(v)} de ouro?`)) return;
    venderEntrada(e); tocarSom('moeda'); log(`Vendeu ${nome} por ${fmt(v)} 🪙.`, '#fbbf24'); salvar(); pa.sel = null; redesenharPainel();
  }, true));
  if (e.x || temAbaExtra()) bs.appendChild(botao(e.x ? 'Mover para Itens' : 'Mover para Extra', () => { if (mudarDeAba(e)) { pa.sel = null; salvar(); } redesenharPainel(); }, true));
  if (!(e.item && e.item.trava)) bs.appendChild(botao('Jogar fora', () => { P.inv.splice(i, 1); pa.sel = null; redesenharPainel(); }, true));
  c.appendChild(bs);
  return c;
}
function resumoAtributos() {
  const a = ATR;
  return `<b>Atributos</b>
  <div>⚔️ Dano: ${a.dano.toFixed(1).replace('.', ',')} · ⏱️ ${(1 / a.intervalo).toFixed(2).replace('.', ',')} ataques/s</div>
  <div>❤️ Vida: ${a.vidaMax} · 🛡️ Defesa: ${a.defesa} · 🧱 Redução de dano: ${((1 - (1 - a.redForca / 100) * (1 - a.reduz / 100)) * 100).toFixed(1).replace('.', ',')}%</div>
  <div>🎯 Crítico: ${a.crit}% · 🌿 Regeneração: ${a.regen.toFixed(1).replace('.', ',')}/s</div>
  <div>👢 Velocidade: ${Math.round((a.velMov / 3.3 - 1) * 100)}% · ⛏️ Coleta: +${Math.round((a.coleta - 1) * 100)}% · 📈 XP: +${a.xpPct}%</div>
  ${a.pecasConj ? `<div style="color:#4ade80">${CONJUNTO.nome}: ${a.pecasConj}/7 peças</div>` : ''}`;
}

// ---------------------------------------------------------------------
//  Personagem e habilidades
// ---------------------------------------------------------------------
function abrirPersonagem() {
  abrirPainel(P.nome, [['atr', 'Atributos'], ['pas', 'Passivas'], ['hab', 'Habilidades'], ['opc', 'Opções']], P.pontos > 0 || !pontosPassiva() ? 'atr' : 'pas', (corpo, pa) => {
    if (pa.aba === 'pas') { renderPassivas(corpo, pa); return; }
    if (pa.aba === 'atr') {
      corpo.appendChild(el('div', `<b>${CLASSES[P.classe].ic} ${CLASSES[P.classe].nome}</b> · atributo principal: <b>${ATRIBUTOS[ATRIB_CLASSE[P.classe]].nome}</b>
        <div style="margin-top:6px;font-size:16px">Pontos para distribuir: <b style="color:#fde047">${P.pontos || 0}</b></div>
        <div class="peq">Você ganha 1 ponto a cada nível em qualquer habilidade.</div>`, 'cartao'));
      for (const k in ATRIBUTOS) {
        const d = ATRIBUTOS[k];
        const l = el('div', `<div class="ic">${d.ic}</div><div class="info"><b>${d.nome}</b> <span class="peq">${d.sigla}</span>
          <span style="float:right;font-size:18px;font-weight:800">${P.atr[k]}</span><div class="peq">${d.desc}</div></div>`, 'lin');
        if (k === ATRIB_CLASSE[P.classe]) l.style.border = '1px solid #8a4dff88';
        const mais = botao('+', () => { if (P.pontos > 0) { P.pontos--; P.atr[k]++; recalcular(); redesenharPainel(); } }, false, !(P.pontos > 0));
        mais.style.padding = '8px 14px'; mais.style.fontSize = '18px';
        l.appendChild(mais);
        corpo.appendChild(l);
      }
      corpo.appendChild(el('div', resumoAtributos(), 'cartao'));
      const gastos = Object.values(P.atr).reduce((a, b) => a + b, 0), custo = 50 + gastos * 10;
      if (gastos) {
        const bs = el('div', '', 'botoes');
        bs.appendChild(botao(`Redistribuir pontos (${custo} 🪙)`, () => {
          if (P.ouro < custo) { log('Ouro insuficiente.', '#f87171'); return; }
          if (!confirm(`Devolver todos os ${gastos} pontos por ${custo} de ouro?`)) return;
          P.ouro -= custo; P.pontos += gastos; for (const k in P.atr) P.atr[k] = 0; recalcular(); redesenharPainel();
        }, true));
        corpo.appendChild(bs);
      }
    } else if (pa.aba === 'hab') {
      renderHabilidadesClasse(corpo, pa);
      let total = 0;
      for (const h in HABILIDADES) {
        const d = P.hab[h], pct = (d.xp / xpPara(d.nv)) * 100;
        total += d.nv;
        const l = el('div', `<div class="ic">${HABILIDADES[h].ic}</div><div class="info"><b>${HABILIDADES[h].nome}</b> · Nv ${d.nv}
          <div class="barra" style="height:8px;margin-top:4px"><div style="width:${pct}%;background:#7a3fe8"></div></div>
          <div class="peq">${fmt(d.xp)} / ${fmt(xpPara(d.nv))} XP · ${HABILIDADES[h].desc}</div></div>`, 'lin');
        corpo.appendChild(l);
      }
      corpo.appendChild(el('div', `<b>Nível total: ${total}</b>`, 'cartao'));
      corpo.appendChild(el('div', `<b>Dicas</b><div class="peq">Toque no chão para andar, num monstro para atacar e numa árvore, rocha ou cardume para coletar.
        Peixes precisam ser cozidos na 🔥 fogueira. Na 🔨 Forja você cria e reforja equipamentos, e o ⛵ Barco leva para outras ilhas depois de vencer o chefe.
        De tempos em tempos abre uma ✨ Fenda Aurora com cristais e um Guardião que solta peças do ${CONJUNTO.nome}. Quando elas ficarem fracas, suba o tier delas e sorteie adicionais em 🔨 Forja, Reforjar.</div>`, 'cartao'));
    } else {
      corpo.appendChild(el('div', '<div class="peq">O progresso é salvo automaticamente neste aparelho.</div>', 'cartao'));
      corpo.appendChild(blocoControles());
      corpo.appendChild(blocoBackup());
      corpo.appendChild(blocoRecuperar());
      const bs = el('div', '', 'botoes');
      bs.appendChild(botao('Apagar personagem e recomeçar', () => {
        if (confirm('Apagar este personagem? Isso não pode ser desfeito.')) { localStorage.removeItem(CHAVE_SAVE); location.reload(); }
      }, true));
      corpo.appendChild(bs);
    }
  });
}

// ---------------------------------------------------------------------
//  Prédios
// ---------------------------------------------------------------------
function abrirPredio(tipo) {
  if (tipo === 'forja') abrirForja();
  else if (tipo === 'mercador') abrirMercador();
  else if (tipo === 'barco' || tipo === 'portal') abrirBarco();
  else if (tipo === 'fogueira') abrirCozinha();
  else if (tipo === 'npc') abrirNpc();
  else if (tipo === 'bau') abrirBau();
}

// ----- Cozinha (fogueira) -----
function chanceQueimar(rec) { return Math.max(0.03, 0.3 - (P.hab.cozinha.nv - rec.nv) * 0.03); }
function abrirCozinha() {
  abrirPainel('Fogueira', [['coz', 'Cozinhar']], 'coz', (corpo) => {
    corpo.appendChild(el('div', `Cozinha nível ${P.hab.cozinha.nv}. Quanto maior o nível, menor a chance de queimar.`, 'peq'));
    // só o que você tem na mochila e as receitas perto do seu nível, da mais nova para a mais antiga
    const abertas = COZINHA.filter((r) => r.nv <= P.hab.cozinha.nv).length;
    for (const rec of COZINHA.filter((r, i) => qtdMat(r.cru) || Math.abs(i - abertas + 0.5) < 3).reverse()) {
      const cru = MATERIAIS[rec.cru], pr = MATERIAIS[rec.pronto], tem = qtdMat(rec.cru), pode = P.hab.cozinha.nv >= rec.nv;
      const l = el('div', `<div class="ic">${icMat(rec.pronto)}</div><div class="info"><b>${pr.nome}</b> <span class="peq">Nv ${rec.nv}</span>
        <div style="font-size:13px">${icMat(rec.cru)} ${cru.nome}: <span class="${tem ? 'ok' : 'falta'}">${tem}</span> · ${pr.desc}</div>
        <div class="peq">${pode ? `Chance de queimar: ${Math.round(chanceQueimar(rec) * 100)}%` : `Requer Cozinha nível ${rec.nv}`}</div></div>`, 'lin');
      const b1 = botao('×1', () => cozinhar(rec, 1), false, !pode || !tem);
      const bT = botao('Tudo', () => cozinhar(rec, tem), true, !pode || !tem);
      const box = el('div'); box.style.display = 'flex'; box.style.flexDirection = 'column'; box.style.gap = '4px';
      box.appendChild(b1); box.appendChild(bT); l.appendChild(box);
      corpo.appendChild(l);
    }
    corpo.appendChild(el('div', '<div class="peq">Pesque nos cardumes perto da costa e traga os peixes para cá. Comida cozida recupera vida (botão 🧪).</div>', 'cartao'));
  });
}
function cozinhar(rec, qtd) {
  let ok = 0, queimou = 0;
  for (let i = 0; i < qtd; i++) {
    if (!tirarMat(rec.cru, 1)) break;
    if (Math.random() < chanceQueimar(rec)) { addMat('queimado', 1); queimou++; ganharXp('cozinha', Math.round(rec.xp * 0.3)); }
    else { addMat(rec.pronto, 1); ok++; ganharXp('cozinha', rec.xp); progressoMissao('cozinhar'); }
  }
  tocarSom('fogo');
  log(`Cozinhou ${ok} ${MATERIAIS[rec.pronto].nome}${queimou ? `, queimou ${queimou}` : ''}.`, '#fdba74');
  redesenharPainel();
}

// ----- Forja -----
function abrirForja() {
  abrirPainel('Forja', [['criar', 'Criar'], ['reforjar', 'Reforjar']], 'criar', renderForja);
}
function renderForja(corpo, pa) {
  const nvF = P.hab.forja.nv;
  if (pa.aba === 'criar') {
    const ch = chancesCriar(nvForjaAtual(), P.atr.destreza);
    corpo.appendChild(el('div', `Forja nível ${nvF} · Destreza ${P.atr.destreza} (forja ${Math.round((ATR.forjaVel - 1) * 100)}% mais rápida). Chance ao criar: <span style="color:#60a5fa">Incomum ${(ch.incomum * 100).toFixed(0)}%</span> · <span style="color:#facc15">Raro ${(ch.raro * 100).toFixed(1)}%</span> · <span style="color:#c084fc">Épico ${(ch.epico * 100).toFixed(1)}%</span>`, 'peq'));
    // um tier por vez; começa no melhor que dá para equipar
    const tiers = Object.keys(TIER_MAT).map(Number).filter((t) => t <= P.ilhasLib);
    if (!pa.tierF) pa.tierF = tierMaxForja();
    const bt = el('div', '', 'botoes'); bt.style.flexWrap = 'wrap';
    for (const t of tiers) { const b = botao(`T${t}`, () => { pa.tierF = t; redesenharPainel(); }, t !== pa.tierF); b.style.cssText = 'flex:0 0 auto;padding:8px 12px'; bt.appendChild(b); }
    if (tiers.length > 1) corpo.appendChild(bt);
    for (const t of [pa.tierF]) {
      corpo.appendChild(el('h3', `Tier ${t} ${NOME_TIER[t]}`, ''));
      const tipos = [CLASSES[P.classe].arma, 'elmo', 'peito', 'luvas', 'botas', 'anel', 'amuleto'];
      for (const tipo of tipos) {
        const b = baseItem(tipo, t);
        const temTudo = Object.entries(b.receita).every(([m, q]) => qtdMat(m) >= q);
        const rec = Object.entries(b.receita).map(([m, q]) => `<span class="${qtdMat(m) >= q ? 'ok' : 'falta'}">${icMat(m)} ${qtdMat(m)}/${q}</span>`).join(' ');
        const l = el('div', `<div class="ic">${icTipo(tipo, t)}</div><div class="info"><b>${b.nome}</b> <span class="peq">Nv ${b.nivelReq}</span><div style="font-size:13px">${rec}</div></div>`, 'lin');
        l.appendChild(botao('Criar', () => criar(tipo, t), false, !temTudo || !!forjando));
        corpo.appendChild(l);
      }
    }
    corpo.appendChild(el('div', '<div class="peq">Materiais vêm das árvores, rochas e dos monstros de cada ilha. Cada monstro solta um material específico.</div>', 'cartao'));
  } else {
    const lista = [];
    P.inv.forEach((e, i) => { if (e.item) lista.push({ it: e.item, onde: 'mochila', i }); });
    for (const s of SLOTS) if (P.equip[s]) lista.push({ it: P.equip[s], onde: 'equipado', s });
    corpo.appendChild(el('div', `Reforjar sorteia todos os bônus de novo e pode <b>subir a raridade</b>. Você tem ${icMat('essencia')} ${qtdMat('essencia')} essências e ${icMat('cristal')} ${qtdMat('cristal')} cristais. As peças do <b style="color:#4ade80">${CONJUNTO.nome}</b> <b>sobem de tier</b> e ganham <b>adicionais</b> sorteados, sem perder os bônus próprios.`, 'peq'));
    if (!lista.length) corpo.appendChild(el('div', 'Nenhum equipamento para reforjar.', 'cartao'));
    for (const x of lista) {
      const it = x.it;
      const l = el('div', `<div class="ic r${it.raridade}">${icItem(it)}</div><div class="info"><b style="color:${corItem(it)}">${nomeItem(it)}</b><div class="peq">${RARIDADES[it.raridade].nome} · ${it.grau ? `Grau ${it.grau} · ` : it.conjunto ? `Tier ${it.tier} · ` : ''}iLvl ${it.ilvl}${it.conjunto && (it.tier < tierMaxForja() || (it.tier === 14 && (it.grau || 0) < P.atlas.max)) ? ' · <span style="color:#4ade80">⬆️ pode subir</span>' : ''}${x.onde === 'equipado' ? ' · equipado' : ''}</div></div>`, 'lin');
      l.onclick = () => { pa.selR = pa.selR === it.id ? null : it.id; redesenharPainel(); };
      corpo.appendChild(l);
      if (pa.selR === it.id) corpo.appendChild(it.conjunto ? cartaoConjunto(it, pa) : cartaoReforja(it, pa));
    }
  }
}
// melhor tier que o jogador alcança: precisa da ilha liberada e do nível para equipar
function tierMaxForja() { return Math.min(P.ilhasLib, tierDoNivel(P.hab.combate.nv)); }
function nvForjaAtual() { return P.hab.forja.nv; }
function criar(tipo, tier) {
  const b = baseItem(tipo, tier);
  if (!Object.entries(b.receita).every(([m, q]) => qtdMat(m) >= q)) return;
  if (espacoLivre() <= 0 && !Object.entries(b.receita).some(([m, q]) => qtdMat(m) === q)) { log('Mochila cheia!', '#f87171'); return; }
  if (forjando) return;
  for (const [m, q] of Object.entries(b.receita)) tirarMat(m, q);
  tocarSom('forja');
  // tempo de forja: a Destreza deixa mais rápido
  const dur = (1.2 + Math.min(tier, 6) * 0.9) / ATR.forjaVel;
  forjando = { nome: b.nome };
  const barra = $('forjaBar');
  barra.style.display = 'block';
  barra.querySelector('span').textContent = `🔨 Forjando ${b.nome}...`;
  const fill = barra.querySelector('div');
  fill.style.transition = 'none'; fill.style.width = '0%';
  void fill.offsetWidth;
  fill.style.transition = `width ${dur}s linear`; fill.style.width = '100%';
  redesenharPainel();
  setTimeout(() => { forjando = null; barra.style.display = 'none'; terminarCriacao(tipo, tier); }, dur * 1000);
}
let forjando = null;
function terminarCriacao(tipo, tier) {
  const ch = chancesCriar(nvForjaAtual(), P.atr.destreza), r = Math.random();
  const rar = r < ch.epico ? 3 : r < ch.epico + ch.raro ? 2 : r < ch.epico + ch.raro + ch.incomum ? 1 : 0;
  const ilvl = NV_TIER[tier] + Math.min(9, Math.floor(nvForjaAtual() / 3) + rndInt(0, 3));
  const it = novoItem(tipo, tier, rar, ilvl);
  addItem(it);
  ganharXp('forja', 20 * tier * tier + 10);
  progressoMissao('forjar');
  aviso(`${nomeItem(it)} (${RARIDADES[rar].nome})`, corItem(it), icItem(it));
  log(`Você criou: ${nomeItem(it)} (${RARIDADES[rar].nome}).`, corItem(it));
  if (painelAtual) redesenharPainel();
}
function cartaoReforja(it, pa) {
  const c = el('div', htmlItem(it), 'cartao');
  if (it.raridade >= 3 && it.afixos.length === 0) return c;
  const custo = custoReforja(it);
  const usar = !!pa.cristal && qtdMat('cristal') > 0;
  const chance = chanceSubir(it, nvForjaAtual(), usar);
  const info = el('div', `<div style="margin-top:8px">Custo: ${icMat('essencia')} <span class="${qtdMat('essencia') >= custo.essencia ? 'ok' : 'falta'}">${custo.essencia}</span> + <span class="${P.ouro >= custo.ouro ? 'ok' : 'falta'}">${fmt(custo.ouro)} 🪙</span></div>
    <div>${it.raridade < 3 ? `Chance de subir para <b style="color:${RARIDADES[it.raridade + 1].cor}">${RARIDADES[it.raridade + 1].nome}</b>: ${(chance * 100).toFixed(0)}%` : 'Raridade máxima: só sorteia os bônus de novo.'}</div>`);
  c.appendChild(info);
  const lbl = el('label', `<input type="checkbox" ${usar ? 'checked' : ''} ${qtdMat('cristal') ? '' : 'disabled'} style="width:auto;margin-right:6px"> Usar 1 ${icMat('cristal')} Cristal Aurora (dobra a chance e melhora os tiers)`);
  lbl.style.display = 'block'; lbl.style.marginTop = '6px'; lbl.style.fontSize = '13px';
  lbl.querySelector('input').onchange = (e) => { pa.cristal = e.target.checked; redesenharPainel(); };
  c.appendChild(lbl);
  const bs = el('div', '', 'botoes');
  const pode = qtdMat('essencia') >= custo.essencia && P.ouro >= custo.ouro;
  bs.appendChild(botao('🔨 Reforjar', () => {
    tirarMat('essencia', custo.essencia); P.ouro -= custo.ouro;
    if (usar) tirarMat('cristal', 1);
    const subiu = reforjar(it, nvForjaAtual(), usar);
    registrarFeito('reforjar');
    ganharXp('forja', 15 * it.tier + 10 * it.raridade);
    if (subiu) { aviso(`${RARIDADES[it.raridade].nome}!`, corItem(it), icItem(it)); log(`Reforja: ${nomeItem(it)} subiu para ${RARIDADES[it.raridade].nome}!`, corItem(it)); }
    else log('Reforja: bônus sorteados de novo.', '#cbd5e1');
    if (qtdMat('cristal') <= 0) pa.cristal = false;
    recalcular(); redesenharPainel();
  }, false, !pode));
  c.appendChild(bs);
  return c;
}

// custo de materiais e ouro, em verde o que já dá para pagar
function htmlCusto(custo) {
  return `<div style="margin-top:8px">Custo: ${Object.entries(custo.mats).map(([m, q]) => `<span class="${qtdMat(m) >= q ? 'ok' : 'falta'}">${icMat(m)} ${MATERIAIS[m].nome} ${qtdMat(m)}/${q}</span>`).join(' · ')} · <span class="${P.ouro >= custo.ouro ? 'ok' : 'falta'}">${fmt(custo.ouro)} 🪙</span></div>`;
}
const podePagar = (custo) => P.ouro >= custo.ouro && Object.entries(custo.mats).every(([m, q]) => qtdMat(m) >= q);
function pagar(custo) { for (const [m, q] of Object.entries(custo.mats)) tirarMat(m, q); P.ouro -= custo.ouro; }

// Adicionais da peça do conjunto: sorteados à parte, os bônus próprios não mudam
function blocoAdicionais(it) {
  const tem = extrasConjunto(it).length > 0, custo = custoAdicionais(it), [a, b] = RARIDADES[3].afixos, fixos = it.afixos.length - extrasConjunto(it).length;
  const d = el('div', `<div style="margin-top:12px"><b>Adicionais</b></div><div class="peq">${tem ? 'Sorteia de novo só os adicionais. Os atuais serão trocados.' : `Sorteia de ${a - fixos} a ${b - fixos} adicionais, para a peça ter tantos bônus quanto um item Épico.`} Os bônus próprios da peça não mudam, e os adicionais ficam quando ela sobe de tier.</div>${htmlCusto(custo)}`);
  const bs = el('div', '', 'botoes');
  bs.appendChild(botao(tem ? '🔨 Trocar adicionais' : '🔨 Sortear adicionais', () => {
    if (!podePagar(custo)) return;
    pagar(custo); sortearAdicionais(it);
    tocarSom('forja'); registrarFeito('reforjar'); ganharXp('forja', 30 * it.tier + 40);
    aviso(`${nomeItem(it)}: ${extrasConjunto(it).length} adicionais!`, corItem(it), icItem(it)); log(`Reforja: ${nomeItem(it)} recebeu ${extrasConjunto(it).length} adicionais.`, corItem(it));
    recalcular(); salvar(); redesenharPainel();
  }, false, !podePagar(custo)));
  d.appendChild(bs);
  return d;
}
// linhas "antes ➜ depois" de uma peça que vai subir
function compararPeca(it, novo) {
  const bA = baseDe(it).base, bN = baseDe(novo).base, nomes = { dano: 'Dano base', defesa: 'Defesa base', vida: 'Vida base' };
  const linha = (nome, a, b) => `<div>${nome}: ${a} ➜ <b class="ok">${b}</b></div>`;
  let h = '';
  for (const k in bN) h += linha(nomes[k], fmt(Math.round(bA[k])), fmt(Math.round(bN[k])));
  for (const a of novo.afixos) {
    const velho = it.afixos.find((x) => x.k === a.k);
    if (velho && velho.v === a.v) continue; // porcentagens não mudam com o grau
    h += linha(AFIXOS[a.k].nome.replace(/^\+#%? /, ''), velho ? txtAfixo(velho).match(/^\+[\d.,]+%?/)[0] : 0, txtAfixo(a).match(/^\+[\d.,]+%?/)[0]);
  }
  return h;
}
// Depois do último tier, a peça continua subindo pelos graus do Atlas
function blocoGrau(it, pa) {
  const max = P.atlas.max, atual = it.grau || 0;
  if (atual >= max) return el('div', P.atlas.aberto ? `Para subir ao grau ${atual + 1}, vença uma ilha de grau ${atual + 1} no Atlas.` : 'Esta peça já está no tier máximo. Ela volta a crescer quando o Atlas se abrir.', 'peq');
  const g = pa.grauC > atual && pa.grauC <= max ? pa.grauC : Math.max(atual + 1, Math.min(max, atual + Math.floor(qtdMat('poEstelar') / PO_POR_GRAU))), custo = custoGrau(it, g);
  const d = el('div', '');
  const bt = el('div', '', 'botoes');
  bt.appendChild(botao('−', () => { pa.grauC = g - 1; redesenharPainel(); }, true, g <= atual + 1));
  bt.appendChild(el('b', `${atual ? `Grau ${atual}` : 'Tier 14'} ➜ Grau ${g}`)).style.cssText = 'flex:2;align-self:center;text-align:center';
  bt.appendChild(botao('+', () => { pa.grauC = g + 1; redesenharPainel(); }, true, g >= max));
  d.appendChild(bt);
  d.appendChild(el('div', compararPeca(it, ajustarConjunto({ ...it }, it.tier, g)) + htmlCusto(custo)));
  const bs = el('div', '', 'botoes');
  bs.appendChild(botao(`🔨 Subir para o grau ${g}`, () => {
    if (!podePagar(custo)) return;
    pagar(custo); ajustarConjunto(it, it.tier, g); pa.grauC = null;
    tocarSom('forja'); registrarFeito('reforjar'); ganharXp('forja', 4000 + 100 * g);
    aviso(`${nomeItem(it)}: grau ${g}!`, corItem(it), icItem(it)); log(`Reforja: ${nomeItem(it)} subiu para o grau ${g}!`, corItem(it));
    recalcular(); salvar(); redesenharPainel();
  }, false, !podePagar(custo)));
  d.appendChild(bs);
  return d;
}
// Peça do Conjunto da Aurora: sobe de tier para acompanhar as ilhas novas
function cartaoConjunto(it, pa) {
  const c = el('div', htmlItem(it), 'cartao'), max = tierMaxForja();
  c.appendChild(blocoAdicionais(it));
  if (it.tier >= max) {
    const prox = it.tier + 1;
    if (!TIER_MAT[prox]) { c.appendChild(blocoGrau(it, pa)); return c; }
    c.appendChild(el('div', `Para subir ao tier ${prox}, chegue ao nível ${NV_TIER[prox]} de Combate e libere ${ILHAS[prox - 1].nome}.`, 'peq'));
    return c;
  }
  // começa no melhor tier possível, mas dá para escolher um anterior
  const t = pa.tierC > it.tier && pa.tierC <= max ? pa.tierC : max;
  if (max - it.tier > 1) {
    const bt = el('div', '<span class="peq" style="align-self:center">Subir para:</span>', 'botoes'); bt.style.flexWrap = 'wrap';
    for (let i = it.tier + 1; i <= max; i++) { const b = botao(`T${i}`, () => { pa.tierC = i; redesenharPainel(); }, i !== t); b.style.cssText = 'flex:0 0 auto;padding:8px 12px'; bt.appendChild(b); }
    c.appendChild(bt);
  }
  c.appendChild(el('div', `<div style="margin-top:12px"><b>Tier ${it.tier} ➜ Tier ${t}</b></div>${compararPeca(it, ajustarConjunto({ ...it }, t))}`));
  const custo = custoConjunto(it, t);
  c.appendChild(el('div', htmlCusto(custo)));
  const bs = el('div', '', 'botoes');
  bs.appendChild(botao(`🔨 Subir para o tier ${t}`, () => {
    if (!podePagar(custo)) return;
    pagar(custo);
    ajustarConjunto(it, t);
    tocarSom('forja');
    registrarFeito('reforjar');
    ganharXp('forja', 20 * t * t + 10);
    aviso(`${nomeItem(it)}: tier ${t}!`, corItem(it), icItem(it)); log(`Reforja: ${nomeItem(it)} subiu para o tier ${t}!`, corItem(it));
    recalcular(); salvar(); redesenharPainel();
  }, false, !podePagar(custo)));
  c.appendChild(bs);
  return c;
}

// ----- Mercador -----
function abrirMercador() {
  abrirPainel('Mercador', [['comprar', 'Comprar'], ['vender', 'Vender']], 'comprar', (corpo, pa) => {
    corpo.appendChild(el('div', `Seu ouro: <b style="color:#fbbf24">${fmt(P.ouro)} 🪙</b>`, 'cartao'));
    if (pa.aba === 'comprar') {
      const ofertas = [['pocao', 25], ['peixeAssado', 10], ['essencia', 60]];
      for (const [id, preco] of ofertas) {
        const m = MATERIAIS[id];
        const l = el('div', `<div class="ic">${icMat(id)}</div><div class="info"><b>${m.nome}</b><div class="peq">${m.desc || ''} · ${preco} 🪙</div></div>`, 'lin');
        for (const q of [1, 5]) l.appendChild(botao(`×${q}`, () => {
          if (P.ouro < preco * q) { log('Ouro insuficiente.', '#f87171'); return; }
          if (addMat(id, q)) { P.ouro -= preco * q; redesenharPainel(); }
        }, q === 5, P.ouro < preco * q));
        corpo.appendChild(l);
      }
    } else renderVenda(corpo, pa);
  });
}

// ----- venda: uma unidade, várias ou tudo de uma vez -----
function valorEntrada(e) { return e.mat ? (MATERIAIS[e.mat].valor || 0) * e.qtd : valorItem(e.item); }
function venderEntrada(e, qtd) {
  const i = P.inv.indexOf(e);
  if (i < 0 || (e.item && e.item.trava)) return 0;
  let ganho;
  if (e.mat) {
    qtd = Math.min(qtd || e.qtd, e.qtd);
    ganho = (MATERIAIS[e.mat].valor || 0) * qtd;
    tirarMat(e.mat, qtd);
  } else { ganho = valorItem(e.item); P.inv.splice(i, 1); }
  P.ouro += ganho;
  return ganho;
}
function venderVarias(lista, aviso2) {
  const caros = lista.filter((e) => e.item && e.item.raridade >= 3).length;
  const total = lista.reduce((t, e) => t + valorEntrada(e), 0);
  if (caros && !confirm(`Isso inclui ${caros} item(ns) Épico/Conjunto. Vender mesmo assim por ${fmt(total)} 🪙?`)) return;
  let ganho = 0;
  for (const e of lista) ganho += venderEntrada(e);
  if (ganho) { log(`Você vendeu ${lista.length} ${aviso2 || 'pilha(s)'} por ${fmt(ganho)} 🪙.`, '#fbbf24'); salvar(); }
}
function renderVenda(corpo, pa) {
  if (!pa.marcados) pa.marcados = new Set();
  for (const e of [...pa.marcados]) if (!P.inv.includes(e) || (e.item && e.item.trava)) pa.marcados.delete(e);
  const marc = [...pa.marcados];
  // atalhos
  const bs = el('div', '', 'botoes'); bs.style.marginTop = '0'; bs.style.marginBottom = '10px';
  const comuns = P.inv.filter((e) => e.item && e.item.raridade === 0 && !e.item.trava);
  if (comuns.length) bs.appendChild(botao(`Vender equipamentos comuns (${comuns.length})`, () => { venderVarias(comuns, 'item(ns)'); redesenharPainel(); }, true));
  if (marc.length) {
    const tot = marc.reduce((t, e) => t + valorEntrada(e), 0);
    bs.appendChild(botao(`Vender marcados (${marc.length}) · ${fmt(tot)} 🪙`, () => { venderVarias(marc); pa.marcados.clear(); redesenharPainel(); }));
    bs.appendChild(botao('Desmarcar', () => { pa.marcados.clear(); redesenharPainel(); }, true));
  }
  if (bs.children.length) corpo.appendChild(bs);
  if (!P.inv.length) { corpo.appendChild(el('div', 'Sua mochila está vazia.', 'peq')); return; }
  corpo.appendChild(el('div', 'Toque no nome para marcar várias pilhas e vender tudo de uma vez.', 'peq'));
  for (const e of P.inv) {
    const m = e.mat && MATERIAIS[e.mat];
    const nome = e.mat ? `${m.nome} ×${e.qtd}` : nomeItem(e.item);
    const ic = e.mat ? icMat(e.mat) : icItem(e.item);
    const un = e.mat ? (m.valor || 0) : valorItem(e.item);
    const on = pa.marcados.has(e);
    const l = el('div', `<div class="ic${e.item ? ' r' + e.item.raridade : ''}${on ? ' marcado' : ''}">${ic}</div><div class="info"><b style="color:${e.item ? corItem(e.item) : '#f2f5ff'}">${nome}</b>
      <div class="peq">${e.mat ? `${un} 🪙 cada · tudo: <b style="color:#fbbf24">${fmt(un * e.qtd)} 🪙</b>` : `${fmt(un)} 🪙`}</div></div>`, 'lin');
    if (e.item && e.item.trava) { l.appendChild(el('span', '🔒 Protegido', 'peq')); corpo.appendChild(l); continue; }
    if (on) l.style.outline = '2px solid #7ee6f2';
    l.querySelector('.info').onclick = () => { if (on) pa.marcados.delete(e); else pa.marcados.add(e); redesenharPainel(); };
    l.querySelector('.ic').onclick = l.querySelector('.info').onclick;
    const bt = (txt, fn, sec) => { const b = botao(txt, fn, sec); b.style.padding = '8px 10px'; b.style.fontSize = '13px'; return b; };
    if (e.mat) {
      if (e.qtd > 1) l.appendChild(bt('×1', () => { venderEntrada(e, 1); redesenharPainel(); }, true));
      if (e.qtd > 10) l.appendChild(bt('×10', () => { venderEntrada(e, 10); redesenharPainel(); }, true));
      l.appendChild(bt('Tudo', () => { const g = venderEntrada(e); log(`Vendeu ${m.nome} por ${fmt(g)} 🪙.`, '#fbbf24'); salvar(); redesenharPainel(); }));
    } else {
      l.appendChild(bt('Vender', () => {
        if (e.item.raridade >= 3 && !confirm(`Vender ${nomeItem(e.item)} por ${fmt(un)} 🪙?`)) return;
        venderEntrada(e); redesenharPainel();
      }, true));
    }
    corpo.appendChild(l);
  }
}

// ----- Barco -----
function abrirBarco() {
  const ab = !!ilha.def.abismo;
  abrirPainel(ab ? '🌀 Portal' : '⛵ Barco', [['mapa', 'Mapa'], ...(P.atlas.aberto ? [['cartas', 'Cartas']] : []), ['ilhas', 'Lista'], ['abismo', 'Abismo']], ab ? 'abismo' : 'mapa', (corpo, pa) => {
    if (pa.aba === 'mapa') { renderMapa(corpo, pa); return; }
    if (pa.aba === 'cartas') { renderCartas(corpo, pa); return; }
    if (pa.aba === 'abismo') { linhasAbismo(corpo); return; }
    const cli = rede.modo === 'cliente';
    if (cli) corpo.appendChild(el('div', '🌐 Você está num grupo: só o anfitrião escolhe a ilha, e todos viajam juntos.', 'cartao'));
    if (P.ilhasLib < ILHAS.length) corpo.appendChild(el('div', `Ilhas abertas: <b>${P.ilhasLib} de ${ILHAS.length}</b>. Vença o chefe da mais nova para abrir a próxima.`, 'cartao'));
    ILHAS.forEach((d, i) => {
      const lib = i < P.ilhasLib, aqui = i === ilha.idx;
      const l = el('div', `<div class="ic">${lib ? '🏝️' : '🔒'}</div><div class="info"><b>${d.nome}</b><div class="peq">Níveis ${d.nivel} · Chefe: ${MONSTROS[d.chefe].nome}${lib ? '' : ' · derrote o chefe da ilha anterior'}</div></div>`, 'lin');
      l.appendChild(botao(aqui ? 'Aqui' : 'Viajar', () => { fecharPainel(); entrarIlha(i, true); salvar(); }, false, !lib || aqui || cli));
      corpo.appendChild(l);
    });
  });
}

// ---------------------------------------------------------------------
//  Tela inicial / criação de personagem
// ---------------------------------------------------------------------
function telaInicio() {
  const t = $('telaInicio');
  const save = carregarSave();
  let classe = 'guerreiro';
  t.innerHTML = '';
  t.appendChild(el('h1', 'ILHA AURORA'));
  t.appendChild(cenaInicio());
  t.appendChild(el('p', 'Explore ilhas, cace monstros, colete recursos e forje equipamentos lendários.', 'peq'));
  if (save) {
    const c = el('div', `<b>${save.nome}</b> · ${CLASSES[save.classe].ic} ${CLASSES[save.classe].nome} · Nv ${save.hab.combate.nv}<div class="peq">${defIlha(save.ilha).nome}</div>`, 'cartao');
    c.style.maxWidth = '340px'; c.style.width = '100%'; c.style.marginTop = '16px';
    t.appendChild(c);
    const b = botao('Continuar', () => iniciarJogo(save)); b.style.width = '100%'; b.style.maxWidth = '340px';
    t.appendChild(b);
    t.appendChild(el('p', 'ou crie um novo personagem (substitui o atual):', 'peq'));
  }
  const nome = el('input'); nome.placeholder = 'Nome do personagem'; nome.maxLength = 14;
  t.appendChild(nome);
  const box = el('div', '', 'classes');
  const desenharClasses = () => {
    box.innerHTML = '';
    for (const k in CLASSES) {
      const c = CLASSES[k];
      const b = el('button', `<div class="ic"></div><div><b>${c.nome}</b><span>${c.desc}</span><span>Habilidade: ${c.habilidade.ic} ${c.habilidade.nome}</span></div>`, 'classe' + (k === classe ? ' on' : ''));
      b.firstChild.appendChild(telaVox(58, 66, (poe) => poe(spriteJogador(k, 0, false, false, {}, k === 'mago' ? 1 : 0), 27, 60, k === 'mago' ? 0.85 : 1)));
      b.onclick = () => { classe = k; desenharClasses(); };
      box.appendChild(b);
    }
  };
  desenharClasses();
  t.appendChild(box);
  const criarB = botao(save ? 'Criar novo personagem' : 'Começar aventura', () => {
    const n = nome.value.trim() && limparNome(nome.value);
    if (!n) { nome.focus(); nome.style.borderColor = '#f87171'; return; }
    if (save && !confirm('Isso vai substituir seu personagem atual. Continuar?')) return;
    iniciarJogo(novoPersonagem(n, classe));
  }, !!save);
  criarB.style.width = '100%'; criarB.style.maxWidth = '340px';
  t.appendChild(criarB);
  const rec = botao('Tenho um código de backup', () => { const b = blocoRecuperar(); b.style.cssText = 'width:100%;max-width:340px;margin-top:12px'; rec.replaceWith(b); b.scrollIntoView(); }, true);
  rec.style.cssText = 'width:100%;max-width:340px;margin-top:12px';
  t.appendChild(rec);
}

// tela inicial: ilhota flutuante e os heróis em blocos
function telaVox(larg, alt, desenha) {
  const c = document.createElement('canvas'); c.width = larg * 2; c.height = alt * 2; c.style.width = larg + 'px'; c.style.height = alt + 'px';
  const g = c.getContext('2d'); g.scale(2, 2);
  desenha((s, x, y, e) => { const r = (e || 1) / s.res; g.drawImage(s.cv, x - s.ox * r, y - s.oy * r, s.cv.width * r, s.cv.height * r); });
  return c;
}
function cenaInicio() {
  const c = telaVox(300, 176, (poe) => {
    poe(spriteIlhota(1, ILHAS[0].cores), 52, 128, 0.62); poe(spriteIlhota(2, ILHAS[0].cores), 252, 122, 0.62);
    poe(spriteIlhota(0, ILHAS[0].cores), 150, 172, 1.05);
    poe(spriteJogador('guerreiro', 0, false, false, {}, 0), 146, 118, 1); poe(spriteJogador('mago', 0, false, false, {}, 1), 176, 112, 1); poe(spriteJogador('arqueiro', 0, false, false, {}, 0), 122, 112, 1); poe(spriteJogador('clerigo', 0, false, false, {}, 1), 150, 134, 1);
  });
  c.id = 'cenaInicio'; c.style.height = 'auto'; c.style.width = '';
  return c;
}

function iniciarJogo(p) {
  P = migrarSave(p);
  P.auto = null; P.bf = {};
  recalcular();
  if (P.hp <= 0) P.hp = ATR.vidaMax;
  P.caminho = []; P.alvo = null;
  $('telaInicio').classList.remove('ativa');
  $('hud').style.display = 'block'; $('log').style.display = 'flex';
  $('acoes').style.display = 'flex';
  $('barraHab').style.display = 'flex';
  $('lado').style.display = 'flex'; $('btPremios').style.display = $('btAtacar').style.display = 'block';
  $('habIc').textContent = CLASSES[P.classe].habilidade.ic;
  montarBarraHab();
  document.querySelectorAll('#btPet, #btAtacar, #habIc, #barraHab .bt > span, #btRede, #btChat').forEach(pixelarIcone);
  for (const [id, ic] of [['btMochila', icFixo('mochila')], ['btPerso', icFixo('pergaminho')], ['btCura', icMat('pocao')], ['btPremios', icFixo('presente')]]) if (!$(id).querySelector('.icVx')) $(id).insertAdjacentHTML('afterbegin', ic);
  trocarMoedas($('ouroHud')); aquecerIcones();
  entrarIlha(P.ilha || 0, P.x === 0 && P.y === 0);
  conferirDia();
  petEnt = null;
  if (!Object.keys(P.pets).length && !passoTutorial()) log('🐾 Toque no botão de pets para escolher seu companheiro!', '#7ee6f2');
  salvar();
  rodando = true;
}

$('btMochila').onclick = abrirMochila;
$('btPerso').onclick = abrirPersonagem;
$('btCura').onclick = usarCura;
$('btHab').onclick = usarHabilidade;
$('btAtacar').onclick = atacarPerto;
$('btAuto').onclick = alternarAuto;
$('btRede').onclick = abrirRede;
$('btChat').onclick = abrirChat;
$('btPet').onclick = abrirPets;
$('btPremios').onclick = abrirPremios;
$('btSom').onclick = alternarSom;
atualizarBotaoSom();
$('chatFechar').onclick = fecharChat;
$('chatEnviar').onclick = () => { enviarChat($('chatTxt').value); fecharChat(); };
$('chatTxt').addEventListener('keydown', (e) => { if (e.key === 'Enter') { enviarChat($('chatTxt').value); fecharChat(); } });
for (const f of ['👋 Oi!', 'Me ajuda aqui!', 'Vamos no chefe?', 'Valeu! 😄', 'Tô sem comida 🐟', 'Bora!']) {
  $('chatRapido').appendChild(botao(f, () => { enviarChat(f); fecharChat(); }, true));
}

// Android: botão voltar e app em segundo plano
window.voltarAndroid = function () {
  if ($('chatBar').style.display === 'flex') { fecharChat(); return true; }
  if (painelAtual) { fecharPainel(); return true; }
  return false;
};
window.pausarAndroid = function () { salvar(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) salvar(); });
setInterval(() => { if (rodando) salvar(); }, 15000);

// ---------------------------------------------------------------------
//  Laço principal
// ---------------------------------------------------------------------
// minimapa: a ilha vista de cima, girada como na tela
let mapaBase = null, mapaT = 0;
function atualizarMapa(agora) {
  if (agora - mapaT < 200) return;
  mapaT = agora;
  const cv2 = $('mapa'), g = cv2.getContext('2d'), L = 92, N = ilha.N, k = L / (N * 1.18), pos = (x, y) => [L / 2 + (x - y) * k * 0.72, L / 2 + (x + y - N) * k * 0.72];
  if (!mapaBase || mapaBase.ilha !== ilha) {
    const b = document.createElement('canvas'); b.width = b.height = L; const q = b.getContext('2d'), c = ilha.def.cores;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (ilha.terra(i, j)) {
      const [x, y] = pos(i + 0.5, j + 0.5), n = j * N + i;
      q.fillStyle = ilha.trilha[n] ? '#b9b6cc' : ilha.estrada[n] ? '#9a6238' : ilha.terreno[n] === AREIA ? c.areia : c.grama[0];
      q.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
    }
    q.fillStyle = 'rgba(8,40,30,.55)'; for (const o of ilha.recursos) if (o.forma === 'arvore') { const [x, y] = pos(o.x + 0.5, o.y + 0.5); q.fillRect(Math.round(x), Math.round(y), 2, 2); }
    mapaBase = { ilha, cv: b };
  }
  g.clearRect(0, 0, L, L); g.drawImage(mapaBase.cv, 0, 0);
  const ponto = (x, y, cor, t) => { const [a, b] = pos(x, y); g.fillStyle = '#071426'; g.fillRect(Math.round(a) - t / 2 - 1, Math.round(b) - t / 2 - 1, t + 2, t + 2); g.fillStyle = cor; g.fillRect(Math.round(a) - t / 2, Math.round(b) - t / 2, t, t); };
  for (const p of ilha.predios) ponto(p.x + 0.5, p.y + 0.5, p.tipo === 'npc' ? '#7ee6f2' : '#ffd75e', 2);
  if (ilha.def.atlas) for (const m of ilha.mobs) if (!m.chefe && !m.morto) ponto(m.x, m.y, '#ff9a4a', 2); // no Atlas ninguém volta: mostra quem falta
  for (const m of ilha.mobs) if (m.chefe && !m.morto) ponto(m.x, m.y, m.d.evento ? '#5ef0d8' : '#ff4a6a', 4);
  for (const id in rede.jogadores) { const r = rede.jogadores[id]; if (r.i === ilha.idx && r.x != null) ponto(r.x, r.y, '#5cf06a', 3); }
  ponto(P.x, P.y, '#ffffff', 4);
}

let ultimo = performance.now();
function laco(agora) {
  const dt = Math.min(0.05, (agora - ultimo) / 1000);
  ultimo = agora;
  if (P && ilha) {
    if (rodando) atualizar(dt);
    atualizarRede(dt);
    atualizarMusica();
    desenhar(agora);
    atualizarHUD();
    atualizarMapa(agora);
    atualizarPremiosHud(agora);
  }
  requestAnimationFrame(laco);
}
telaInicio();
requestAnimationFrame(laco);
