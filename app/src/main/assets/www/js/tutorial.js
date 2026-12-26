'use strict';
// =====================================================================
//  Tutorial do Vovô Tobias: ensina o básico na Ilha da Alvorada.
//  P.tut é o passo atual; TUT_FIM quer dizer que terminou ou foi pulado.
//  Cada passo tem o texto, o que destacar (botão ou alvo no mundo) e o
//  que o completa: um feito (tipo) ou uma condição (feito()).
// =====================================================================
const TUT_FIM = 99;
const maisPerto = (l) => l.sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0];
const predioTut = (tipo) => { const p = ilha.predios.find((q) => q.tipo === tipo); return p && { x: p.x + 0.5, y: p.y + 0.5, alt: 100 }; };
const TUTORIAL = [
  { txt: 'Bem-vindo à Alvorada! Toque no chão para andar, ou arraste o dedo para usar o direcional.', feito: () => Math.hypot(P.x - ilha.doca.x - 0.5, P.y - ilha.doca.y - 0.5) > 2.5 },
  { txt: 'Ninguém se aventura sozinho por aqui. Toque em 🐾 e escolha um companheiro.', bt: 'btPet', feito: () => Object.keys(P.pets).length > 0 },
  { txt: 'Está vendo a gosma? Toque nela para atacar.', tipo: 'matar', alvo: () => { const m = maisPerto(ilha.mobs.filter((q) => !q.morto && q.mid === 'gosma')); return m && { x: m.x, y: m.y, alt: 46 }; } },
  { txt: 'Boa! O botão grande solta sua habilidade. Use em outra gosma.', bt: 'btHab', tipo: 'habilidade', alvo: () => { const m = maisPerto(ilha.mobs.filter((q) => !q.morto && q.mid === 'gosma')); return m && { x: m.x, y: m.y, alt: 46 }; } },
  { txt: 'Agora minere 2 cobres: toque numa rocha com veios laranja.', feito: () => qtdMat('cobre') >= 2, alvo: () => { const o = maisPerto(ilha.recursos.filter((q) => q.rid === 'rocha1' && q.cargas > 0)); return o && { x: o.x + 0.5, y: o.y + 0.5, alt: 50 }; } },
  { txt: 'Tome este gel, vai precisar. Toque duas vezes na 🔨 Forja e crie um Anel de Cobre.', tipo: 'forjar', alvo: () => predioTut('forja'), inicio: () => { if (qtdMat('gel') < 3) addMat('gel', 3 - qtdMat('gel')); } },
  { txt: 'Belo trabalho! Abra a 🎒 mochila, toque na peça nova e equipe.', bt: 'btMochila', feito: () => Object.keys(P.equip).length > 1 },
  { txt: 'Você está pronto! Venha falar comigo: tenho missões que rendem ouro e equipamentos.', feito: () => estadoMissoes(0).aceita || estadoMissoes(0).i > 0, alvo: () => predioTut('npc') },
];
const passoTutorial = () => (P && P.tut < TUTORIAL.length && ilha && ilha.idx === 0 ? TUTORIAL[P.tut] : null);

function tutorialFeito(tipo) {
  const t = passoTutorial();
  if (t && t.tipo === tipo) avancarTutorial();
}
function avancarTutorial() {
  P.tut++;
  tocarSom('missao');
  if (P.tut >= TUTORIAL.length) {
    P.tut = TUT_FIM;
    P.ouro += 50; addMat('pocao', 3);
    aviso('Tutorial completo!', '#ffd75e');
    log('Vovô Tobias deu 50 🪙 e 3 Poções de Vida. Passe em 🎁 para ver as missões do dia.', '#ffd75e');
  } else if (TUTORIAL[P.tut].inicio) TUTORIAL[P.tut].inicio();
  montarTutorial(); salvar();
}
function pularTutorial() {
  if (!confirm('Pular o tutorial?')) return;
  P.tut = TUT_FIM; montarTutorial(); salvar();
}
// cartão com a fala, no alto da tela
let tutMostrado = null;
function montarTutorial() {
  const t = passoTutorial(), c = $('tutorial');
  tutMostrado = t;
  document.querySelectorAll('.tutAlvo').forEach((e) => e.classList.remove('tutAlvo'));
  c.style.display = t ? 'flex' : 'none';
  c.innerHTML = '';
  if (!t) return;
  c.appendChild(telaVox(46, 60, (poe) => poe(spriteNpc(NPCS[0], false), 23, 56, 0.85)));
  const d = el('div', `<b>Vovô Tobias</b> <span class="peq">${P.tut + 1} de ${TUTORIAL.length}</span><div>${t.txt}</div>`);
  d.appendChild(botao('Pular', pularTutorial, true));
  c.appendChild(d);
  if (t.bt) $(t.bt).classList.add('tutAlvo');
}
function atualizarTutorial() {
  const t = passoTutorial();
  if (t !== tutMostrado) montarTutorial();
  if (t && t.feito && t.feito()) avancarTutorial();
}
// seta em cima do alvo; se ele estiver fora da tela, aponta a direção
function desenharSetaTutorial(tr) {
  const t = passoTutorial(), a = t && t.alvo && t.alvo();
  if (!a) return;
  const p = iso(a.x, a.y), pj = iso(P.x, P.y), pulo = Math.abs(Math.sin(tr / 260)) * 8;
  const fora = Math.abs(p.x - cam.x) > W / Z / 2 - 30 || p.y < cam.y - H / Z / 2 + 210 / Z || p.y > cam.y + H / Z / 2 - 110 / Z;
  ctx.save();
  if (fora) { const an = Math.atan2(p.y - pj.y, p.x - pj.x); ctx.translate(pj.x + Math.cos(an) * (62 + pulo), pj.y - 20 + Math.sin(an) * (52 + pulo)); ctx.rotate(an - Math.PI / 2); }
  else ctx.translate(p.x, p.y - a.alt - pulo);
  ctx.beginPath(); ctx.moveTo(-6, -22); ctx.lineTo(6, -22); ctx.lineTo(6, -8); ctx.lineTo(14, -8); ctx.lineTo(0, 8); ctx.lineTo(-14, -8); ctx.lineTo(-6, -8); ctx.closePath();
  ctx.fillStyle = '#ffd75e'; ctx.strokeStyle = '#071426'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fill();
  ctx.restore();
}
