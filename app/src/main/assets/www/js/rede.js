'use strict';
// =====================================================================
//  Multijogador na mesma rede Wi-Fi (sem servidor na internet)
//  Um celular abre a sala (anfitrião) e repassa as mensagens.
//  O anfitrião decide os monstros e eventos; os outros só mostram.
// =====================================================================
const rede = {
  modo: null,        // null | 'host' | 'cliente'
  ws: null, id: null, hostId: null,
  jogadores: {},     // id -> { n, c, v, x, y, h, hm, i, pc, ... }
  endereco: '', status: '', salas: null, buscando: false, ipDigitado: '',
  tEnvio: 0, tMobs: 0, tMundo: 0, silencio: 0,
};
const PORTA_LAN = 41700;
const temAndroid = () => typeof Android !== 'undefined' && !!Android.criarSala;
function meuId() { return rede.id != null ? rede.id : 'eu'; }
function redeEnviar(o) { if (rede.ws && rede.ws.readyState === 1) rede.ws.send(JSON.stringify(o)); }
function qtdJogadores() { return Object.keys(rede.jogadores).length + 1; }

// ----- conexão -----
function criarSala() {
  if (!temAndroid()) { log('Criar sala só funciona no app do celular.', '#f87171'); return; }
  const r = Android.criarSala(P.nome);
  if (!r) { log('Não consegui abrir a sala. O Wi-Fi está ligado?', '#f87171'); return; }
  rede.endereco = r;
  conectar('127.0.0.1:' + r.split(':').pop(), 'host');
}

function conectar(end, modo) {
  sairDaSala(true);
  end = String(end).trim();
  if (!/:\d+$/.test(end)) end += ':' + PORTA_LAN;
  let ws;
  try { ws = new WebSocket('ws://' + end); } catch (e) { log('Endereço inválido.', '#f87171'); return; }
  rede.ws = ws; rede.modo = modo; rede.jogadores = {}; rede.status = 'conectando'; rede.id = null; rede.hostId = null; rede.silencio = 0;
  ws.onmessage = (e) => receber(e.data);
  ws.onclose = () => {
    if (rede.ws !== ws) return;
    const era = rede.modo, falhou = rede.status === 'conectando';
    rede.ws = null;
    fimDaRede();
    if (falhou) log(`Não consegui entrar na sala (${end}).`, '#f87171');
    else if (era === 'cliente') { log('A sala foi fechada ou a conexão caiu. Você continua jogando sozinho.', '#fde68a'); aviso('Desconectado', '#fde68a'); }
    if (era === 'host' && temAndroid()) Android.fecharSala();
    atualizarPainelRede();
  };
  setTimeout(() => { if (rede.ws === ws && rede.status === 'conectando') ws.close(); }, 6000);
  atualizarPainelRede();
}

function sairDaSala(silencioso) {
  const ws = rede.ws, era = rede.modo;
  if (!era) return;
  rede.ws = null;
  if (ws) try { ws.close(); } catch (e) { /* já fechada */ }
  if (era === 'host' && temAndroid()) Android.fecharSala();
  fimDaRede();
  if (!silencioso) log(era === 'host' ? 'Você fechou a sala.' : 'Você saiu da sala.', '#fde68a');
  atualizarPainelRede();
}

function fimDaRede() {
  const eraCliente = rede.modo === 'cliente';
  rede.modo = null; rede.id = null; rede.hostId = null; rede.jogadores = {}; rede.status = ''; rede.endereco = '';
  if (eraCliente && ilha) {
    // volta a cuidar dos monstros sozinho
    if (evento) encerrarEvento();
    for (const m of ilha.mobs) { m.estado = 'parado'; m.espera = rnd(1, 3); m.nx = null; if (m.morto && !(m.volta > 0)) m.volta = 5; }
    if (ilha.def.atlas) voltarParaCasa(); // a Carta era do anfitrião
  }
}

