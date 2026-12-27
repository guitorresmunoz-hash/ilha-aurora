'use strict';
// =====================================================================
//  Aba extra da mochila e auto venda
//  Cada entrada de P.inv com x = 1 fica na aba extra. Itens com
//  trava = 1 estão protegidos: não são vendidos nem jogados fora.
//  No save: P.autoVenda = { on, rar: [Comum, Incomum, Raro], guarda, n, ouro }
// =====================================================================

// Quem tem direito à aba extra. Hoje é todo mundo; para virar exclusividade
// VIP, basta trocar esta regra (quem perder o direito ainda retira o que guardou).
const temAbaExtra = () => true;

const naAba = (x) => P.inv.filter((e) => !!e.x === !!x);
const livreAba = (x) => (x && !temAbaExtra() ? 0 : Math.max(0, MAX_INV - naAba(x).length));
const maxInv = () => MAX_INV * (temAbaExtra() ? 2 : 1);
// guarda a entrada na primeira aba com espaço
function porNaMochila(e) {
  if (livreAba(0) > 0 || !livreAba(1)) delete e.x; else e.x = 1;
  P.inv.push(e);
}
function mudarDeAba(e) {
  if (livreAba(!e.x) <= 0) { log(e.x ? 'Mochila cheia!' : 'Aba extra cheia!', '#f87171'); return false; }
  if (e.x) delete e.x; else e.x = 1;
  return true;
}

// ---------------------------------------------------------------------
//  Auto venda
// ---------------------------------------------------------------------
const RAR_VENDAVEL = 3; // Comum, Incomum e Raro; Épico e Conjunto nunca entram
function limparAutoVenda(a) {
  a = a && typeof a === 'object' ? a : {};
  const n = (v) => Math.floor(Math.max(0, Math.min(1e12, Number.isFinite(+v) ? +v : 0))), rar = Array.isArray(a.rar) ? a.rar : [1];
  return { on: !!a.on, rar: Array.from({ length: RAR_VENDAVEL }, (_, r) => !!rar[r]), guarda: a.guarda !== false, n: n(a.n), ouro: n(a.ouro) };
}
// tier (ou grau) maior que a peça equipada, ou o mesmo com raridade maior
const postoItem = (it) => ((it.grau || 0) * 100 + it.tier) * 10 + it.raridade;
function melhorQueEquipada(it) {
  const slot = baseItem(it.tipo, it.tier).slot;
  if (slot === 'arma' && it.tipo !== CLASSES[P.classe].arma) return false;
  return !P.equip[slot] || postoItem(it) > postoItem(P.equip[slot]);
}
function regraVende(it) {
  const a = P.autoVenda;
  return !it.trava && !it.conjunto && it.raridade < RAR_VENDAVEL && a.rar[it.raridade] && !(a.guarda && melhorQueEquipada(it));
}
// Equipamento solto por monstro: vende na hora se a regra mandar, senão vai para a mochila.
// Devolve true só quando o item foi guardado.
function receberDrop(it) {
  if (!P.autoVenda.on || !regraVende(it)) return addItem(it);
  const v = valorItem(it);
  P.ouro += v; P.autoVenda.n++; P.autoVenda.ouro += v;
  log(`Auto venda: ${nomeItem(it)} (${RARIDADES[it.raridade].nome}) por ${fmt(v)} 🪙`, '#fbbf24');
  return false;
}

function renderAutoVenda(corpo) {
  const a = P.autoVenda, mudar = (f) => () => { f(); tocarSom('botao'); salvar(); redesenharPainel(); };
  const c = el('div', `<div class="itnome">Auto venda ${a.on ? '<span class="ok">ligada</span>' : 'desligada'}</div>
    <div class="peq">Vende na hora os equipamentos que os monstros soltam, pelo mesmo preço do Mercador.${a.n ? `<br>Já vendeu ${fmt(a.n)} ${a.n === 1 ? 'item' : 'itens'} por ${fmt(a.ouro)} 🪙.` : ''}</div>`, 'cartao');
  let bs = el('div', '', 'botoes');
  bs.appendChild(botao(a.on ? 'Desligar' : 'Ligar', mudar(() => { a.on = !a.on; }), a.on));
  c.appendChild(bs); corpo.appendChild(c);

  const r = el('div', '<b>O que vender</b>', 'cartao');
  const opcao = (html, on, f) => {
    const l = el('label', `<input type="checkbox" ${on ? 'checked' : ''}> <span>${html}</span>`, 'opVenda');
    l.querySelector('input').onchange = mudar(f); r.appendChild(l);
  };
  for (let i = 0; i < RAR_VENDAVEL; i++) opcao(`<b style="color:${RARIDADES[i].cor}">${RARIDADES[i].nome}</b>`, a.rar[i], () => { a.rar[i] = !a.rar[i]; });
  opcao('Guardar o que for melhor que a peça equipada<br><span class="peq">Tier ou grau maior, ou o mesmo com raridade maior.</span>', a.guarda, () => { a.guarda = !a.guarda; });
  r.appendChild(el('div', 'Nunca vende: peças equipadas, Épicos, Conjunto da Aurora, itens protegidos 🔒 e o que está no baú.', 'peq'));
  corpo.appendChild(r);

  const lista = P.inv.filter((e) => e.item && regraVende(e.item)), total = lista.reduce((t, e) => t + valorEntrada(e), 0);
  const v = el('div', `<b>Já na mochila</b><div class="peq">${lista.length ? 'Estes itens seguem as regras acima. Toque em um para protegê-lo.' : 'Nenhum item da mochila segue as regras acima.'}</div>`, 'cartao');
  if (lista.length) {
    v.appendChild(gradeItens(lista, 0, null, (i) => mudar(() => { lista[i].item.trava = 1; })()));
    bs = el('div', '', 'botoes');
    bs.appendChild(botao(`Vender ${lista.length} ${lista.length === 1 ? 'item' : 'itens'} · ${fmt(total)} 🪙`, () => {
      if (!confirm(`Vender ${lista.length} ${lista.length === 1 ? 'item' : 'itens'} por ${fmt(total)} de ouro?`)) return;
      venderVarias(lista, lista.length === 1 ? 'item' : 'itens'); tocarSom('moeda'); redesenharPainel();
    }));
    v.appendChild(bs);
  }
  corpo.appendChild(v);
}
