'use strict';
// =====================================================================
//  Tela da árvore de passivas: arrastar, aproximar com dois dedos,
//  tocar num ponto e a lista dos Mestres.
// =====================================================================

const TIPO_NO = { p: '', n: 'Notável', m: 'Mestre', k: 'Essencial' };
const RAIO_NO = { inicio: 24, p: 14, n: 20, k: 24, m: 27 };
const LIMITE_ARV = (() => { const l = Object.values(NOS), v = (k, f) => f(...l.map((n) => n[k])); return { x0: v('x', Math.min) - 40, x1: v('x', Math.max) + 40, y0: v('y', Math.min) - 40, y1: v('y', Math.max) + 40 }; })();
// posição da câmera fica guardada enquanto o jogo está aberto
let camArv = null;
function centrarArvore(id, z) { camArv = { x: NOS[id].x, y: NOS[id].y, z: z || (camArv ? Math.max(0.6, camArv.z) : 0.8) }; }

function textoPassiva(af) {
  return Object.keys(af).map((k) => {
    const d = EFEITO_MESTRE[k], v = Math.round(af[k] * 10) / 10, s = d && d.t ? d.t(v).replace(/(\d)\.(\d)/g, '$1,$2') : `${v > 0 ? '+' : ''}${String(v).replace('.', ',')}${NOME_PASSIVA[k][1]} ${NOME_PASSIVA[k][0]}`;
    return `<div style="color:${v < 0 ? '#ff9a9a' : d && d.t ? '#ffe08a' : '#a5d8ff'}">${s}</div>`;
  }).join('');
}

function renderPassivas(corpo, pa) {
  const livres = pontosPassiva(), n = passivasGastas() + maestriaGasta(), total = Object.keys(NOS).length - SETORES.length;
  corpo.appendChild(el('div', `<b>Pontos de passiva: <span style="color:#fde047">${livres}</span></b> <span class="peq">${passivasGastas()} de ${total} aprendidos. Arraste para andar pela árvore e use dois dedos para aproximar.</span>`, 'peq'));
  if (!camArv) centrarArvore(inicioPassiva(P.classe), 0.8);
  const cx = el('div', '', 'arvore'), tela = document.createElement('canvas'), R = Math.min(2, DPR);
  cx.appendChild(tela); corpo.appendChild(cx);
  const L = cx.clientWidth, A = cx.clientHeight, g = tela.getContext('2d');
  tela.width = L * R; tela.height = A * R; tela.style.width = L + 'px'; tela.style.height = A + 'px';
  const minZ = Math.min(L / (LIMITE_ARV.x1 - LIMITE_ARV.x0), A / (LIMITE_ARV.y1 - LIMITE_ARV.y0));
  const cam2 = pa.noSel ? caminhoPassiva(pa.noSel) : [];
  let pedido = false;
  const pintar = () => { if (pedido) return; pedido = true; requestAnimationFrame(() => { pedido = false; if (tela.isConnected) desenharArvore(g, R, L, A, pa.noSel, cam2); }); };
  const ajustar = () => {
    camArv.z = Math.max(minZ, Math.min(1.6, camArv.z));
    camArv.x = Math.max(LIMITE_ARV.x0, Math.min(LIMITE_ARV.x1, camArv.x)); camArv.y = Math.max(LIMITE_ARV.y0, Math.min(LIMITE_ARV.y1, camArv.y));
    pintar();
  };
  // aproxima mantendo parado o ponto (px, py) da tela
  const zoom = (f, px, py) => {
    const z0 = camArv.z, z = Math.max(minZ, Math.min(1.6, z0 * f)), dx = px - L / 2, dy = py - A / 2;
    camArv.x += dx / z0 - dx / z; camArv.y += dy / z0 - dy / z; camArv.z = z; ajustar();
  };
  controlesArvore(tela, zoom, ajustar, (px, py) => {
    const x = camArv.x + (px - L / 2) / camArv.z, y = camArv.y + (py - A / 2) / camArv.z;
    let m = null, md = Math.max(26, 20 / camArv.z);
    for (const id in NOS) { const d = Math.hypot(NOS[id].x - x, NOS[id].y - y); if (d < md) { md = d; m = id; } }
    if (m) { pa.noSel = m; tocarSom('botao'); redesenharPainel(); }
  });
  ajustar();
  desenharArvore(g, R, L, A, pa.noSel, cam2);

  const bz = el('div', '', 'botoes arvBt');
  bz.appendChild(botao('−', () => zoom(1 / 1.4, L / 2, A / 2), true));
  bz.appendChild(botao('+', () => zoom(1.4, L / 2, A / 2), true));
  bz.appendChild(botao('Minha classe', () => { centrarArvore(inicioPassiva(P.classe), 0.8); ajustar(); }, true));
  bz.appendChild(botao(pa.verMestres ? 'Fechar lista' : '⭐ Mestres', () => { pa.verMestres = !pa.verMestres; redesenharPainel(); }, !pa.verMestres));
  corpo.appendChild(bz);

  const s = pa.noSel && NOS[pa.noSel], c = el('div', '', 'cartao');
  if (!s) c.innerHTML = '<div class="peq">Toque num ponto para ver o que ele faz. As <b>estrelas</b> no centro das rodas são os Mestres, que mudam o seu jeito de lutar. Os <b>losangos</b> dourados são fortes, mas cobram um preço.</div>';
  else if (s.tipo === 'inicio') c.innerHTML = `<div class="itnome">Início: ${CLASSES[s.classe].nome}</div>`;
  else {
    c.innerHTML = `<div class="itnome" style="color:${s.cor}">${s.nome}</div>${TIPO_NO[s.tipo] ? `<div class="peq">${TIPO_NO[s.tipo]}</div>` : ''}${textoPassiva(s.af)}`;
    const tem = temPassiva(s.id), q = cam2.length, bs = el('div', '', 'botoes');
    bs.appendChild(botao(tem ? 'Aprendida' : q > livres ? `Faltam ${q - livres} ponto${q - livres > 1 ? 's' : ''} (custa ${q})` : `Aprender${q > 1 ? ` o caminho (${q} pontos)` : ''}`, () => aprenderPassiva(s.id), false, tem || !q || q > livres));
    c.appendChild(bs);
  }
  corpo.appendChild(c);
  if (pa.verMestres) corpo.appendChild(listaMestres(pa));
  if (passivasGastas()) {
    const soma = {}; for (const id in P.passivas) for (const k in NOS[id].af) soma[k] = (soma[k] || 0) + NOS[id].af[k];
    const d = el('details', `<summary><b>Tudo o que a sua árvore dá</b></summary>${textoPassiva(soma)}`, 'cartao');
    d.open = !!pa.verSoma; d.ontoggle = () => { pa.verSoma = d.open; };
    corpo.appendChild(d);
  }
  renderMaestria(corpo);
  if (n) {
    const custo = P.arvV === 2 ? 100 + n * 20 : 0, bs = el('div', '', 'botoes');
    if (!custo) corpo.appendChild(el('div', '<b>A árvore cresceu!</b><div class="peq">Você pode refazer uma vez de graça e usar todos os pontos nos caminhos novos, inclusive os da Maestria.</div>', 'cartao'));
    bs.appendChild(botao(custo ? `Refazer a árvore (${fmt(custo)} 🪙)` : 'Refazer a árvore (grátis)', () => {
      if (P.ouro < custo) { log('Ouro insuficiente.', '#f87171'); return; }
      if (!confirm(`Devolver os ${n} pontos ${custo ? `por ${custo} de ouro` : 'de graça'}?`)) return;
      P.ouro -= custo; P.arvV = 2; P.passivas = {}; P.maestria = {}; recalcular(); salvar(); redesenharPainel();
    }, true));
    corpo.appendChild(bs);
  }
}

