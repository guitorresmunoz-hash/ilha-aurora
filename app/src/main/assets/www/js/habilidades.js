'use strict';
// =====================================================================
//  Habilidades de classe: 4 por classe, liberadas pelo nível de Combate.
//  A primeira é a do botão grande; as outras ficam na barra de atalhos.
// =====================================================================

const HABS_CLASSE = {
  guerreiro: [
    { id: 'redemoinho', nome: 'Redemoinho', ic: '🌀', nv: 1, cd: 6, desc: 'Gira a arma e acerta todos ao redor (180%).' },
    { id: 'investida', nome: 'Investida', ic: '🐗', nv: 10, cd: 8, desc: 'Avança até o alvo (até 7 de distância), causa 150% e atordoa por 2s.' },
    { id: 'grito', nome: 'Grito de Guerra', ic: '📯', nv: 20, cd: 20, desc: 'Por 8s: +35% de dano e +40% de defesa.' },
    { id: 'sismico', nome: 'Golpe Sísmico', ic: '🪨', nv: 30, cd: 10, desc: 'Uma onda em linha até o alvo e além: 230% em todos no caminho.' },
  ],
  mago: [
    { id: 'meteoro', nome: 'Meteoro', ic: '☄️', nv: 1, cd: 7, desc: 'Um meteoro cai no alvo e em quem estiver perto (240%).' },
    { id: 'raio', nome: 'Raio em Cadeia', ic: '⚡', nv: 10, cd: 6, desc: 'Um raio que pula entre até 4 inimigos (140% cada).' },
    { id: 'escudo', nome: 'Escudo Arcano', ic: '🔮', nv: 20, cd: 20, desc: 'Um escudo que absorve dano igual a 35% da sua vida por 10s.' },
    { id: 'nevasca', nome: 'Nevasca', ic: '❄️', nv: 30, cd: 14, desc: 'Neve cai numa área por 4s: 45% a cada meio segundo e deixa lento.' },
  ],
  arqueiro: [
    { id: 'chuva', nome: 'Chuva de Flechas', ic: '🌧️', nv: 1, cd: 6, desc: 'Flechas caem numa área em volta do alvo (160%).' },
    { id: 'perfurante', nome: 'Tiro Perfurante', ic: '🎯', nv: 10, cd: 7, desc: 'Uma flecha que atravessa todos em linha (210%).' },
    { id: 'triplo', nome: 'Disparo Triplo', ic: '🏹', nv: 20, cd: 5, desc: 'Três flechas de 100% no alvo e nos inimigos mais próximos.' },
    { id: 'gelo', nome: 'Armadilha de Gelo', ic: '🧊', nv: 30, cd: 12, desc: 'Explode no alvo: 160% e congela todos por perto por 3s.' },
  ],
  clerigo: [
    { id: 'luz', nome: 'Luz Sagrada', ic: '🌟', nv: 1, cd: 7, desc: 'Fere quem está em volta (130%) e cura 12% da vida, sua e dos amigos perto.' },
    { id: 'martelo', nome: 'Martelo Divino', ic: '🔨', nv: 10, cd: 8, desc: 'Um martelo de luz cai no alvo: 200% e atordoa por 1,5s.' },
    { id: 'bencao', nome: 'Bênção', ic: '🙏', nv: 20, cd: 22, desc: 'Por 10s: +20% de dano, +25% de defesa e cura 2% da vida por segundo.' },
    { id: 'julgamento', nome: 'Julgamento', ic: '☀️', nv: 30, cd: 12, desc: 'Colunas de luz em até 6 inimigos perto do alvo (220%).' },
  ],
};
function habsClasse() { return HABS_CLASSE[P.classe]; }
function habLiberada(h) { return P.hab.combate.nv >= h.nv; }
function cdDe(h) { return (P.cds && P.cds[h.id]) || 0; }

// bônus temporários
function multDano() { return (P.buffGrito > 0 ? 1.35 : 1) * (P.bencao > 0 ? 1.2 : 1); }
function multDefesa() { return (P.buffGrito > 0 ? 1.4 : 1) * (P.bencao > 0 ? 1.25 : 1); }

