'use strict';
// =====================================================================
//  Som: efeitos e música ambiente gerados na hora com Web Audio
//  (sem arquivos de áudio). O botão 🔊 alterna som ligado/desligado.
// =====================================================================

const som = { ctx: null, mestre: null, musica: null, efeitos: null, ligado: true, prox: 0, passo: 0, ultimo: {} };
try { som.ligado = localStorage.getItem('ilha_aurora_som') !== '0'; } catch (e) { /* sem storage */ }

function iniciarAudio() {
  if (som.ctx) { if (som.ctx.state === 'suspended') som.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  som.ctx = new AC();
  som.mestre = som.ctx.createGain(); som.mestre.gain.value = som.ligado ? 1 : 0; som.mestre.connect(som.ctx.destination);
  som.efeitos = som.ctx.createGain(); som.efeitos.gain.value = 0.5; som.efeitos.connect(som.mestre);
  som.musica = som.ctx.createGain(); som.musica.gain.value = 0.16; som.musica.connect(som.mestre);
}
// o navegador só libera o áudio depois de um toque
window.addEventListener('pointerdown', iniciarAudio);

function alternarSom() {
  som.ligado = !som.ligado;
  try { localStorage.setItem('ilha_aurora_som', som.ligado ? '1' : '0'); } catch (e) { /* sem storage */ }
  iniciarAudio();
  if (som.mestre) som.mestre.gain.setTargetAtTime(som.ligado ? 1 : 0, som.ctx.currentTime, 0.05);
  atualizarBotaoSom();
}
function atualizarBotaoSom() { const b = document.getElementById('btSom'); if (b) b.textContent = som.ligado ? '🔊' : '🔇'; }

// nota simples com envelope
function tom(freq, dur, tipo, vol, quando, destino, deslize) {
  const c = som.ctx, t = c.currentTime + (quando || 0);
  const o = c.createOscillator(), g = c.createGain();
  o.type = tipo || 'sine'; o.frequency.setValueAtTime(freq, t);
  if (deslize) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * deslize), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(destino || som.efeitos);
  o.start(t); o.stop(t + dur + 0.05);
}
// ruído curto (golpes, passos, cortes)
function ruidoCurto(dur, vol, freq, quando) {
  const c = som.ctx, t = c.currentTime + (quando || 0);
  const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = 1.2;
  g.gain.value = vol || 0.3;
  s.connect(f); f.connect(g); g.connect(som.efeitos);
  s.start(t);
}

const SONS = {
  espada: () => { ruidoCurto(0.12, 0.35, 2500); tom(220, 0.08, 'square', 0.06); },
  magia: () => { tom(660, 0.25, 'sine', 0.12, 0, null, 2); tom(990, 0.2, 'triangle', 0.06, 0.03, null, 1.5); },
  flecha: () => { ruidoCurto(0.08, 0.25, 4000); tom(900, 0.1, 'triangle', 0.05, 0, null, 0.5); },
  acerto: () => { ruidoCurto(0.07, 0.25, 900); },
  critico: () => { ruidoCurto(0.1, 0.35, 1500); tom(1200, 0.12, 'square', 0.06); },
  dor: () => { tom(180, 0.18, 'sawtooth', 0.1, 0, null, 0.6); ruidoCurto(0.06, 0.2, 600); },
  morteMob: () => { tom(400, 0.25, 'triangle', 0.12, 0, null, 0.4); },
  habilidade: () => { tom(300, 0.4, 'sawtooth', 0.08, 0, null, 3); ruidoCurto(0.3, 0.25, 800, 0.05); },
  madeira: () => { ruidoCurto(0.09, 0.4, 700); tom(140, 0.08, 'square', 0.08); },
  pedra: () => { ruidoCurto(0.05, 0.35, 3200); tom(1800, 0.06, 'triangle', 0.08); },
  agua: () => { tom(500, 0.12, 'sine', 0.1, 0, null, 1.8); tom(700, 0.1, 'sine', 0.06, 0.06, null, 1.6); },
  coleta: () => { tom(880, 0.08, 'triangle', 0.12); tom(1320, 0.1, 'triangle', 0.1, 0.06); },
  moeda: () => { tom(1568, 0.07, 'square', 0.05); tom(2093, 0.12, 'square', 0.05, 0.06); },
  drop: () => { [784, 988, 1319].forEach((f, i) => tom(f, 0.18, 'triangle', 0.12, i * 0.07)); },
  nivel: () => { [523, 659, 784, 1047].forEach((f, i) => tom(f, 0.3, 'triangle', 0.16, i * 0.09)); },
  missao: () => { [659, 784, 988, 1319].forEach((f, i) => tom(f, 0.25, 'sine', 0.16, i * 0.08)); },
  forja: () => { [0, 0.22, 0.44].forEach((q) => { tom(1100, 0.15, 'square', 0.06, q); ruidoCurto(0.05, 0.3, 3000, q); }); },
  fogo: () => { ruidoCurto(0.25, 0.2, 500); },
  botao: () => { tom(660, 0.05, 'triangle', 0.06); },
  aviso: () => { tom(520, 0.14, 'square', 0.07); tom(520, 0.14, 'square', 0.07, 0.2); },
  estouro: () => { ruidoCurto(0.35, 0.45, 300); tom(90, 0.35, 'sawtooth', 0.14, 0, null, 0.5); },
  evento: () => { [440, 554, 659, 880].forEach((f, i) => tom(f, 0.6, 'sine', 0.1, i * 0.12)); },
  queda: () => { [392, 330, 262].forEach((f, i) => tom(f, 0.35, 'triangle', 0.14, i * 0.15)); },
  portal: () => { tom(200, 0.8, 'sine', 0.14, 0, null, 4); tom(300, 0.8, 'triangle', 0.06, 0.1, null, 3); },
};
// toca um efeito (limita repetições muito próximas do mesmo som)
function tocarSom(nome) {
  if (!som.ctx || !som.ligado || som.ctx.state !== 'running' || !SONS[nome]) return;
  const agora = som.ctx.currentTime;
  if (agora - (som.ultimo[nome] || 0) < 0.05) return;
  som.ultimo[nome] = agora;
  try { SONS[nome](); } catch (e) { /* ignora */ }
}