// Mestres e essenciais, do mais perto para o mais longe do que você já aprendeu
function listaMestres(pa) {
  const c = el('div', '<b>Mestres e essenciais</b><div class="peq">Do mais perto para o mais longe do seu caminho. Toque para ver na árvore.</div>', 'cartao');
  const l = Object.values(NOS).filter((n) => n.tipo === 'm' || n.tipo === 'k').map((n) => ({ n, q: temPassiva(n.id) ? 0 : caminhoPassiva(n.id).length })).sort((a, b) => a.q - b.q);
  for (const { n, q } of l) {
    const e = el('div', `<div class="ic">${NOME_PASSIVA[Object.keys(n.af)[0]][2]}</div><div class="info"><b style="color:${n.cor}">${n.nome}</b> <span class="peq">· ${q ? `${q} ponto${q > 1 ? 's' : ''}` : 'aprendido'}</span>${textoPassiva(n.af)}</div>`, 'lin');
    e.onclick = () => { pa.noSel = n.id; pa.verMestres = false; centrarArvore(n.id); tocarSom('botao'); redesenharPainel(); $('painelCorpo').scrollTop = 0; };
    c.appendChild(e);
  }
  return c;
}

// um dedo arrasta, dois aproximam, toque curto escolhe
function controlesArvore(tela, zoom, ajustar, tocar, camera) {
  const cam = camera || (() => camArv); // o mapa do Barco usa os mesmos controles
  const dedos = new Map(); let andou = 0, varios = false;
  const pos = (e) => { const b = tela.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  tela.onpointerdown = (e) => {
    if (!dedos.size) { andou = 0; varios = false; }
    dedos.set(e.pointerId, pos(e)); if (dedos.size > 1) varios = true;
    try { tela.setPointerCapture(e.pointerId); } catch (x) { /* o dedo já saiu */ }
  };
  tela.onpointermove = (e) => {
    const a = dedos.get(e.pointerId), b = pos(e);
    if (!a) return;
    if (dedos.size === 1) {
      andou += Math.hypot(b.x - a.x, b.y - a.y);
      if (andou > 8 || varios) { const c = cam(); c.x -= (b.x - a.x) / c.z; c.y -= (b.y - a.y) / c.z; ajustar(); }
    } else if (dedos.size === 2) {
      const o = [...dedos].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(a.x - o.x, a.y - o.y), d1 = Math.hypot(b.x - o.x, b.y - o.y);
      const c = cam(); c.x -= (b.x - a.x) / 2 / c.z; c.y -= (b.y - a.y) / 2 / c.z;
      zoom(d0 > 5 ? d1 / d0 : 1, (b.x + o.x) / 2, (b.y + o.y) / 2);
    }
    dedos.set(e.pointerId, b);
  };
  tela.onpointerup = (e) => { const p = pos(e); if (dedos.delete(e.pointerId) && !dedos.size && !varios && andou <= 8) tocar(p.x, p.y); };
  tela.onpointercancel = (e) => dedos.delete(e.pointerId);
  tela.onwheel = (e) => { e.preventDefault(); const p = pos(e); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, p.x, p.y); };
}

