'use strict';
// =====================================================================
//  Mapa do Barco: as 14 ilhas do jogo numa rota que sobe até a Coroa da
//  Aurora e, dali para o norte, o Atlas (regras em atlas.js). Arrastar anda,
//  dois dedos aproximam e um toque escolhe a ilha.
// =====================================================================

const MAPA = { dx: 170, dy: 150, zMin: 0.35, zMax: 1.5 };
let camMapa = null; // fica guardada enquanto o jogo está aberto
const posIlha = (i) => { const k = ILHAS.length - 1 - i; return { x: Math.round(Math.sin(k * 1.05) * 150), y: k * 118 }; };
function posNo(q, r) {
  if (!r) return posIlha(ILHAS.length - 1);
  return { x: Math.round(q * MAPA.dx + (sorteNo(q, r, 5) - 0.5) * 62), y: Math.round(-r * MAPA.dy + (sorteNo(q, r, 6) - 0.5) * 46) };
}

// ilha em miniatura, com as cores e as árvores do tema
function spriteIlhaMapa(tema, v) {
  const d = ILHAS[tema];
  return spriteVox(`M${tema}_${v}`, () => {
    const m = new Vox(46, 34), c = d.cores, R = RECURSOS[d.recursos.arvore], P2 = RECURSOS[d.recursos.rocha], L = 30 + v * 2;
    // camada redonda com a costa recortada
    const r = rngSemente(tema * 31 + v), f1 = r() * 6, f2 = r() * 6;
    const camada = (raio, z, a, cor) => { for (let y = -20; y < 20; y++) for (let x = -20; x < 20; x++) { const t = Math.atan2(y, x); if (Math.hypot(x + 0.5, y + 0.5) < raio * (1 + 0.12 * Math.sin(t * 3 + f1) + 0.08 * Math.sin(t * 5 + f2))) m.b(x, y, z, 1, 1, a, cor, 0.14); } };
    camada(L / 2 + 1, 0, 2, c.areia); camada(L / 2 - 2, 2, 2, c.grama[0]);
    m.massa(-9, -10, 4, 14, 13, 3, c.grama[1], 0.16, 0.8, v + 5);
    const pedra = P2.pedra || '#7f88a6';
    m.massa(-8, -9, 7, 9, 9, 5, pedra, 0.14, 0.7, v); m.massa(-6, -7, 12, 5, 5, 4, corEsc(pedra, 1.15), 0.12, 0.6, v + 1); m.luz(-4, -5, 16, 2, 2, 1, P2.cor || '#ffd9a0');
    const copa = R.cor || ['#33883a', '#2c6f8a', '#c2461f', '#f0a83a'][tema] || '#33883a', tr = R.tronco || '#7a4e30';
    for (const [x, y, h] of [[5, -8, 4], [9, 0, 3], [-9, 6, 4], [2, 8, 3], [-3, 9, 5]].slice(0, 4 + v % 2)) {
      m.b(x, y, 4, 1, 1, h, tr);
      if (R.copa === 'pinheiro' || tema === 1) { m.b(x - 2, y - 2, 3 + h, 5, 5, 2, copa, 0.16); m.b(x - 1, y - 1, 5 + h, 3, 3, 2, corEsc(copa, 1.15), 0.12); m.b(x, y, 7 + h, 1, 1, 1, R.ponta || corEsc(copa, 1.3)); }
      else if (R.copa === 'palmeira') { m.b(x - 3, y, 4 + h, 7, 1, 1, copa, 0.16); m.b(x, y - 3, 4 + h, 1, 7, 1, copa, 0.16); m.b(x - 1, y - 1, 5 + h, 3, 3, 1, corEsc(copa, 1.2)); }
      else m.massa(x - 2, y - 2, 3 + h, 5, 5, 4, copa, 0.2, 0.7, x + 20);
    }
    if (d.cidade) for (const [x, y, k] of [[4, -2, 5], [8, -4, 7], [0, 5, 4]]) { m.b(x, y, 4, 3, 3, k, '#e8dcc8', 0.08); m.b(x, y, 4 + k, 3, 3, 1, '#c8505a', 0.1); }
    return m;
  }, 0, 1.55, true);
}
// nuvem em pixels que cobre o que ainda não foi descoberto
const cacheNuvem = {};
function nuvemMapa(n) {
  if (cacheNuvem[n]) return cacheNuvem[n];
  const c = document.createElement('canvas'), g = c.getContext('2d'), r = rngSemente(700 + n); c.width = 56; c.height = 40;
  const bolas = []; for (let k = 0; k < 9; k++) bolas.push([10 + r() * 36, 13 + r() * 16, 6 + r() * 6]);
  for (let y = 0; y < 40; y++) for (let x = 0; x < 56; x++) {
    const den = (dy) => bolas.some(([a, b, q]) => Math.hypot(x - a, (y + dy - b) * 1.25) < q);
    if (!den(0)) continue;
    g.fillStyle = !den(-3) ? '#7f9bd0' : !den(3) ? '#3c5590' : '#5975b2'; g.fillRect(x, y, 1, 1);
  }
  return (cacheNuvem[n] = c);
}

