'use strict';
// =====================================================================
//  Baú: guarda materiais e equipamentos fora da mochila. O mesmo baú
//  abre em qualquer ilha. No save: P.bau (lista) e P.bauEsp (espaços).
// =====================================================================
const BAU_INICIAL = 40, BAU_MAX = 100;
const custoBau = () => 300 * Math.pow(2, (P.bauEsp - BAU_INICIAL) / 10);

// passa uma entrada (ou parte da pilha) de uma lista para a outra
function moverEntrada(de, para, max, e, qtd) {
  const i = de.indexOf(e);
  if (i < 0) return false;
  if (e.mat) {
    const q = Math.min(qtd || e.qtd, e.qtd), pilha = para.find((x) => x.mat === e.mat);
    if (!pilha && para.length >= max) return false;
    if (pilha) pilha.qtd += q; else para.push({ mat: e.mat, qtd: q });
    e.qtd -= q;
    if (e.qtd <= 0) de.splice(i, 1);
  } else {
    if (para.length >= max) return false;
    de.splice(i, 1); para.push(e);
  }
  return true;
}
function abrirBau() {
  abrirPainel('📦 Baú', [['guardar', 'Guardar'], ['retirar', 'Retirar']], P.inv.length ? 'guardar' : 'retirar', (corpo, pa) => {
    const guarda = pa.aba === 'guardar', de = guarda ? P.inv : P.bau, para = guarda ? P.bau : P.inv, max = guarda ? P.bauEsp : MAX_INV;
    corpo.appendChild(el('div', `Baú: <b>${P.bau.length} / ${P.bauEsp}</b> · Mochila: <b>${P.inv.length} / ${MAX_INV}</b><div class="peq">O mesmo baú abre em todas as ilhas.</div>`, 'cartao'));
    const mover = (e, q) => { if (!moverEntrada(de, para, max, e, q)) log(guarda ? 'Baú cheio!' : 'Mochila cheia!', '#f87171'); else tocarSom('botao'); salvar(); redesenharPainel(); };
    const bs = el('div', '', 'botoes'); bs.style.margin = '0 0 10px';
    if (guarda && P.inv.some((e) => e.mat && P.bau.some((x) => x.mat === e.mat))) bs.appendChild(botao('Juntar ao que já está no baú', () => { for (const e of P.inv.slice()) if (e.mat && P.bau.some((x) => x.mat === e.mat)) moverEntrada(P.inv, P.bau, P.bauEsp, e); tocarSom('botao'); salvar(); redesenharPainel(); }));
    if (P.bauEsp < BAU_MAX) bs.appendChild(botao(`+10 espaços (${fmt(custoBau())} 🪙)`, () => { const c = custoBau(); if (P.ouro < c) return; P.ouro -= c; P.bauEsp += 10; tocarSom('moeda'); salvar(); redesenharPainel(); }, true, P.ouro < custoBau()));
    if (bs.children.length) corpo.appendChild(bs);
    if (!de.length) { corpo.appendChild(el('div', guarda ? 'Sua mochila está vazia.' : 'O baú está vazio.', 'peq')); return; }
    for (const e of de) {
      const m = e.mat && MATERIAIS[e.mat];
      const l = el('div', `<div class="ic">${m ? m.ic : iconeItem(e.item)}</div><div class="info"><b style="color:${m ? '#f2f5ff' : corItem(e.item)}">${m ? `${m.nome} ×${e.qtd}` : nomeItem(e.item)}</b>
        ${m ? '' : `<div class="peq">${RARIDADES[e.item.raridade].nome} · Nível de item ${e.item.ilvl}</div>`}</div>`, 'lin');
      if (m && e.qtd > 10) l.appendChild(botao('×10', () => mover(e, 10), true));
      l.appendChild(botao(guarda ? 'Guardar' : 'Retirar', () => mover(e)));
      corpo.appendChild(l);
      if (!m) { // toque no nome mostra os bônus
        l.querySelector('.info').onclick = () => { pa.selB = pa.selB === e.item.id ? null : e.item.id; redesenharPainel(); };
        if (pa.selB === e.item.id) corpo.appendChild(el('div', htmlItem(e.item), 'cartao'));
      }
    }
  });
}