// ----- mensagens -----
function receber(bruto) {
  const k = bruto.indexOf('|');
  const de = Number(bruto.slice(0, k));
  let o;
  try { o = JSON.parse(bruto.slice(k + 1)); } catch (e) { return; }
  if (o.t === 'mobs' || o.t === 'mundo') rede.silencio = 0;
  if (!P || !ilha) return;
  if (o.t === 'p') { if (!temChave(CLASSES, o.c)) return; o.n = limparNome(o.n); o.v = Math.floor(+o.v) || 1; }
  switch (o.t) {
    case '_id':
      rede.id = o.id; rede.status = 'ok';
      rodando = true; // em grupo o jogo não pausa
      enviarEstado();
      if (rede.modo === 'host') {
        log(`🌐 Sala aberta! Os amigos no mesmo Wi-Fi podem entrar. IP: ${rede.endereco}`, '#86efac');
        aviso('🌐 Sala aberta!', '#86efac');
      } else { log('🌐 Você entrou na sala! Vocês jogam na ilha do anfitrião.', '#86efac'); aviso('🌐 Conectado!', '#86efac'); }
      atualizarPainelRede();
      break;
    case '_entrou':
      if (rede.modo === 'host') { enviarMundo(); if (evento) redeEnviar(dadosEvento()); }
      enviarEstado();
      break;
    case '_saiu': {
      const r = rede.jogadores[o.id];
      if (r) log(`🌐 ${r.n} saiu do grupo.`, '#fde68a');
      delete rede.jogadores[o.id];
      atualizarPainelRede();
      break;
    }
    case 'p': {
      let r = rede.jogadores[de];
      const novo = !r;
      if (novo) { r = rede.jogadores[de] = { anda: 0, animAtq: 0, falaT: 0 }; }
      if (r.x == null || r.i !== o.i || Math.hypot(o.x - r.x, o.y - r.y) > 4) { r.x = o.x; r.y = o.y; }
      Object.assign(r, { n: o.n, c: o.c, v: o.v, tx: o.x, ty: o.y, dir: o.d, andando: !!o.a, h: o.h, hm: o.hm, i: o.i, pc: o.pc, eq: o.eq, nome: o.n, classe: o.c });
      if (o.k) r.animAtq = 0.2;
      if (Array.isArray(o.pt) && Object.prototype.hasOwnProperty.call(PETS, o.pt[0]) && o.pt.slice(1, 4).every(Number.isFinite)) {
        const [id, nv, x, y] = o.pt;
        if (!r.pet || r.pet.id !== id || Math.hypot(x - r.pet.x, y - r.pet.y) > 5) r.pet = { id, x, y };
        r.pet.nv = nv; r.pet.tx = x; r.pet.ty = y;
      } else r.pet = null;
      if (novo) { log(`🌐 ${o.n} (${CLASSES[o.c] ? CLASSES[o.c].nome : ''} Nv ${o.v}) entrou no grupo!`, '#86efac'); atualizarPainelRede(); }
      break;
    }
    case 'mundo':
      if (rede.modo !== 'cliente') break;
      rede.hostId = de;
      if (o.rel != null) P.relogio = o.rel;
      if (ilha.idx !== o.ilha) { fecharPainelSeBarco(); entrarIlha(o.ilha, true); }
      break;
    case 'mobs':
      if (rede.modo === 'cliente' && o.i === ilha.idx) aplicarMobs(o.m);
      break;
    case 'dano': {
      if (rede.modo !== 'host') break;
      const r = rede.jogadores[de];
      if (!r || r.i !== ilha.idx) break;
      const m = ilha.mobs.find((q) => q.uid === o.u);
      if (m && !m.morto) aplicarDano(m, Math.max(0, Math.min(1e12, +o.d || 0)), de);
      break;
    }
    case 'atordoar': {
      if (rede.modo !== 'host' || o.i !== ilha.idx || !(o.s > 0)) break;
      const m = ilha.mobs.find((q) => q.uid === o.u);
      if (m) atordoar(m, Math.min(3, o.s), !!o.g, true);
      break;
    }
    case 'morte': {
      if (rede.modo !== 'cliente') break;
      const m = ilha.mobs.find((q) => q.uid === o.u);
      if (!m || m.morto) break;
      m.morto = true; m.hp = 0; m.volta = m.chefe ? 180 : 25;
      if (m.chefe) cancelarGolpes(m.uid);
      efeitoMorte(m);
      if (P.alvo && P.alvo.m === m) P.alvo = null;
      if (o.ids && o.ids.includes(rede.id)) recompensas(m);
      break;
    }
    case 'cura':
      if (o.i === ilha.idx && o.q > 0 && Math.hypot(o.x - P.x, o.y - P.y) < Math.min(6, +o.r || 0)) curarJogador(Math.min(Math.round(o.q), Math.round(ATR.vidaMax * 0.4)));
      break;
    case 'golpe':
      if (rede.modo === 'cliente') golpeDaRede(o);
      break;
    case 'golpeFim':
      if (rede.modo === 'cliente' && o.i === ilha.idx) cancelarGolpes(o.u);
      break;
    case 'acerto':
      if (o.para === rede.id) levarDano(+o.d || 0);
      break;
    case 'evento':
      if (rede.modo === 'cliente') iniciarEvento(o);
      break;
    case 'fimEvento':
      if (rede.modo === 'cliente' && evento) encerrarEvento();
      break;
    case 'efeito':
      if (o.i === ilha.idx) { if (!Number.isFinite(o.x) || !Number.isFinite(o.y)) break; if (['guerreiro', 'mago', 'arqueiro'].includes(o.tipo)) ilha.efeitos.push({ tipo: o.tipo, x: o.x, y: o.y, t: 0.5, r: o.r }); efeitoHabilidade(o.tipo, o.x, o.y, o.r, o); if (temChave(ZONAS, o.tipo) && (!ZONAS[o.tipo].segue || rede.jogadores[de])) porZona(o.tipo, o.x, o.y, Math.min(5, +o.r || 0), 0, ZONAS[o.tipo].segue ? rede.jogadores[de] : null, false); }
      break;
    case 'chat': {
      const r = rede.jogadores[de];
      const txt = String(o.txt || '').slice(0, 80);
      if (!txt) break;
      log(`💬 ${r ? r.n : '?'}: ${txt}`, '#e0f2fe');
      if (r) { r.fala = txt; r.falaT = 5; }
      break;
    }
  }
}