// o que existe em volta da câmera: pontos vencidos, abertos e escondidos
function noEstado(q, r) { return noVencido(q, r) ? 'vencida' : P.atlas.aberto && noAberto(q, r) ? 'aberta' : 'nevoa'; }
function centrarMapa() {
  const v = P.atlas.viagem, ks = Object.keys(P.atlas.feitas);
  let p;
  if (ehAtlas(ilha.idx) && v) p = posNo(...lerNo(v.no));
  else if (P.atlas.aberto) { p = ks.length ? posNo(...lerNo(ks[ks.length - 1])) : { x: 0, y: -90 }; }
  else p = posIlha(ehAbismo(ilha.idx) ? casaDoAtlas() : ilha.idx);
  camMapa = { x: p.x, y: p.y, z: camMapa ? camMapa.z : 0.72 };
}

function renderMapa(corpo, pa) {
  const v = P.atlas.viagem;
  if (rede.modo === 'cliente') corpo.appendChild(el('div', '🌐 Você está num grupo: só o anfitrião escolhe a ilha, e todos viajam juntos.', 'cartao'));
  if (v && !v.venceu && ilha.idx !== v.i) {
    const c = el('div', `<b>Viagem aberta: ${sorteIlha(sementeNo(...lerNo(v.no))).nome}, grau ${lerIdxAtlas(v.i).g}</b><div class="peq">A Carta já foi usada. Os monstros derrotados continuam derrotados, e o chefe está com a vida cheia.</div>`, 'cartao'), b = el('div', '', 'botoes');
    b.appendChild(botao('Continuar a viagem', () => { fecharPainel(); continuarViagem(); }, false, rede.modo === 'cliente')); c.appendChild(b); corpo.appendChild(c);
  }
  if (!camMapa) centrarMapa();
  const cx = el('div', '', 'arvore mapa'), tela = document.createElement('canvas'), R = Math.min(2, DPR);
  cx.appendChild(tela); corpo.appendChild(cx);
  const L = cx.clientWidth, A = cx.clientHeight, g = tela.getContext('2d');
  tela.width = L * R; tela.height = A * R; tela.style.width = L + 'px'; tela.style.height = A + 'px';
  // limites: a rota das ilhas ao sul e um pouco além do que já foi descoberto
  let x0 = -260, x1 = 260, y0 = -MAPA.dy, y1 = posIlha(0).y + 60;
  for (const k in P.atlas.feitas) { const p = posNo(...lerNo(k)); x0 = Math.min(x0, p.x - 260); x1 = Math.max(x1, p.x + 260); y0 = Math.min(y0, p.y - 240); }
  const ajustar = () => {
    camMapa.z = Math.max(MAPA.zMin, Math.min(MAPA.zMax, camMapa.z));
    camMapa.x = Math.max(x0, Math.min(x1, camMapa.x)); camMapa.y = Math.max(y0, Math.min(y1, camMapa.y));
  };
  const zoom = (f, px, py) => {
    const z0 = camMapa.z, z = Math.max(MAPA.zMin, Math.min(MAPA.zMax, z0 * f)), dx = px - L / 2, dy = py - A / 2;
    camMapa.x += dx / z0 - dx / z; camMapa.y += dy / z0 - dy / z; camMapa.z = z; ajustar();
  };
  controlesArvore(tela, zoom, ajustar, (px, py) => {
    const x = camMapa.x + (px - L / 2) / camMapa.z, y = camMapa.y + (py - A / 2) / camMapa.z;
    let m = null, md = Math.max(52, 30 / camMapa.z);
    const ver = (p, s) => { const d = Math.hypot(p.x - x, p.y - 8 - y); if (d < md) { md = d; m = s; } };
    ILHAS.forEach((_, i) => ver(posIlha(i), { ilha: i }));
    const q0 = Math.round(x / MAPA.dx), r0 = Math.round(-y / MAPA.dy);
    for (let q = q0 - 1; q <= q0 + 1; q++) for (let r = Math.max(1, r0 - 1); r <= r0 + 1; r++) if (noEstado(q, r) !== 'nevoa') ver(posNo(q, r), { no: [q, r] });
    if (m) { pa.selMapa = m; tocarSom('botao'); redesenharPainel(); }
  }, () => camMapa);
  ajustar();
  let ult = 0;
  const quadro = (t) => { // ondas e barco se mexem devagar
    if (!tela.isConnected) return;
    if (t - ult > 45) { ult = t; desenharMapa(g, R, L, A, pa.selMapa, t); }
    requestAnimationFrame(quadro);
  };
  desenharMapa(g, R, L, A, pa.selMapa, performance.now()); requestAnimationFrame(quadro);

  const bz = el('div', '', 'botoes arvBt');
  bz.appendChild(botao('−', () => zoom(1 / 1.35, L / 2, A / 2), true));
  bz.appendChild(botao('+', () => zoom(1.35, L / 2, A / 2), true));
  bz.appendChild(botao(P.atlas.aberto ? 'Rotas' : 'Onde estou', () => { centrarMapa(); ajustar(); }, true));
  if (P.atlas.aberto) bz.appendChild(botao('Coroa', () => { camMapa.x = 0; camMapa.y = 0; ajustar(); }, true));
  corpo.appendChild(bz);
  corpo.appendChild(cartaoMapa(pa));
}

