'use strict';
// =====================================================================
//  Abismo da Aurora: masmorra de andares sem fim, liberada depois do
//  Wyrm de Magma. Cada andar é uma ilha flutuante no vazio, com monstros
//  e um chefe mais fortes a cada andar. Vencer o chefe libera o próximo.
//  Os andares usam índices a partir de ABISMO_BASE (andar 1 = 100).
// =====================================================================

const ABISMO_BASE = 100;
const ABISMO_MONSTROS = ['esqueleto', 'aranha', 'golem', 'salamandra', 'diabrete', 'troll'];
const ABISMO_CHEFES = ['reiCarang', 'sentinela', 'wyrm'];
const CORES_ABISMO = [
  { grama: ['#4a3a86', '#5f4aa8'], areia: '#6a5f9a', agua: [46, 24, 82], borda: '#3a2f62', flores: ['#a78bfa', '#5eead4', '#f0abfc'] },
  { grama: ['#2a5a7c', '#37779a'], areia: '#5f84a0', agua: [20, 40, 80], borda: '#24405a', flores: ['#5eead4', '#93c5fd', '#ffffff'] },
  { grama: ['#6a3458', '#86446c'], areia: '#94647e', agua: [70, 20, 50], borda: '#4a2640', flores: ['#fda4af', '#fcd34d', '#f0abfc'] },
];

const ehAbismo = (idx) => idx >= ABISMO_BASE && !ehAtlas(idx);
const andarDe = (idx) => idx - ABISMO_BASE + 1;
const idxAndar = (n) => ABISMO_BASE + n - 1;
function defIlha(idx) { return ehAtlas(idx) ? defAtlas(idx) : ehAbismo(idx) ? defAndar(andarDe(idx)) : ILHAS[idx]; }

const tierAndar = (nv) => (nv < 40 ? 3 : Math.max(4, tierDoNivel(nv)));
// monstro de base levado ao nível do andar
function escalarMonstro(mid, nv, chefe) {
  // cada andar fica 3,5% mais forte; depois do nível 52, 1,2%, para acompanhar as ilhas altas
  const b = MONSTROS[mid], f = nv / b.nv, ex = Math.pow(1.035, Math.min(nv, 52) - 32) * Math.pow(1.012, Math.max(0, nv - 52));
  const d = Object.assign({}, b, {
    nv: Math.round(nv),
    vida: Math.round(b.vida * Math.pow(f, 1.6) * ex),
    dano: Math.round(b.dano * Math.pow(f, 1.3) * ex),
    def: Math.round(b.def * f + (nv - 32) * 0.6),
    xp: Math.round(b.xp * Math.pow(f, 1.5)),
    ouro: [Math.round(b.ouro[0] * f), Math.round(b.ouro[1] * f)],
    tier: tierAndar(nv), // a partir do andar 8 cai equipamento de Solarita
  });
  if (chefe) d.nome = `Eco: ${b.nome}`;
  return d;
}

const cacheAndares = {};
function defAndar(n) {
  if (cacheAndares[n]) return cacheAndares[n];
  const r = rngSemente(5000 + n * 31);
  const pool = ABISMO_MONSTROS.slice(), monstros = [], defs = {};
  for (let k = 0; k < 3; k++) {
    const mid = pool.splice((r() * pool.length) | 0, 1)[0];
    monstros.push([mid, k < 2 ? 6 : 5]);
    defs[mid] = escalarMonstro(mid, 32 + n + k);
  }
  const chefe = ABISMO_CHEFES[(n - 1) % ABISMO_CHEFES.length];
  // os chefes usam a força do Wyrm como base, com a aparência de cada um
  const forca = escalarMonstro('wyrm', 34 + n, true);
  defs[chefe] = Object.assign({}, forca, {
    nome: `Eco: ${MONSTROS[chefe].nome}`, forma: MONSTROS[chefe].forma, cor: MONSTROS[chefe].cor,
    drop: MONSTROS[chefe].drop, escala: MONSTROS[chefe].escala,
  });
  const def = {
    nome: `Abismo da Aurora · Andar ${n}`, nivel: `${32 + n}`, tier: tierAndar(32 + n), semente: 7000 + n * 13, abismo: n,
    cores: CORES_ABISMO[(n - 1) % CORES_ABISMO.length],
    monstros, chefe, defs,
    recursos: { arvore: 'arvore3', rocha: 'rocha3', pesca: 'pesca3' },
  };
  cacheAndares[n] = def;
  return def;
}