function alvoHab(alcanceExtra) {
  let alvo = P.alvo && P.alvo.m && !P.alvo.m.morto ? P.alvo.m : null;
  const alc = Math.max(3, CLASSES[P.classe].alcance + 1) + (alcanceExtra || 0);
  if (!alvo) {
    let md = 1e9;
    for (const m of ilha.mobs) { const d = Math.hypot(m.x - P.x, m.y - P.y); if (!m.morto && !m.remover && d < md && d < alc) { md = d; alvo = m; } }
  }
  if (alvo && Math.hypot(alvo.x - P.x, alvo.y - P.y) > alc) return null;
  return alvo;
}
function vivosPerto(x, y, r) { return ilha.mobs.filter((m) => !m.morto && !m.remover && Math.hypot(m.x - x, m.y - y) < r); }
// monstros num corredor que sai do jogador na direção (dx, dy)
function emLinha(dx, dy, comp, larg) {
  const d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  return ilha.mobs.filter((m) => {
    if (m.morto || m.remover) return false;
    const rx = m.x - P.x, ry = m.y - P.y, ao = rx * ux + ry * uy, lado = Math.abs(rx * uy - ry * ux);
    return ao > -0.3 && ao < comp && lado < larg;
  });
}
function avisarEfeito(tipo, x, y, r, extra) {
  efeitoHabilidade(tipo, x, y, r, Object.assign({ ox: P.x, oy: P.y }, extra));
  if (rede.modo) redeEnviar(Object.assign({ t: 'efeito', tipo, x, y, r, i: ilha.idx, ox: P.x, oy: P.y }, extra));
}