function enviarEstado() {
  if (!rede.id && rede.id !== 0) return;
  redeEnviar({
    t: 'p', n: P.nome, c: P.classe, v: P.hab.combate.nv,
    x: Math.round(P.x * 100) / 100, y: Math.round(P.y * 100) / 100, d: P.dir || 1,
    a: jogadorAndando() ? 1 : 0, k: P.animAtq > 0.1 ? 1 : 0,
    h: Math.max(0, Math.ceil(P.hp)), hm: ATR.vidaMax, i: ilha.idx,
    pc: P.equip.peito ? corItem(P.equip.peito) : null, eq: visualEquip(),
    pt: petAtual() && petEnt ? [P.petAtivo, petAtual().nv, Math.round(petEnt.x * 100) / 100, Math.round(petEnt.y * 100) / 100] : null,
  });
}
function enviarMundo() {
  if (rede.modo === 'host') redeEnviar({ t: 'mundo', ilha: ilha.idx, rel: P.relogio || 0 });
}
function enviarMobs() {
  const m = [];
  for (const q of ilha.mobs) {
    if (q.remover) continue;
    m.push([q.uid, q.mid, Math.round(q.x * 100) / 100, Math.round(q.y * 100) / 100, Math.max(0, Math.round(q.hp)), q.hpMax,
      (q.morto ? 1 : 0) | (q.animAtq > 0.1 ? 2 : 0) | (q.dir === -1 ? 4 : 0) | (q.flash > 0 ? 8 : 0)]);
  }
  redeEnviar({ t: 'mobs', i: ilha.idx, m });
}

// cliente: aplica a foto dos monstros que veio do anfitrião
function aplicarMobs(lista) {
  const porUid = new Map(ilha.mobs.map((q) => [q.uid, q]));
  const vistos = new Set();
  for (const [uid, mid, x, y, hp, hm, f] of lista) {
    vistos.add(uid);
    let m = porUid.get(uid);
    if (!m) {
      if (mid !== 'guardiao') continue;
      m = criarMob({ mid, x, y, evento: true }, defGuardiao());
      m.uid = uid;
      if (evento) evento.mob = m;
    }
    const morto = !!(f & 1);
    if (m.morto && !morto) { m.x = x; m.y = y; } // renasceu
    if (!m.morto && morto) { m.volta = m.chefe ? 180 : 25; if (P.alvo && P.alvo.m === m) P.alvo = null; }
    m.morto = morto;
    m.nx = x; m.ny = y; m.hp = hp; m.hpMax = hm;
    if (f & 2) m.animAtq = 0.2;
    if (f & 8) m.flash = Math.max(m.flash, 0.08);
    m.dir = f & 4 ? -1 : 1;
  }
  for (const m of ilha.mobs) if (!vistos.has(m.uid)) m.remover = true;
}
// cliente: anda suave até a posição recebida
function animarMobRede(m, dt) {
  m.flash = Math.max(0, m.flash - dt);
  m.fase += dt * 6;
  if (m.animAtq) m.animAtq = Math.max(0, m.animAtq - dt);
  for (const k of ['atordoado', 'congelado', 'lento']) if (m[k] > 0) m[k] -= dt;
  if (m.nx == null) return;
  if (Math.hypot(m.nx - m.x, m.ny - m.y) > 4) { m.x = m.nx; m.y = m.ny; return; }
  const k = Math.min(1, dt * 10);
  m.x += (m.nx - m.x) * k; m.y += (m.ny - m.y) * k;
}