function formaNo(g, n, r) {
  g.beginPath();
  if (n.tipo === 'k') { g.moveTo(n.x, n.y - r); g.lineTo(n.x + r, n.y); g.lineTo(n.x, n.y + r); g.lineTo(n.x - r, n.y); }
  else if (n.tipo === 'n') { const k = r * 0.42; g.moveTo(n.x - k, n.y - r); g.lineTo(n.x + k, n.y - r); g.lineTo(n.x + r, n.y - k); g.lineTo(n.x + r, n.y + k); g.lineTo(n.x + k, n.y + r); g.lineTo(n.x - k, n.y + r); g.lineTo(n.x - r, n.y + k); g.lineTo(n.x - r, n.y - k); }
  else if (n.tipo === 'm') for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 - Math.PI / 2, q = k % 2 ? r * 0.78 : r; g.lineTo(n.x + Math.cos(a) * q, n.y + Math.sin(a) * q); }
  else g.arc(n.x, n.y, r, 0, Math.PI * 2);
  g.closePath();
}
function desenharArvore(g, R, L, A, sel, cam2) {
  const z = camArv.z, x0 = camArv.x - L / 2 / z - 40, x1 = camArv.x + L / 2 / z + 40, y0 = camArv.y - A / 2 / z - 40, y1 = camArv.y + A / 2 / z + 40;
  const ve = (n) => n.x > x0 && n.x < x1 && n.y > y0 && n.y < y1;
  g.setTransform(R, 0, 0, R, 0, 0); g.fillStyle = '#081226'; g.fillRect(0, 0, L, A);
  g.setTransform(R * z, 0, 0, R * z, R * (L / 2 - camArv.x * z), R * (A / 2 - camArv.y * z));
  // luz da cor de cada classe no fundo
  const luz = (x, y, r, cor) => { const f = g.createRadialGradient(x, y, 10, x, y, r); f.addColorStop(0, cor); f.addColorStop(1, 'rgba(8,18,38,0)'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); };
  luz(390, 390, 460, '#2a2270');
  for (const s of SETORES) luz(390 + Math.cos(s.ang) * 640, 390 + Math.sin(s.ang) * 640, 420, s.cor + '26');
  const vai = new Set(cam2);
  for (const id in NOS) for (const v of NOS[id].liga) if (id < v && (ve(NOS[id]) || ve(NOS[v]))) {
    const a = NOS[id], b = NOS[v], on = temPassiva(id) && temPassiva(v), cam = (vai.has(id) || temPassiva(id)) && (vai.has(v) || temPassiva(v));
    g.strokeStyle = on ? '#ffd75e' : cam ? '#7ee6f2' : '#34508c'; g.lineWidth = on ? 5 : cam ? 4.5 : 3;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const id in NOS) {
    const n = NOS[id];
    if (!ve(n)) continue;
    const on = temPassiva(id), forte = n.tipo === 'k' || n.tipo === 'm', r = RAIO_NO[n.tipo];
    formaNo(g, n, r);
    g.fillStyle = on ? corEsc(n.cor, 0.55) : vai.has(id) ? '#1d4a66' : n.tipo === 'm' ? '#1c1d55' : '#0d1c3c'; g.fill();
    g.lineWidth = id === sel ? 5 : forte ? 3.5 : 2.5; g.strokeStyle = id === sel ? '#ffffff' : on ? '#ffe9a0' : forte ? '#c9a24a' : n.cor; g.stroke();
    if (z < 0.45 && n.tipo === 'p') continue; // de longe, o desenho dos pontos pequenos não aparece
    g.globalAlpha = on || id === sel || vai.has(id) || n.tipo === 'm' ? 1 : 0.6;
    g.font = `${{ inicio: 24, p: 14, n: 19, k: 18, m: 24 }[n.tipo]}px system-ui`; g.fillStyle = '#fff';
    g.fillText(n.classe ? CLASSES[n.classe].ic : NOME_PASSIVA[Object.keys(n.af)[0]][2], n.x, n.y + 1); g.globalAlpha = 1;
  }
}