// ---------------------------------------------------------------------
//  Música ambiente: arpejo suave em escala pentatônica, com o clima
//  mudando por ilha, à noite e no Abismo.
// ---------------------------------------------------------------------
const ESCALAS = {
  0: [0, 2, 4, 7, 9],     // Alvorada: maior, alegre
  1: [0, 3, 5, 7, 10],    // Brumosa: menor, misteriosa
  2: [0, 3, 5, 6, 7, 10], // Ígnea: blues, tensa
  3: [0, 2, 4, 6, 9],     // Áurea: clara e grandiosa
  abismo: [0, 1, 5, 7, 8], // Abismo: estranha
};
const RAIZ = { 0: 261.63, 1: 220.0, 2: 196.0, 3: 293.66, abismo: 174.61 };
const ACORDES = [0, 5, 3, 4];

function atualizarMusica() {
  if (!som.ctx || !som.ligado || som.ctx.state !== 'running' || !ilha) return;
  const c = som.ctx, agora = c.currentTime;
  if (som.prox < agora) som.prox = agora + 0.05;
  const prop = ilha.def.som; // ilhas altas trazem [escala, nota raiz]
  const chave = ilha.def.abismo ? 'abismo' : ilha.idx in ESCALAS ? ilha.idx : 0;
  const esc = prop ? prop[0] : ESCALAS[chave], raiz = prop ? prop[1] : RAIZ[chave];
  const noite = typeof eNoite === 'function' && eNoite();
  const batida = noite || ilha.def.abismo ? 0.42 : 0.32;
  const nota = (grau, oit) => raiz * Math.pow(2, (esc[((grau % esc.length) + esc.length) % esc.length] + 12 * (oit + Math.floor(grau / esc.length))) / 12);
  // agenda um pouco à frente
  while (som.prox < agora + 0.6) {
    const p = som.passo++, compasso = Math.floor(p / 8) % ACORDES.length, ac = ACORDES[compasso], t = som.prox - agora;
    if (p % 8 === 0) { tom(nota(ac, -1), batida * 8, 'sine', 0.22, t, som.musica); tom(nota(ac + 2, -1), batida * 8, 'sine', 0.1, t, som.musica); }
    const padrao = [0, 2, 4, 2, 5, 4, 2, 1];
    if (Math.random() < (noite ? 0.55 : 0.8)) tom(nota(ac + padrao[p % 8], 0), batida * 1.8, 'triangle', 0.1, t, som.musica);
    if (p % 16 === 14 && Math.random() < 0.5) tom(nota(ac + 4, 1), batida * 3, 'sine', 0.06, t, som.musica);
    som.prox += batida;
  }
}

// pausa o áudio quando o app vai para segundo plano
document.addEventListener('visibilitychange', () => {
  if (!som.ctx) return;
  if (document.hidden) som.ctx.suspend(); else if (som.ligado) som.ctx.resume();
});