// chamado todo quadro
function atualizarRede(dt) {
  for (const id in rede.jogadores) {
    const r = rede.jogadores[id];
    if (r.tx != null) { const k = Math.min(1, dt * 10); r.x += (r.tx - r.x) * k; r.y += (r.ty - r.y) * k; }
    if (r.pet) { const k = Math.min(1, dt * 10); r.pet.x += (r.pet.tx - r.pet.x) * k; r.pet.y += (r.pet.ty - r.pet.y) * k; }
    r.anda = r.andando ? (r.anda || 0) + dt * 10 : 0;
    if (r.animAtq) r.animAtq = Math.max(0, r.animAtq - dt);
    if (r.falaT > 0) r.falaT -= dt;
  }
  if (P.falaT > 0) P.falaT -= dt;
  if (!rede.modo || rede.status !== 'ok') return;
  if (rede.modo === 'cliente') { // anfitrião sumiu sem avisar (Wi-Fi caiu, app fechou)
    rede.silencio += dt;
    if (rede.silencio > 8 && rede.ws) { rede.ws.close(); rede.ws.onclose(); }
  } else rede.silencio = 0;
  rede.tEnvio -= dt;
  if (rede.tEnvio <= 0) { rede.tEnvio = 0.1; enviarEstado(); }
  if (rede.modo === 'host') {
    rede.tMobs -= dt;
    if (rede.tMobs <= 0) { rede.tMobs = 0.12; enviarMobs(); }
    rede.tMundo -= dt;
    if (rede.tMundo <= 0) { rede.tMundo = 2; enviarMundo(); }
  }
}

// ----- chat -----
function enviarChat(txt) {
  txt = String(txt || '').trim().slice(0, 80);
  if (!txt) return;
  if (!rede.modo || rede.status !== 'ok') { log('Entre numa sala para conversar.', '#94a3b8'); return; }
  redeEnviar({ t: 'chat', txt });
  log(`💬 ${P.nome}: ${txt}`, '#bae6fd');
  P.fala = txt; P.falaT = 5;
}

