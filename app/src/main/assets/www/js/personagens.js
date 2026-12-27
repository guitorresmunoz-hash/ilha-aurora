'use strict';
// =====================================================================
//  Vários personagens no mesmo aparelho. Cada um ocupa uma vaga com o
//  próprio save: nível, ouro, mochila, baú e pets não se misturam.
//  A vaga 0 usa a chave original, então o save de antes continua valendo.
// =====================================================================
const MAX_PERSONAGENS = 6;
const CHAVE_VAGA = 'ilha_aurora_vaga'; // a última vaga jogada
const chaveDaVaga = (v) => (v ? `${CHAVE_SAVE}_${v + 1}` : CHAVE_SAVE);
let vagaAtual = 0;
try { const v = +localStorage.getItem(CHAVE_VAGA); if (Number.isInteger(v) && v > 0 && v < MAX_PERSONAGENS) vagaAtual = v; } catch (e) { /* sem storage */ }

function usarVaga(v) {
  vagaAtual = v;
  try { localStorage.setItem(CHAVE_VAGA, v); } catch (e) { /* sem storage */ }
}
// [{ v, p }] só com as vagas ocupadas
function listarPersonagens() {
  const l = [];
  for (let v = 0; v < MAX_PERSONAGENS; v++) { const p = carregarSave(v); if (p) l.push({ v, p }); }
  return l;
}
function vagaLivre() {
  for (let v = 0; v < MAX_PERSONAGENS; v++) if (!carregarSave(v)) return v;
  return -1;
}

// volta para a tela inicial; recarregar a página limpa todo o estado da partida
function sairParaInicio(vaga) {
  salvar();
  sairDaSala(true); // antes de largar o P: quem sai de uma sala no Atlas volta para casa
  salvar();
  P = null; rodando = false;
  if (vaga != null) usarVaga(vaga);
  location.reload();
}
// põe um personagem recuperado numa vaga livre, sem mexer nos outros
function adicionarPersonagem(p) {
  const v = vagaLivre();
  if (v < 0) throw new Error(`As ${MAX_PERSONAGENS} vagas estão ocupadas. Apague um personagem para abrir espaço.`);
  try { localStorage.setItem(chaveDaVaga(v), JSON.stringify(p)); } catch (e) { throw new Error('O aparelho está sem espaço para salvar este personagem.'); }
  sairParaInicio(v);
}
// o último apagado fica guardado e pode voltar em "Tenho um código de backup"
function apagarPersonagem(v) {
  salvar();
  const p = carregarSave(v);
  if (!p || !confirm(`Apagar ${limparNome(p.nome)} (${CLASSES[p.classe].nome}, nível ${p.hab.combate.nv})? Só o último personagem apagado pode ser recuperado.`)) return false;
  if (P) { sairDaSala(true); P = null; rodando = false; } // para não salvar de novo
  try { localStorage.setItem(CHAVE_ANTERIOR, JSON.stringify(p)); } catch (e) { /* sem espaço para a cópia */ }
  localStorage.removeItem(chaveDaVaga(v));
  return true;
}

// ---------------------------------------------------------------------
//  Tela inicial: escolher ou criar
// ---------------------------------------------------------------------
const LARG_INICIO = 'width:100%;max-width:340px;margin-top:12px';
function cartaoClasse(classe, eq, titulo, linhas, ligado, fn) {
  const q = classe === 'mago' ? 1 : 0;
  const b = el('button', `<div class="ic"></div><div><b>${titulo}</b>${linhas.map((l) => `<span>${l}</span>`).join('')}</div>`, 'classe' + (ligado ? ' on' : ''));
  b.firstChild.appendChild(telaVox(58, 66, (poe) => poe(spriteJogador(classe, 0, false, false, eq, q), 27, 60, q ? 0.85 : 1)));
  b.onclick = fn;
  return b;
}
function telaInicio() {
  const t = $('telaInicio');
  t.innerHTML = '';
  t.appendChild(el('h1', 'ILHA AURORA'));
  t.appendChild(cenaInicio());
  const area = el('div'); area.style.cssText = 'width:100%;display:flex;flex-direction:column;align-items:center';
  t.appendChild(area);
  if (listarPersonagens().length) escolherPersonagem(area); else criarPersonagem(area);
  const rec = botao('Tenho um código de backup', () => { const b = blocoRecuperar(); b.style.cssText = LARG_INICIO; rec.replaceWith(b); b.scrollIntoView(); }, true);
  rec.style.cssText = LARG_INICIO;
  t.appendChild(rec);
}
function escolherPersonagem(area) {
  const lista = listarPersonagens();
  let sel = lista.find((x) => x.v === vagaAtual) || lista[0];
  const desenhar = () => {
    area.innerHTML = '';
    area.appendChild(el('p', `Seus personagens: ${lista.length} de ${MAX_PERSONAGENS}`, 'peq'));
    const box = el('div', '', 'classes');
    for (const x of lista) {
      const p = x.p, c = CLASSES[p.classe], onde = defIlha(p.ilha || 0);
      box.appendChild(cartaoClasse(p.classe, visualEquip(p), limparNome(p.nome), [`${c.ic} ${c.nome} · Nv ${p.hab.combate.nv}`, onde ? onde.nome : ''], x === sel, () => { sel = x; desenhar(); }));
    }
    area.appendChild(box);
    const jogar = botao(`Jogar com ${limparNome(sel.p.nome)}`, () => { usarVaga(sel.v); iniciarJogo(sel.p); }); jogar.style.cssText = LARG_INICIO + ';margin-top:0';
    area.appendChild(jogar);
    const bs = el('div', '', 'botoes'); bs.style.cssText = LARG_INICIO;
    bs.appendChild(botao('Criar personagem', () => criarPersonagem(area), true, lista.length >= MAX_PERSONAGENS));
    bs.appendChild(botao('Apagar', () => { if (apagarPersonagem(sel.v)) telaInicio(); }, true));
    area.appendChild(bs);
  };
  desenhar();
}
function criarPersonagem(area) {
  const temOutros = listarPersonagens().length > 0;
  let classe = 'guerreiro';
  area.innerHTML = '';
  area.appendChild(el('p', temOutros ? 'O personagem novo começa do zero. Os outros continuam guardados.' : 'Explore ilhas, cace monstros, colete recursos e forje equipamentos lendários.', 'peq'));
  const nome = el('input'); nome.placeholder = 'Nome do personagem'; nome.maxLength = 14;
  area.appendChild(nome);
  const box = el('div', '', 'classes');
  const desenharClasses = () => {
    box.innerHTML = '';
    for (const k in CLASSES) {
      const c = CLASSES[k];
      box.appendChild(cartaoClasse(k, {}, c.nome, [c.desc, `Habilidade: ${c.habilidade.ic} ${c.habilidade.nome}`], k === classe, () => { classe = k; desenharClasses(); }));
    }
  };
  desenharClasses();
  area.appendChild(box);
  const criar = botao('Começar aventura', () => {
    const n = nome.value.trim() && limparNome(nome.value), v = vagaLivre();
    if (!n) { nome.focus(); nome.style.borderColor = '#f87171'; return; }
    if (v < 0) return;
    usarVaga(v);
    iniciarJogo(novoPersonagem(n, classe));
  });
  criar.style.cssText = LARG_INICIO + ';margin-top:0';
  area.appendChild(criar);
  if (temOutros) { const vt = botao('Voltar', () => escolherPersonagem(area), true); vt.style.cssText = LARG_INICIO; area.appendChild(vt); }
}
