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
  const por = (n) => { if (para === P.inv) porNaMochila(n); else { delete n.x; para.push(n); } };
  if (e.mat) {
    const q = Math.min(qtd || e.qtd, e.qtd), pilha = para.find((x) => x.mat === e.mat);
    if (!pilha && para.length >= max) return false;
    if (pilha) pilha.qtd += q; else por({ mat: e.mat, qtd: q });
    e.qtd -= q;
    if (e.qtd <= 0) de.splice(i, 1);
  } else {
    if (para.length >= max) return false;
    de.splice(i, 1); por(e);
  }
  return true;
}
function abrirBau() {
  abrirPainel('Baú', [['guardar', 'Guardar'], ['retirar', 'Retirar']], P.inv.length ? 'guardar' : 'retirar', (corpo, pa) => {
    const guarda = pa.aba === 'guardar', de = guarda ? P.inv : P.bau, para = guarda ? P.bau : P.inv, max = guarda ? P.bauEsp : maxInv();
    corpo.appendChild(el('div', contagem('Mochila', P.inv.length, maxInv()) + contagem('Baú', P.bau.length, P.bauEsp), 'contas'));
    const mover = (e, q) => { if (!moverEntrada(de, para, max, e, q)) log(guarda ? 'Baú cheio!' : 'Mochila cheia!', '#f87171'); else tocarSom('botao'); salvar(); redesenharPainel(); };
    const bs = el('div', '', 'botoes'); bs.style.margin = '0 0 10px';
    if (guarda && P.inv.some((e) => e.mat && P.bau.some((x) => x.mat === e.mat))) bs.appendChild(botao('Juntar ao que já está no baú', () => { for (const e of P.inv.slice()) if (e.mat && P.bau.some((x) => x.mat === e.mat)) moverEntrada(P.inv, P.bau, P.bauEsp, e); tocarSom('botao'); salvar(); redesenharPainel(); }));
    if (P.bauEsp < BAU_MAX) bs.appendChild(botao(`+10 espaços<br>${fmt(custoBau())} 🪙`, () => { const c = custoBau(); if (P.ouro < c) return; P.ouro -= c; P.bauEsp += 10; tocarSom('moeda'); salvar(); redesenharPainel(); }, true, P.ouro < custoBau()));
    if (bs.children.length) corpo.appendChild(bs);
    // toque escolhe; um segundo toque no mesmo item já move tudo
    corpo.appendChild(el('div', `Toque duas vezes para ${guarda ? 'guardar' : 'retirar'} tudo. O mesmo baú abre em todas as ilhas.`, 'peq'));
    const sel = de.indexOf(pa.selB);
    corpo.appendChild(gradeItens(de, guarda ? maxInv() : P.bauEsp, sel, (i) => { if (pa.selB === de[i]) { pa.selB = null; mover(de[i]); } else { pa.selB = de[i]; redesenharPainel(); } }));
    if (sel < 0) return;
    const e = de[sel], c = el('div', e.mat ? cabecalhoMat(e.mat, e.qtd) : htmlItem(e.item), 'cartao preso' + (e.item ? ' r' + e.item.raridade : '')), bt = el('div', '', 'botoes');
    if (e.mat) for (const q of [1, 10, 100]) if (e.qtd > q) bt.appendChild(botao(`×${q}`, () => mover(e, q), true));
    bt.appendChild(botao((guarda ? 'Guardar' : 'Retirar') + (e.mat && e.qtd > 1 ? ' tudo' : ''), () => mover(e)));
    c.appendChild(bt); corpo.appendChild(c);
  });
}