// ----- painel 🌐 -----
function abrirRede() {
  abrirPainel('🌐 Jogar junto', [['sala', 'Sala']], 'sala', renderRede);
  painelAtual.rede = true;
}
function atualizarPainelRede() {
  if (painelAtual && painelAtual.rede) redesenharPainel();
}
function fecharPainelSeBarco() {
  if (painelAtual && painelAtual.titulo === '⛵ Barco') fecharPainel();
}
function linhaJogador(ic, nome, extra) {
  return el('div', `<div class="ic">${ic}</div><div class="info"><b>${nome}</b><div class="peq">${extra}</div></div>`, 'lin');
}
function renderRede(corpo) {
  if (rede.modo) {
    const host = rede.modo === 'host';
    const estado = rede.status === 'conectando' ? 'Conectando...' : host ? 'Você é o anfitrião da sala' : 'Você está na sala';
    corpo.appendChild(el('div', `<b>${estado}</b>
      ${host && rede.endereco ? `<div style="margin-top:6px">IP da sala: <b style="color:#fde047;font-size:17px">${rede.endereco.split(':')[0]}</b></div>
      <div class="peq">Os amigos tocam em 🌐 → Procurar salas, ou digitam esse IP.</div>` : ''}
      <div class="peq" style="margin-top:6px">${host ? 'Você escolhe a ilha no ⛵ barco e todo o grupo viaja junto.' : 'O anfitrião escolhe a ilha. Quem ajudar a derrotar um monstro ganha XP e drops.'}</div>`, 'cartao'));
    corpo.appendChild(el('div', `<b>Grupo (${qtdJogadores()})</b>`, 'peq'));
    corpo.appendChild(linhaJogador(CLASSES[P.classe].ic, P.nome + ' (você)', `${CLASSES[P.classe].nome} · Nv ${P.hab.combate.nv}`));
    for (const id in rede.jogadores) {
      const r = rede.jogadores[id];
      const onde = r.i === ilha.idx ? 'nesta ilha' : defIlha(r.i) ? defIlha(r.i).nome : '';
      const coroa = rede.modo === 'cliente' && +id === rede.hostId ? ' 👑' : '';
      corpo.appendChild(linhaJogador(CLASSES[r.c] ? CLASSES[r.c].ic : '🙂', r.n + coroa, `${CLASSES[r.c] ? CLASSES[r.c].nome : ''} · Nv ${r.v} · ${onde}`));
    }
    const bs = el('div', '', 'botoes');
    bs.appendChild(botao('💬 Conversar', () => { fecharPainel(); abrirChat(); }));
    bs.appendChild(botao(host ? 'Fechar sala' : 'Sair da sala', () => {
      if (host && Object.keys(rede.jogadores).length && !confirm('Fechar a sala? Todos voltam a jogar sozinhos.')) return;
      sairDaSala();
    }, true));
    corpo.appendChild(bs);
    return;
  }
  corpo.appendChild(el('div', `<b>Jogue com amigos no mesmo Wi-Fi</b>
    <div class="peq" style="margin-top:4px">Não precisa de internet nem de servidor: um celular abre a sala e os outros entram.
    Vocês lutam contra os mesmos monstros, e todos que ajudarem ganham XP e drops.</div>`, 'cartao'));
  const b1 = el('div', '', 'botoes');
  b1.appendChild(botao('🏠 Criar sala', criarSala));
  b1.appendChild(botao(rede.buscando ? 'Procurando...' : '🔍 Procurar salas', buscarSalas, true, rede.buscando));
  corpo.appendChild(b1);
  if (rede.salas) {
    corpo.appendChild(el('div', rede.salas.length ? '<b>Salas encontradas</b>' : 'Nenhuma sala encontrada. Confira se estão no mesmo Wi-Fi, ou digite o IP abaixo.', 'peq'));
    for (const s of rede.salas) {
      const l = linhaJogador('🏝️', s.nome, `${s.jogadores} jogador(es) · ${s.ip}`);
      l.appendChild(botao('Entrar', () => conectar(`${s.ip}:${s.porta}`, 'cliente')));
      corpo.appendChild(l);
    }
  }
  const c = el('div', '<b>Entrar pelo IP</b><div class="peq">Peça ao anfitrião o IP que aparece na tela dele.</div>', 'cartao');
  c.style.marginTop = '10px';
  const inp = el('input'); inp.placeholder = 'ex.: 192.168.0.12'; inp.value = rede.ipDigitado; inp.inputMode = 'decimal';
  inp.style.marginTop = '8px'; inp.style.maxWidth = 'none';
  inp.oninput = () => { rede.ipDigitado = inp.value; };
  c.appendChild(inp);
  const b2 = el('div', '', 'botoes');
  b2.appendChild(botao('Entrar', () => { if (rede.ipDigitado.trim()) conectar(rede.ipDigitado, 'cliente'); }));
  c.appendChild(b2);
  corpo.appendChild(c);
}
function buscarSalas() {
  if (!temAndroid()) { rede.salas = []; atualizarPainelRede(); return; }
  rede.buscando = true; rede.salas = null;
  atualizarPainelRede();
  Android.buscarSalas();
}
window.salasEncontradas = function (lista) {
  rede.buscando = false;
  rede.salas = Array.isArray(lista) ? lista : [];
  atualizarPainelRede();
};

// ----- barra de chat -----
function abrirChat() {
  if (!rede.modo) { abrirRede(); return; }
  const b = $('chatBar');
  b.style.display = 'flex';
  $('chatTxt').value = '';
  $('chatTxt').focus();
}
function fecharChat() { $('chatBar').style.display = 'none'; $('chatTxt').blur(); }