// usa a habilidade de índice i da classe; devolve true se usou
function usarHab(i) {
  if (!rodando || P.hp <= 0) return false;
  const h = habsClasse()[i];
  if (!h) return false;
  if (!habLiberada(h)) { log(`${h.ic} ${h.nome}: libera no nível ${h.nv} de Combate. ${h.desc}`, '#fde68a'); return false; }
  if (cdDe(h) > 0) return false;
  const base = ATR.dano * multDano();
  let alvo = null;
  const precisaAlvo = !['redemoinho', 'grito', 'escudo', 'luz', 'bencao'].includes(h.id);
  if (precisaAlvo) {
    alvo = alvoHab(h.id === 'investida' ? 4 : h.id === 'perfurante' || h.id === 'sismico' ? 2 : 0);
    if (!alvo) { log('Nenhum alvo ao alcance.', '#94a3b8'); return false; }
  }
  switch (h.id) {
    case 'redemoinho':
      for (const m of vivosPerto(P.x, P.y, 2.2)) ferirMob(m, base * 1.8);
      ilha.efeitos.push({ tipo: 'guerreiro', x: P.x, y: P.y, t: 0.5, r: 2.2 });
      avisarEfeito('guerreiro', P.x, P.y, 2.2);
      break;
    case 'meteoro':
      for (const m of vivosPerto(alvo.x, alvo.y, 1.8)) ferirMob(m, base * 2.4);
      ilha.efeitos.push({ tipo: 'mago', x: alvo.x, y: alvo.y, t: 0.5, r: 1.8 });
      avisarEfeito('mago', alvo.x, alvo.y, 1.8);
      break;
    case 'chuva':
      for (const m of vivosPerto(alvo.x, alvo.y, 2.4)) ferirMob(m, base * 1.6);
      ilha.efeitos.push({ tipo: 'arqueiro', x: alvo.x, y: alvo.y, t: 0.5, r: 2.4 });
      avisarEfeito('arqueiro', alvo.x, alvo.y, 2.4);
      break;
    case 'investida': {
      // vai até o lado do alvo
      const d = Math.hypot(alvo.x - P.x, alvo.y - P.y), ux = (alvo.x - P.x) / d, uy = (alvo.y - P.y) / d;
      const ox = P.x, oy = P.y;
      for (let k = d - 0.8; k > 0; k -= 0.25) {
        const nx = P.x + ux * k, ny = P.y + uy * k;
        if (andavel(ilha, Math.floor(nx), Math.floor(ny))) { P.x = nx; P.y = ny; break; }
      }
      P.caminho = [];
      ferirMob(alvo, base * 1.5);
      alvo.atordoado = 2;
      avisarEfeito('investida', alvo.x, alvo.y, 1, { ox, oy });
      break;
    }
    case 'grito':
      P.buffGrito = 8;
      aviso('📯 Grito de Guerra!', '#fca5a5');
      avisarEfeito('grito', P.x, P.y, 2.5);
      break;
    case 'sismico': {
      const dx = alvo.x - P.x, dy = alvo.y - P.y, dd = Math.hypot(dx, dy) || 1;
      for (const m of emLinha(dx, dy, 5.5, 0.9)) ferirMob(m, base * 2.3);
      avisarEfeito('sismico', P.x + dx / dd * 5.5, P.y + dy / dd * 5.5, 1);
      break;
    }
    case 'raio': {
      const atingidos = [alvo];
      let atual = alvo;
      while (atingidos.length < 4) {
        const prox = vivosPerto(atual.x, atual.y, 3.2).filter((m) => !atingidos.includes(m))
          .sort((a, b) => Math.hypot(a.x - atual.x, a.y - atual.y) - Math.hypot(b.x - atual.x, b.y - atual.y))[0];
        if (!prox) break;
        atingidos.push(prox); atual = prox;
      }
      for (const m of atingidos) ferirMob(m, base * 1.4);
      avisarEfeito('raio', alvo.x, alvo.y, 1, { pts: atingidos.map((m) => [Math.round(m.x * 100) / 100, Math.round(m.y * 100) / 100]) });
      break;
    }
    case 'escudo':
      P.escudo = Math.round(ATR.vidaMax * 0.35); P.escudoT = 10;
      aviso('🔮 Escudo Arcano', '#c4b5fd');
      avisarEfeito('escudo', P.x, P.y, 1.2);
      break;
    case 'nevasca':
      (ilha.zonas || (ilha.zonas = [])).push({ tipo: 'nevasca', x: alvo.x, y: alvo.y, r: 2.5, t: 4, tick: 0, dano: base * 0.45 });
      avisarEfeito('nevasca', alvo.x, alvo.y, 2.5);
      break;
    case 'perfurante': {
      const dx = alvo.x - P.x, dy = alvo.y - P.y, dd = Math.hypot(dx, dy) || 1;
      for (const m of emLinha(dx, dy, 8, 0.7)) ferirMob(m, base * 2.1);
      avisarEfeito('perfurante', P.x + dx / dd * 8, P.y + dy / dd * 8, 1);
      break;
    }
    case 'triplo': {
      const outros = vivosPerto(alvo.x, alvo.y, 4).filter((m) => m !== alvo)
        .sort((a, b) => Math.hypot(a.x - alvo.x, a.y - alvo.y) - Math.hypot(b.x - alvo.x, b.y - alvo.y));
      const alvos = [alvo, outros[0] || alvo, outros[1] || alvo];
      alvos.forEach((m, k) => projeteis.push({ x: P.x + (k - 1) * 0.15, y: P.y - (k - 1) * 0.15, alvo: m, dano: base, tipo: 'flecha', vel: 13 + k }));
      tocarSom('flecha');
      break;
    }
    case 'luz': {
      for (const m of vivosPerto(P.x, P.y, 2.6)) ferirMob(m, base * 1.3);
      const q = Math.round(ATR.vidaMax * 0.12);
      curarJogador(q);
      if (rede.modo) redeEnviar({ t: 'cura', i: ilha.idx, x: P.x, y: P.y, r: 4, q });
      avisarEfeito('luz', P.x, P.y, 2.6);
      break;
    }
    case 'martelo':
      ferirMob(alvo, base * 2);
      alvo.atordoado = Math.max(alvo.atordoado || 0, 1.5);
      avisarEfeito('martelo', alvo.x, alvo.y, 1.2);
      break;
    case 'bencao':
      P.bencao = 10;
      aviso('🙏 Bênção!', '#ffe9a0');
      avisarEfeito('bencao', P.x, P.y, 2);
      break;
    case 'julgamento': {
      const alvos = vivosPerto(alvo.x, alvo.y, 4).sort((a, b) => Math.hypot(a.x - alvo.x, a.y - alvo.y) - Math.hypot(b.x - alvo.x, b.y - alvo.y)).slice(0, 6);
      for (const m of alvos) ferirMob(m, base * 2.2);
      avisarEfeito('julgamento', alvo.x, alvo.y, 1, { pts: alvos.map((m) => [Math.round(m.x * 100) / 100, Math.round(m.y * 100) / 100]) });
      break;
    }
    case 'gelo':
      for (const m of vivosPerto(alvo.x, alvo.y, 1.8)) { ferirMob(m, base * 1.6); m.atordoado = 3; m.congelado = 3; }
      avisarEfeito('gelo', alvo.x, alvo.y, 1.8);
      break;
  }
  registrarFeito('habilidade', h.id);
  if (!P.cds) P.cds = {};
  P.cds[h.id] = h.cd * ATR.cdHab;
  if (i === 0) P.cdHab = P.cds[h.id];
  P.animAtq = 0.2;
  tocarSom(['grito', 'escudo', 'bencao'].includes(h.id) ? 'nivel' : 'habilidade');
  if (alvo && !P.alvo) P.alvo = { m: alvo };
  return true;
}