// chamado quando um chefe é derrotado
function chefeAbismo(m) {
  if (m.mid === 'wyrm' && !ilha.def.abismo && !(P.abismo > 0)) {
    P.abismo = 1;
    aviso('🌀 O Abismo da Aurora se abriu!', '#c4b5fd');
    log('Um portal para o Abismo da Aurora se abriu. Entre pelo ⛵ Barco de qualquer ilha.', '#c4b5fd');
    return;
  }
  const n = ilha.def.abismo;
  if (!n) return;
  addMat('cristal', 1 + Math.floor(n / 5));
  if (n % 5 === 0) {
    const it = itemAleatorio(ilha.def.tier, P.classe, 3);
    if (addItem(it)) log(`Tesouro do andar ${n}: ${nomeItem(it)} (Épico)`, corItem(it));
  }
  if ((P.abismo || 0) <= n) {
    P.abismo = n + 1;
    aviso(`🌀 Andar ${n + 1} liberado!`, '#c4b5fd');
    log(`O portal agora leva ao andar ${n + 1} do Abismo.`, '#c4b5fd');
  }
}

// ----- Portal (barco quando se está no Abismo) -----
function linhasAbismo(corpo) {
  const cli = rede.modo === 'cliente', max = P.abismo || 0;
  if (!max) {
    corpo.appendChild(el('div', '<div class="ic">🔒</div><div class="info"><b>Abismo da Aurora</b><div class="peq">Derrote o Wyrm de Magma na Ilha Ígnea para abrir o portal.</div></div>', 'lin'));
    return;
  }
  const aqui = ilha.def.abismo || 0;
  corpo.appendChild(el('div', `<div class="itnome">🌀 Abismo da Aurora</div>
    <div class="peq">Andares sem fim: cada um é mais forte e dá mais XP, ouro e drops. Vença o chefe do andar para abrir o próximo.
    A cada 5 andares o chefe deixa um item Épico.</div>
    <div style="margin-top:6px">Andar mais alto liberado: <b>${max}</b></div>`, 'cartao'));
  const opcoes = [];
  const add = (n, txt) => { if (n >= 1 && n <= max && !opcoes.some((o) => o.n === n)) opcoes.push({ n, txt }); };
  if (aqui) add(aqui + 1, 'Próximo andar');
  add(max, 'Andar mais alto');
  if (aqui) add(aqui - 1, 'Andar anterior');
  add(1, 'Primeiro andar');
  for (let n = 5; n < max; n += 5) add(n, '');
  for (const o of opcoes) {
    const d = defAndar(o.n);
    const l = el('div', `<div class="ic">🌀</div><div class="info"><b>Andar ${o.n}</b>${o.txt ? ` <span class="peq">· ${o.txt}</span>` : ''}
      <div class="peq">Nível ${d.nivel} · ${d.monstros.map(([mid]) => MONSTROS[mid].nome).join(', ')}</div></div>`, 'lin');
    l.appendChild(botao(o.n === aqui ? 'Aqui' : 'Entrar', () => { fecharPainel(); entrarIlha(idxAndar(o.n), true); salvar(); }, false, o.n === aqui || cli));
    corpo.appendChild(l);
  }
}

function desenharPortal(p, tr) {
  const t = tr / 1000;
  porVox(spritePredio('portal'), p.x, p.y + 4);
  ctx.save(); ctx.translate(p.x + 2, p.y - 28);
  for (let k = 0; k < 3; k++) {
    ctx.strokeStyle = ['#c4b5fd', '#5eead4', '#f0abfc'][k]; ctx.lineWidth = 3 - k * 0.6;
    ctx.globalAlpha = 0.85 - k * 0.2;
    ctx.beginPath(); ctx.ellipse(0, 0, 18 - k * 4, 26 - k * 6, 0, t * (k % 2 ? -2 : 2) + k, t * (k % 2 ? -2 : 2) + k + Math.PI * 1.6); ctx.stroke();
  }
  ctx.globalAlpha = 0.35 + Math.sin(t * 3) * 0.1; ctx.fillStyle = '#a78bfa';
  ctx.beginPath(); ctx.ellipse(0, 0, 14, 21, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
  rotulo('🌀 Portal', p.x, p.y - 92);
}