// ----- cartão da ilha escolhida -----
function cartaoMapa(pa) {
  const s = pa.selMapa, cli = rede.modo === 'cliente';
  if (!s) return el('div', `<div class="peq">${P.atlas.aberto ? 'Toque numa ilha de borda branca para abri-la com uma Carta. Cada vitória revela novas rotas, sem fim.' : `Toque numa ilha para viajar. Ao norte da Coroa da Aurora há mares que ninguém mapeou: vença ${MONSTROS[ILHAS[ILHAS.length - 1].chefe].nome} para abrir o Atlas.`}</div>`, 'cartao');
  if (s.ilha != null) {
    const i = s.ilha, d = ILHAS[i], lib = i < P.ilhasLib, aqui = i === ilha.idx;
    const c = el('div', `<div class="itnome">${d.nome}</div><div class="peq">Níveis ${d.nivel} · Chefe: ${MONSTROS[d.chefe].nome}${lib ? '' : ' · derrote o chefe da ilha anterior'}</div>`, 'cartao'), b = el('div', '', 'botoes');
    b.appendChild(botao(aqui ? 'Você está aqui' : lib ? 'Viajar' : '🔒 Fechada', () => { fecharPainel(); entrarIlha(i, true); salvar(); }, false, !lib || aqui || cli));
    c.appendChild(b); return c;
  }
  const [q, r] = s.no, so = sorteIlha(sementeNo(q, r)), tema = ILHAS[so.tema], v = P.atlas.viagem;
  const c = el('div', `<div class="itnome" style="color:#ffd75e">${so.nome}</div>
    <div class="peq">${tema.monstros.map(([m]) => MONSTROS[m].nome).join(', ')} · Chefe: <b>${MONSTROS[tema.chefe].nome}</b></div>
    <div style="margin-top:4px">${so.premio.ic} <b>${so.premio.nome}</b> <span class="peq">${so.premio.txt}</span></div>`, 'cartao');
  if (noVencido(q, r)) { c.appendChild(el('div', `⭐ Vencida no grau ${P.atlas.feitas[chaveNo(q, r)]}.`, 'peq')); return c; }
  if (cli) return c;
  c.appendChild(el('div', '<b>Escolha a Carta</b>')).style.marginTop = '10px';
  const carta = escolhaDeCarta(c, pa), b = el('div', '', 'botoes');
  b.appendChild(botao(`⛵ Zarpar (grau ${carta.g})`, () => {
    if (v && !v.venceu && !confirm('Você tem uma viagem aberta. Zarpar agora fecha aquela ilha, e a Carta dela se perde. Continuar?')) return;
    pa.selMapa = null; fecharPainel(); zarpar(q, r, carta);
  }));
  c.appendChild(b);
  c.appendChild(el('div', 'Uma vida só: se você cair, a Carta se perde. O que já pegou continua seu.', 'peq'));
  return c;
}