// chamado a cada quadro
function atualizarHabilidades(dt) {
  if (P.cds) for (const k in P.cds) P.cds[k] = Math.max(0, P.cds[k] - dt);
  if (P.buffGrito > 0) P.buffGrito -= dt;
  if (P.bencao > 0) { P.bencao -= dt; if (P.hp > 0) P.hp = Math.min(ATR.vidaMax, P.hp + ATR.vidaMax * 0.02 * dt); }
  if (P.escudoT > 0) { P.escudoT -= dt; if (P.escudoT <= 0) P.escudo = 0; }
  if (ilha.zonas) {
    for (const z of ilha.zonas) {
      z.t -= dt; z.tick -= dt;
      if (z.tick <= 0) {
        z.tick = 0.5;
        for (const m of vivosPerto(z.x, z.y, z.r)) { ferirMob(m, z.dano); m.lento = 1.5; }
      }
    }
    ilha.zonas = ilha.zonas.filter((z) => z.t > 0);
  }
}
function curarJogador(q) {
  if (P.hp <= 0) return;
  P.hp = Math.min(ATR.vidaMax, P.hp + q); texto(P.x, P.y, `+${q}`, '#4ade80');
}
// o escudo absorve o dano antes da vida; devolve o que sobrou
function absorverEscudo(d) {
  if (!(P.escudo > 0)) return d;
  const a = Math.min(P.escudo, d);
  P.escudo -= a;
  if (a > 0) texto(P.x, P.y, `🔮${a}`, '#c4b5fd');
  return d - a;
}

// auto play: usa as habilidades de ataque prontas
function autoHabilidades() {
  const m = P.alvo && P.alvo.m;
  if (!m || m.morto || Math.hypot(m.x - P.x, m.y - P.y) > CLASSES[P.classe].alcance + 0.5) return;
  const lista = habsClasse();
  for (let i = lista.length - 1; i >= 0; i--) {
    const h = lista[i];
    if (!habLiberada(h) || cdDe(h) > 0) continue;
    if (h.id === 'luz' && !vivosPerto(P.x, P.y, 2.6).length && P.hp > ATR.vidaMax * 0.7) continue;
    if (h.id === 'escudo' && P.hp > ATR.vidaMax * 0.7) continue;
    if (usarHab(i)) return;
  }
}

// ---------------------------------------------------------------------
//  Barra de atalhos
// ---------------------------------------------------------------------
function montarBarraHab() {
  const barra = document.getElementById('barraHab');
  barra.innerHTML = '';
  habsClasse().forEach((h, i) => {
    if (i === 0) return;
    const b = document.createElement('button');
    b.className = 'bt btHabMini'; b.id = 'habMini' + i;
    b.innerHTML = `<span>${h.ic}</span><div class="cd"></div><i class="nvReq">${h.nv}</i>`;
    b.onclick = () => usarHab(i);
    barra.appendChild(b);
  });
}
function atualizarBarraHab() {
  const lista = habsClasse();
  for (let i = 0; i < lista.length; i++) {
    const h = lista[i], cd = cdDe(h);
    const b = i === 0 ? document.getElementById('btHab') : document.getElementById('habMini' + i);
    if (!b) continue;
    const lib = habLiberada(h);
    b.classList.toggle('bloq', !lib);
    const c = i === 0 ? document.getElementById('habCd') : b.querySelector('.cd');
    if (lib && cd > 0) { c.style.display = 'flex'; c.textContent = Math.ceil(cd); } else c.style.display = 'none';
  }
}
// lista das habilidades no painel 📜
function htmlHabilidadesClasse() {
  return habsClasse().map((h) => `<div class="lin" style="${habLiberada(h) ? '' : 'opacity:.55'}"><div class="ic">${h.ic}</div><div class="info"><b>${h.nome}</b>
    <span class="peq">· ${habLiberada(h) ? `recarga ${(h.cd * ATR.cdHab).toFixed(1).replace('.0', '').replace('.', ',')}s` : `🔒 nível ${h.nv} de Combate`}</span><div class="peq">${h.desc}</div></div></div>`).join('');
}