// ----- Cartas: grade para escolher e detalhes da escolhida -----
function escolhaDeCarta(corpo, pa) {
  const l = listaCartas(), MAX = 12, vis = pa.todasCartas ? l : l.slice(0, MAX);
  let sel = l.find((c) => c.g === pa.cartaG && c.m === pa.cartaM && !!c.livre === !!pa.cartaL) || l[0];
  if (!vis.includes(sel)) vis.push(sel);
  const g = el('div', '', 'cartas');
  for (const c of vis) {
    const b = el('button', `<small>GRAU</small><b>${c.g}</b><i>${perigosDe(c.m).map((p) => p.ic).join('') || '&nbsp;'}</i><span>${c.livre ? 'grátis' : '×' + c.q}</span>`, 'carta' + (c === sel ? ' on' : '') + (c.m ? ' per' : ''));
    b.onclick = () => { pa.cartaG = c.g; pa.cartaM = c.m; pa.cartaL = !!c.livre; tocarSom('botao'); redesenharPainel(); };
    g.appendChild(b);
  }
  corpo.appendChild(g);
  if (l.length > MAX) corpo.appendChild(botao(pa.todasCartas ? 'Mostrar menos' : `Ver todas (${l.length})`, () => { pa.todasCartas = !pa.todasCartas; redesenharPainel(); }, true));
  const per = perigosDe(sel.m), custo = custoCarta(sel.g);
  const d = el('div', `<div>Monstros de nível <b>${NV_GRAU(sel.g)}</b> · itens de <b>grau ${sel.g}</b>${per.length ? ` · <b style="color:#4ade80">+${premioPerigos(sel.m)}% de prêmios</b>` : ''}</div>
    ${per.map((p) => `<div style="color:#ff9a9a">${p.ic} ${p.txt}</div>`).join('')}`);
  d.style.marginTop = '8px'; corpo.appendChild(d);
  if (sel.livre) d.appendChild(el('div', sel.g > 1 ? 'Ponto seguro: esta Carta nunca acaba.' : 'Esta Carta nunca acaba. A cada 10 graus vencidos, o ponto seguro sobe.', 'peq'));
  else {
    d.appendChild(el('div', `${per.length ? 'Reforjar troca os perigos.' : 'Reforjar põe de 1 a 3 perigos na Carta, em troca de mais prêmios.'} ${htmlCusto(custo)}`, 'peq'));
    const bs = el('div', '', 'botoes');
    bs.appendChild(botao('🔨 Reforjar Carta', () => { const { g: gr } = sel; pa.cartaM = reforjarCarta(gr, sel.m); pa.cartaG = gr; pa.cartaL = false; redesenharPainel(); }, true, !podePagar(custo)));
    d.appendChild(bs);
  }
  return sel;
}
function renderCartas(corpo, pa) {
  const A = P.atlas, n = Object.keys(A.feitas).length;
  corpo.appendChild(el('div', `<b>Suas Cartas</b><div class="peq">Cada Carta abre uma ilha do Atlas. Os monstros de lá soltam mais Cartas, e o chefe sempre deixa uma do grau seguinte. Elas não ocupam a mochila.</div>
    <div style="margin-top:6px">Ilhas vencidas: <b>${n}</b> · Maior grau: <b>${A.max || '-'}</b></div>`, 'cartao'));
  const c = el('div', '', 'cartao'); corpo.appendChild(c);
  escolhaDeCarta(c, pa);
}

// ----- desenho -----
function desenharMapa(g, R, L, A, sel, t) {
  const c = camMapa, z = c.z, X0 = c.x - L / 2 / z, X1 = c.x + L / 2 / z, Y0 = c.y - A / 2 / z, Y1 = c.y + A / 2 / z;
  const ve = (p) => p.x > X0 - 90 && p.x < X1 + 90 && p.y > Y0 - 90 && p.y < Y1 + 90;
  g.setTransform(R, 0, 0, R, 0, 0); g.imageSmoothingEnabled = true;
  const mar = g.createLinearGradient(0, 0, 0, A); mar.addColorStop(0, '#123566'); mar.addColorStop(1, '#1a5a8c'); g.fillStyle = mar; g.fillRect(0, 0, L, A);
  g.setTransform(R * z, 0, 0, R * z, R * (L / 2 - c.x * z), R * (A / 2 - c.y * z));
  // linhas de navegação
  g.strokeStyle = 'rgba(160,205,255,.13)'; g.lineWidth = 1 / z; g.beginPath();
  for (let x = Math.ceil(X0 / 240) * 240; x < X1; x += 240) { g.moveTo(x, Y0); g.lineTo(x, Y1); }
  for (let y = Math.ceil(Y0 / 240) * 240; y < Y1; y += 240) { g.moveTo(X0, y); g.lineTo(X1, y); }
  g.stroke();
  // ondinhas
  g.fillStyle = 'rgba(190,230,255,.3)';
  for (let j = Math.floor(Y0 / 58); j <= Y1 / 58; j++) for (let i = Math.floor(X0 / 76); i <= X1 / 76; i++) {
    const h = hashVox(i & 1023, j & 1023, 11), f = Math.sin(t / 900 + h * 6.3);
    if (h < 0.35 || f < -0.2) continue;
    const x = Math.round((i + h) * 76 + f * 4), y = Math.round((j + hashVox(j & 1023, i & 1023, 4)) * 58);
    g.fillRect(x, y, 5, 2); g.fillRect(x + 5, y - 2, 5, 2); g.fillRect(x + 10, y, 5, 2);
  }
  const rota = (a, b, tipo) => {
    if (!ve(a) && !ve(b)) return;
    const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.12, my = (a.y + b.y) / 2 - (b.x - a.x) * 0.12;
    g.setLineDash(tipo === 'feita' ? [] : [9, 8]); g.lineCap = 'round';
    g.beginPath(); g.moveTo(a.x, a.y + 6); g.quadraticCurveTo(mx, my + 6, b.x, b.y + 6);
    g.strokeStyle = 'rgba(6,18,44,.55)'; g.lineWidth = tipo === 'feita' ? 7 : 6; g.stroke();
    g.strokeStyle = tipo === 'feita' ? '#ffd75e' : tipo === 'aberta' ? '#ffffff' : 'rgba(150,180,220,.4)'; g.lineWidth = tipo === 'feita' ? 3 : 2.6;
    if (tipo === 'aberta') g.lineDashOffset = -t / 60;
    g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
  };
  for (let i = 1; i < ILHAS.length; i++) rota(posIlha(i - 1), posIlha(i), i < P.ilhasLib ? 'feita' : 'fechada');
  // pontos do Atlas que aparecem na tela
  const nos = [], q0 = Math.floor(X0 / MAPA.dx) - 1, q1 = Math.ceil(X1 / MAPA.dx) + 1, r0 = Math.max(1, Math.floor(-Y1 / MAPA.dy) - 1), r1 = Math.ceil(-Y0 / MAPA.dy) + 1;
  for (let r = r1; r >= r0; r--) for (let q = q0; q <= q1; q++) nos.push({ q, r, e: noEstado(q, r), p: posNo(q, r) });
  for (const n of nos) if (n.e !== 'nevoa') for (const [a, b] of vizinhosDoNo(n.q, n.r)) {
    const e = noEstado(a, b);
    if (e === 'nevoa' || (n.e === 'aberta' && e === 'aberta')) continue;
    if (e === 'vencida' && n.e === 'vencida') { if (b < n.r || (b === n.r && a < n.q)) rota(posNo(a, b), n.p, 'feita'); }
    else if (n.e === 'aberta') rota(posNo(a, b), n.p, 'aberta');
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const escreve = (txt, x, y, cor, tam) => { g.font = `${tam}px "Jersey 15", system-ui, sans-serif`; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#081226'; g.strokeText(txt, x, y); g.fillStyle = cor; g.fillText(txt, x, y); };
  const ilhota = (p, tema, v, o) => {
    if (!ve(p)) return;
    const s = spriteIlhaMapa(tema, v), k = (o.esc || 1) / s.res;
    g.fillStyle = 'rgba(170,225,255,.22)'; g.beginPath(); g.ellipse(p.x, p.y + 4, 54, 27, 0, 0, Math.PI * 2); g.fill(); // água rasa
    if (o.anel) { g.strokeStyle = o.anel; g.lineWidth = o.grosso || 3; g.beginPath(); g.ellipse(p.x, p.y + 4, 56 + (o.pulso || 0), 28 + (o.pulso || 0) / 2, 0, 0, Math.PI * 2); g.stroke(); }
    if (o.apagada) g.globalAlpha = 0.45;
    g.drawImage(s.cv, p.x - s.ox * k, p.y - s.oy * k, s.cv.width * k, s.cv.height * k); g.globalAlpha = 1;
  };
  // névoa sobre o que falta descobrir
  for (const n of nos) if (n.e === 'nevoa') for (let k = 0; k < 3; k++) {
    const h = sorteNo(n.q, n.r, 20 + k), cv2 = nuvemMapa((h * 5) | 0), x = n.p.x + [-44, 42, 0][k] + Math.sin(t / 4000 + h * 9) * 9, y = n.p.y + [-30, -8, 40][k];
    g.globalAlpha = 0.72; g.imageSmoothingEnabled = false; g.drawImage(cv2, x - 84, y - 60, 168, 120); g.imageSmoothingEnabled = true; g.globalAlpha = 1;
  }
  const pulso = Math.sin(t / 330) * 3;
  nos.forEach((n) => {
    if (n.e === 'nevoa') return;
    const s = sementeNo(n.q, n.r), so = sorteIlha(s), escolhida = sel && sel.no && mesmoNo(sel.no, n.q, n.r), ab = n.e === 'aberta';
    ilhota(n.p, so.tema, s % 3, { anel: escolhida ? '#7ee6f2' : ab ? '#ffffff' : '#ffd75e', grosso: escolhida ? 5 : 2.5, pulso: ab ? pulso : 0 });
    if (!ve(n.p)) return;
    if (z > 0.55 || escolhida) escreve(so.nome, n.p.x, n.p.y + 44, ab ? '#ffffff' : '#ffe9a0', 18);
    if (ab) { // etiqueta do prêmio
      const y = n.p.y - 46 + pulso / 2; g.fillStyle = '#081226'; g.fillRect(n.p.x - 17, y - 16, 34, 32); g.fillStyle = '#24427a'; g.fillRect(n.p.x - 14, y - 13, 28, 26);
      g.font = '19px system-ui'; g.fillStyle = '#fff'; g.fillText(so.premio.ic, n.p.x, y + 1);
    } else if (z > 0.45) escreve(`★ ${P.atlas.feitas[chaveNo(n.q, n.r)]}`, n.p.x, n.p.y - 40, '#ffd75e', 20);
  });
  ILHAS.forEach((d, i) => {
    const p = posIlha(i), lib = i < P.ilhasLib, escolhida = sel && sel.ilha === i;
    if (!ve(p)) return;
    ilhota(p, i, i % 3, { apagada: !lib, anel: escolhida ? '#7ee6f2' : i === ILHAS.length - 1 && lib ? '#c79bff' : null, grosso: escolhida ? 5 : 3 });
    if (z > 0.45 || escolhida) escreve(d.nome, p.x, p.y + 44, lib ? '#e8f0ff' : '#8fa6cf', 18);
    if (!lib) { g.font = '20px system-ui'; g.fillStyle = '#fff'; g.fillText('🔒', p.x, p.y - 8); }
  });
  // o barco, onde o jogador está
  const vg = P.atlas.viagem, eu = ehAtlas(ilha.idx) ? (vg ? posNo(...lerNo(vg.no)) : null) : posIlha(ehAbismo(ilha.idx) ? casaDoAtlas() : ilha.idx);
  if (eu && ve(eu)) { const s = spritePredio('barco'), k = 0.55 / s.res; g.drawImage(s.cv, eu.x + 46 - s.ox * k, eu.y + 18 + Math.sin(t / 600) * 2 - s.oy * k, s.cv.width * k, s.cv.height * k); }
  // rosa dos ventos, presa no canto
  g.setTransform(R, 0, 0, R, R * (L - 36), R * (A - 34));
  g.fillStyle = 'rgba(8,18,38,.6)'; g.beginPath(); g.arc(0, 0, 27, 0, 7); g.fill(); g.strokeStyle = '#c9a24a'; g.lineWidth = 2; g.stroke();
  for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * Math.PI / 4); const r = k % 2 ? 13 : 22; g.fillStyle = k === 0 ? '#ff5a6a' : k % 2 ? '#8a6a2a' : '#ffe9a0'; g.beginPath(); g.moveTo(0, -r); g.lineTo(4, -4); g.lineTo(-4, -4); g.fill(); g.restore(); }
  escreve('N', 0, -27, '#ffffff', 16);
}
