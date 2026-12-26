'use strict';
// =====================================================================
//  Ilhas altas: as 10 ilhas do nível 44 ao 205.
//  Cada ilha é descrita uma vez em ILHAS_ALTAS (cores, materiais, monstros,
//  chefe e NPC) e registrada nas tabelas do jogo no fim do arquivo.
//  A força dos monstros sai das curvas abaixo: para deixar tudo mais fácil
//  ou mais difícil, mude só a CURVA_ALTA.
// =====================================================================

// Força de um monstro comum de nível nv (as ilhas altas começam no 44)
const CURVA_ALTA = {
  vida: (nv) => 2000 * Math.pow(nv / 40, 2.6),
  dano: (nv) => 105 * Math.pow(nv / 40, 2.7),
  def: (nv) => 42 + (nv - 40) * 0.55,
  xp: (nv) => xpPara(nv) / (13 + (nv - 40) * 0.07),
  ouro: (nv) => 0.04 * nv * nv,
};
// papel na ilha: 0 leve, 1 médio, 2 pesado
const PAPEIS = [
  { vida: 0.82, dano: 0.92, def: 0.8, xp: 0.88 },
  { vida: 1, dano: 1, def: 1, xp: 1 },
  { vida: 1.4, dano: 1.15, def: 1.3, xp: 1.3 },
];
const PAPEL_CHEFE = { vida: 7, dano: 1.4, def: 1.15, xp: 20, ouro: 22 };

// missão de história: [nome, fala, tipo, quantidade]
//  tipos: m0 m1 m2 (caçar o 1º, 2º ou 3º monstro), metal, madeira, prato (entregar), forjar, cozinhar, chefe
const ILHAS_ALTAS = [
  {
    nome: 'Ilha Esmeralda', nv: 44, semente: 5151, som: [[0, 2, 5, 7, 9], 246.94], recorte: 0.6, mata: 0.5,
    cores: { grama: ['#1f7a45', '#4fb35a'], areia: '#d9c98a', agua: [40, 150, 140], borda: '#5a4a3a', flores: ['#ff7ab8', '#ffd23a', '#ffffff', '#ff8a4a'] },
    metal: { id: 'jade', nome: 'Jade', ic: '🟩', veio: 'Veio de Jade', suf: 'de Jade', cor: '#5fc98a', pedra: '#6a7a6c', brilho: '#7dffb0' },
    madeira: { id: 'mogno', nome: 'Mogno Vivo', ic: '🪵', arvore: 'Mogno Gigante', suf: 'de Mogno', cor: '#1f8a44', tronco: '#6a3a26', forma: 'copa' },
    peixe: { cru: 'tucunare', nome: 'Tucunaré Cru', ic: '🐠', cardume: 'Cardume de Tucunarés', pronto: 'tucunareFolha', prato: 'Tucunaré na Folha', icP: '🍃' },
    mobs: [
      { id: 'esporo', nome: 'Esporo Andante', forma: 'fungo', cor: '#d8484e', luz: '#fff2c0', vel: 1.6, drop: ['esporos', 'Esporos Verdes', '🍄'] },
      { id: 'mordefolha', nome: 'Morde-Folha', forma: 'planta', cor: '#c23a7a', luz: '#ffe07a', agressivo: true, vel: 1.5, drop: ['cipo', 'Cipó Resistente', '🌿'] },
      { id: 'serpeJade', nome: 'Serpente de Jade', forma: 'serpente', cor: '#2fae6a', luz: '#ffe07a', agressivo: true, vel: 2.5, drop: ['peleJade', 'Pele de Serpente', '🐍'] },
    ],
    chefe: { id: 'maeSelva', nome: 'Mãe da Selva', forma: 'planta', cor: '#a82a8a', luz: '#a8ff7a', vel: 1.7, escala: 2.3, golpes: ['pancada', 'chuva', 'leque'] },
    npc: { nome: 'Curandeira Jaci', ic: '🌺', titulo: 'Guardiã da mata', cor: '#2f8a5a', chapeu: '#c23a5a', bandana: true,
      saudacao: 'Pise com cuidado, viajante. Aqui a floresta escuta, e anda de mau humor.',
      fim: 'A mata respira em paz de novo. As trilhas da Esmeralda estão abertas para você.' },
    missoes: [
      ['Cogumelos que andam', 'Os Esporos Andantes estão se espalhando pelas trilhas. Derrote 10 deles.', 'm0', 10],
      ['Pedra que cura', 'Moída, a jade vira remédio. Traga 8 para mim.', 'metal', 8],
      ['Plantas com dentes', 'O Morde-Folha já engoliu três cestos meus. Derrote 10.', 'm1', 10],
      ['Comida de verdade', 'Meus pacientes precisam de força. Traga 5 pratos de Tucunaré na Folha.', 'prato', 5],
      ['Sibilos no capim', 'As Serpentes de Jade fecharam o caminho do norte. Derrote 8.', 'm2', 8],
      ['Ferramentas da mata', 'Forje 3 equipamentos para os guardiões das trilhas.', 'forjar', 3],
      ['A raiz do mal', 'A Mãe da Selva enlouqueceu e chama as outras. Só você consegue pará-la.', 'chefe', 1],
    ],
  },
  {
    nome: 'Deserto de Âmbar', masc: true, nv: 60, semente: 6262, som: [[0, 1, 4, 5, 7, 8], 220], recorte: 0.35, mata: 0.68,
    cores: { grama: ['#d9a050', '#efc478'], areia: '#f4dca4', agua: [50, 160, 190], borda: '#a0683c', terra: [176, 116, 66], flores: ['#ff7a5a', '#ffe9a8', '#ffffff'] },
    metal: { id: 'ambar', nome: 'Âmbar Antigo', ic: '🟠', veio: 'Veio de Âmbar', suf: 'de Âmbar', cor: '#f0962e', pedra: '#c89a68', brilho: '#ffb03a' },
    madeira: { id: 'palmeira', nome: 'Madeira de Palmeira', ic: '🌴', arvore: 'Palmeira do Oásis', suf: 'de Palmeira', cor: '#4a9a3e', tronco: '#a87848', forma: 'palmeira' },
    peixe: { cru: 'bagre', nome: 'Bagre do Oásis', ic: '🐟', cardume: 'Cardume do Oásis', pronto: 'bagreEspeciarias', prato: 'Bagre com Especiarias', icP: '🍛' },
    mobs: [
      { id: 'escorpiao', nome: 'Escorpião de Âmbar', forma: 'escorpiao', cor: '#c8742a', luz: '#ffd23a', agressivo: true, vel: 2.2, drop: ['ferrao', 'Ferrão de Escorpião', '🦂'] },
      { id: 'chacal', nome: 'Chacal do Deserto', forma: 'lobo', mod: 'lobo', cor: '#c9a060', agressivo: true, vel: 2.9, drop: ['pelo', 'Pelo de Chacal', '🟨'] },
      { id: 'arenito', nome: 'Guardião de Arenito', forma: 'golem', mod: 'colosso', cor: '#d0a468', luz: '#ff8a2a', vel: 1.5, drop: ['tabuleta', 'Tabuleta Antiga', '📜'] },
    ],
    chefe: { id: 'imperador', nome: 'Imperador Escorpião', forma: 'escorpiao', cor: '#7a2a5a', luz: '#ff5a3a', vel: 1.9, escala: 2.3, golpes: ['investida', 'raios', 'pancada'] },
    npc: { nome: 'Mercadora Samira', ic: '🐪', titulo: 'Guia de caravana', cor: '#c2662e', chapeu: '#f4e4c0', capuz: true,
      saudacao: 'Água, sombra e coragem: é só disso que se precisa no Deserto de Âmbar. Trouxe a coragem?',
      fim: 'As caravanas voltaram a passar. Meu chá está sempre quente para você.' },
    missoes: [
      ['Cuidado onde pisa', 'Os Escorpiões de Âmbar se enterram na rota. Derrote 10 deles.', 'm0', 10],
      ['Luz petrificada', 'O âmbar antigo vale ouro na cidade. Traga 8.', 'metal', 8],
      ['Ladrões de quatro patas', 'Os chacais levaram metade das provisões! Derrote 10.', 'm1', 10],
      ['Sombra para as tendas', 'Preciso de 10 Madeiras de Palmeira para consertar as tendas.', 'madeira', 10],
      ['Guardas de pedra', 'Os Guardiões de Arenito acordaram nas ruínas. Derrote 8.', 'm2', 8],
      ['Banquete na caravana', 'Hoje é festa! Cozinhe 8 pratos na fogueira.', 'cozinhar', 8],
      ['O trono de areia', 'O Imperador Escorpião se acha dono do deserto. Tire a coroa dele.', 'chefe', 1],
    ],
  },
  {
    nome: 'Ilha Glacial', nv: 76, semente: 7373, som: [[0, 2, 3, 7, 10], 261.63], recorte: 0.5, mata: 0.58,
    cores: { grama: ['#c4dcf0', '#f2f9ff'], areia: '#a8c4e0', agua: [70, 140, 215], borda: '#6a8ab8', terra: [128, 146, 180], flores: ['#9ad8ff', '#c79bff', '#ffffff'] },
    metal: { id: 'criolita', nome: 'Criolita', ic: '🧊', veio: 'Veio de Criolita', suf: 'de Criolita', cor: '#8fd6f5', pedra: '#8aa0c4', brilho: '#c8f4ff' },
    madeira: { id: 'pinhoGelo', nome: 'Pinho Gelado', ic: '🌲', arvore: 'Pinheiro Nevado', suf: 'de Pinho Gelado', cor: '#3f7f98', tronco: '#5a4a5c', forma: 'pinheiro', ponta: '#f4faff' },
    peixe: { cru: 'salmao', nome: 'Salmão Ártico', ic: '🐟', cardume: 'Cardume Ártico', pronto: 'salmaoDefumado', prato: 'Salmão Defumado', icP: '🍣' },
    mobs: [
      { id: 'loboGelo', nome: 'Lobo do Gelo', forma: 'lobo', mod: 'lobo', cor: '#9fc8ee', agressivo: true, vel: 3.0, drop: ['peleGelo', 'Pele Congelada', '🐺'] },
      { id: 'nevasco', nome: 'Espectro da Nevasca', forma: 'espectro', cor: '#a8c0ea', luz: '#7ee6ff', agressivo: true, voa: true, vel: 2.2, drop: ['suspiro', 'Suspiro Gélido', '❄️'] },
      { id: 'golemGelo', nome: 'Golem de Gelo', forma: 'golem', cor: '#8fbce0', luz: '#e8fbff', vel: 1.5, drop: ['nucleoGelo', 'Núcleo de Gelo', '🔷'] },
    ],
    chefe: { id: 'boreal', nome: 'Boreal, o Dragão Branco', forma: 'dragao', cor: '#a4cdf0', luz: '#6ae0ff', vel: 2.0, escala: 1.9, golpes: ['sopro', 'chuva', 'onda'] },
    npc: { nome: 'Capitão Olavo', ic: '🧔', titulo: 'Explorador do gelo', cor: '#3a5a9a', chapeu: '#e8f0ff', barba: true,
      saudacao: 'Meu navio está preso no gelo há dois invernos. Ajude este velho lobo do mar!',
      fim: 'O gelo cedeu e meu navio navega de novo. Suba a bordo quando quiser!' },
    missoes: [
      ['Uivos brancos', 'Os Lobos do Gelo rondam o acampamento toda noite. Derrote 10.', 'm0', 10],
      ['Lenha que queima no frio', 'Sem fogo ninguém dura aqui. Traga 10 Pinhos Gelados.', 'madeira', 10],
      ['Vozes na nevasca', 'Os espectros chamam meus marujos pelo nome. Derrote 10.', 'm1', 10],
      ['Casco novo', 'A criolita não racha com o gelo. Traga 8 para o casco.', 'metal', 8],
      ['Montanhas que andam', 'Os Golens de Gelo estão cercando o navio. Derrote 8.', 'm2', 8],
      ['Rancho da tripulação', 'Barriga quente, coração valente. Traga 5 Salmões Defumados.', 'prato', 5],
      ['O dragão do norte', 'Foi o Boreal quem congelou o mar. Derrote-o e o gelo vai ceder.', 'chefe', 1],
    ],
  },
  {
    nome: 'Recife Perdido', masc: true, nv: 92, semente: 8484, som: [[0, 2, 4, 7, 11], 233.08], recorte: 0.65, mata: 0.55, lagos: 0.27,
    cores: { grama: ['#2a8a94', '#58c0b0'], areia: '#ffd9c0', agua: [24, 110, 200], borda: '#b0607a', terra: [206, 142, 132], flores: ['#ff7a9a', '#ffb23a', '#c79bff', '#ffffff'] },
    metal: { id: 'coral', nome: 'Coral Rubro', ic: '🪸', veio: 'Coral Rubro', suf: 'de Coral', cor: '#ff7a86', pedra: '#a8607c', brilho: '#ff9aa8' },
    madeira: { id: 'algaDura', nome: 'Alga Endurecida', ic: '🌱', arvore: 'Alga Gigante', suf: 'de Alga', cor: '#2fa07a', tronco: '#2a6a5a', forma: 'palmeira' },
    peixe: { cru: 'polvo', nome: 'Polvo Cru', ic: '🐙', cardume: 'Toca de Polvos', pronto: 'polvoGrelhado', prato: 'Polvo Grelhado', icP: '🍢' },
    mobs: [
      { id: 'carangCoral', nome: 'Caranguejo de Coral', forma: 'carang', cor: '#ff6a86', vel: 1.7, drop: ['placaCoral', 'Placa de Coral', '🦀'] },
      { id: 'naga', nome: 'Naga das Marés', forma: 'serpente', cor: '#3a8ae0', luz: '#7ef0ff', agressivo: true, vel: 2.6, drop: ['escamaNaga', 'Escama de Naga', '🐍'] },
      { id: 'mareVivo', nome: 'Maré Viva', forma: 'elemental', cor: '#3ab0f0', luz: '#c8f8ff', agressivo: true, voa: true, vel: 2.1, drop: ['perola', 'Pérola do Fundo', '⚪'] },
    ],
    chefe: { id: 'leviata', nome: 'Leviatã', forma: 'serpente', cor: '#1f5ab0', luz: '#5effd8', vel: 2.0, escala: 2.4, golpes: ['onda', 'investida', 'chuvaForte'] },
    npc: { nome: 'Pérola', ic: '🐚', titulo: 'Mergulhadora', cor: '#1f8aa8', chapeu: '#ff8aa0', bandana: true,
      saudacao: 'Este recife era uma cidade antes de o mar engolir tudo. Ainda dá para ouvir os sinos.',
      fim: 'O mar está calmo. Se ouvir um sino debaixo da água, sou eu dizendo oi.' },
    missoes: [
      ['Pinças coloridas', 'Os Caranguejos de Coral cortam minhas cordas. Derrote 10.', 'm0', 10],
      ['Jantar com tentáculos', 'Mergulhar dá fome! Traga 5 Polvos Grelhados.', 'prato', 5],
      ['Canto das nagas', 'As nagas guardam as ruínas e não gostam de visita. Derrote 10.', 'm1', 10],
      ['Joias do recife', 'Vou refazer o portão da cidade. Traga 8 Corais Rubros.', 'metal', 8],
      ['A água se levanta', 'A maré criou vida e sobe pela praia. Derrote 8 Marés Vivas.', 'm2', 8],
      ['Arpões novos', 'Forje 3 equipamentos para os mergulhadores.', 'forjar', 3],
      ['O que dorme no fundo', 'O Leviatã afundou a cidade uma vez. Não deixe que faça de novo.', 'chefe', 1],
    ],
  },
  {
    nome: 'Ilha das Engrenagens', nv: 108, semente: 9595, som: [[0, 3, 5, 7, 8], 207.65], recorte: 0.3, mata: 0.62, cidade: 'Latônia',
    falas: ['Bem-vindo a Latônia!', 'Tic, tac, tic, tac...', 'Não encoste nas aranhas de latão.', 'Quem deu corda no Colosso?', 'Meu relógio atrasou de novo.', 'Quer um óleo fresquinho?', 'O vapor faz bem para a pele!', 'Belo pet! É de corda?'],
    cores: { grama: ['#7a7448', '#a89c5e'], areia: '#c8b490', agua: [60, 110, 130], borda: '#6a5040', terra: [122, 92, 70], flores: ['#ffb23a', '#ff7a4a', '#e8e0d0'] },
    metal: { id: 'acoVapor', nome: 'Aço a Vapor', ic: '⚙️', veio: 'Veio de Aço', suf: 'a Vapor', cor: '#b08a5a', pedra: '#6a6470', brilho: '#ffb86a' },
    madeira: { id: 'carvalhoFerro', nome: 'Pau-Ferro', ic: '🪵', arvore: 'Árvore de Pau-Ferro', suf: 'de Pau-Ferro', cor: '#b0722e', tronco: '#4a4450', forma: 'copa' },
    peixe: { cru: 'enguia', nome: 'Enguia Elétrica', ic: '🐍', cardume: 'Cardume de Enguias', pronto: 'enguiaFrita', prato: 'Enguia Frita', icP: '🍤' },
    mobs: [
      { id: 'aranhaLatao', nome: 'Aranha de Latão', forma: 'aranha', cor: '#c0883a', agressivo: true, vel: 2.8, drop: ['molas', 'Molas de Latão', '🌀'] },
      { id: 'soldadoCorda', nome: 'Soldado de Corda', forma: 'humano', mod: 'cavaleiro', cor: '#a8684a', agressivo: true, vel: 2.1, drop: ['engrenagem', 'Engrenagem Fina', '⚙️'] },
      { id: 'automato', nome: 'Autômato a Vapor', forma: 'golem', mod: 'colosso', cor: '#8a7a78', luz: '#ff7a2a', vel: 1.6, drop: ['caldeira', 'Caldeira Pequena', '♨️'] },
    ],
    chefe: { id: 'colossoVapor', nome: 'Colosso a Vapor', forma: 'golem', mod: 'troll', cor: '#a8743a', luz: '#ff5a1a', vel: 1.8, escala: 2.3, golpes: ['pancada', 'leque', 'raios', 'onda'] },
    npc: { nome: 'Inventor Bento', ic: '🔧', titulo: 'Relojoeiro de Latônia', cor: '#8a5a2e', chapeu: '#4a3a30', barba: true,
      saudacao: 'Ah, mãos novas! Minhas máquinas funcionam bem demais. Tão bem que me expulsaram da oficina.',
      fim: 'A oficina é minha outra vez! Prometo que as próximas máquinas virão com botão de desligar.' },
    missoes: [
      ['Aranhas de corda', 'Eram para limpar janelas... Derrote 10 Aranhas de Latão.', 'm0', 10],
      ['Peças de reposição', 'Traga 8 de Aço a Vapor para eu consertar o portão.', 'metal', 8],
      ['Guarda desobediente', 'Os Soldados de Corda marcham em cima das hortas. Derrote 10.', 'm1', 10],
      ['Cabos de martelo', 'O Pau-Ferro não quebra nunca. Traga 10.', 'madeira', 10],
      ['Pressão no máximo', 'Os Autômatos vão explodir se ninguém os parar. Derrote 8.', 'm2', 8],
      ['Prova de ferreiro', 'Mostre do que é capaz: forje 4 equipamentos.', 'forjar', 4],
      ['Desligue o Colosso', 'Minha maior invenção, meu maior erro. Desligue o Colosso a Vapor.', 'chefe', 1],
    ],
  },
  {
    nome: 'Pântano Púrpura', masc: true, nv: 124, semente: 1661, som: [[0, 1, 3, 6, 7, 10], 196], recorte: 0.6, mata: 0.52, lagos: 0.27,
    cores: { grama: ['#4a3a6a', '#74588e'], areia: '#8a7a80', agua: [90, 150, 60], borda: '#3a2c4a', terra: [84, 62, 78], flores: ['#b0ff5a', '#ff7ae0', '#7ee6f2'] },
    metal: { id: 'onix', nome: 'Ônix Venenoso', ic: '🟣', veio: 'Veio de Ônix', suf: 'de Ônix', cor: '#6a4a9a', pedra: '#4a4058', brilho: '#b45cff' },
    madeira: { id: 'micelio', nome: 'Talo de Micélio', ic: '🍄', arvore: 'Cogumelo Gigante', suf: 'de Micélio', cor: '#a84ad0', tronco: '#d8cce0', forma: 'cogumelo' },
    peixe: { cru: 'sapo', nome: 'Rã do Brejo', ic: '🐸', cardume: 'Poça de Rãs', pronto: 'ensopadoRa', prato: 'Ensopado de Rã', icP: '🍲' },
    mobs: [
      { id: 'gosmaToxica', nome: 'Gosma Tóxica', forma: 'gosma', cor: '#9ae02a', agressivo: true, vel: 1.8, drop: ['toxina', 'Toxina Pura', '🧫'] },
      { id: 'fungoPodre', nome: 'Fungo Pútrido', forma: 'fungo', cor: '#8a3ac0', luz: '#c8ff5a', agressivo: true, vel: 1.9, drop: ['chapeuFungo', 'Chapéu Púrpura', '🍄'] },
      { id: 'viboraBrejo', nome: 'Víbora do Brejo', forma: 'serpente', cor: '#7a5ab0', luz: '#c8ff5a', agressivo: true, vel: 2.7, drop: ['presaVibora', 'Presa de Víbora', '🦷'] },
    ],
    chefe: { id: 'rainhaAranha', nome: 'Rainha das Teias', forma: 'aranha', cor: '#5a1a7a', vel: 2.3, escala: 2.4, golpes: ['chuvaForte', 'investida', 'leque'] },
    npc: { nome: 'Bruxa Zulmira', ic: '🧙', titulo: 'Alquimista do brejo', cor: '#5a2a7a', chapeu: '#2a1a3a', capuz: true,
      saudacao: 'Hihihi! Não beba a água, não cheire as flores e não discuta com os cogumelos.',
      fim: 'O caldeirão está cheio e as teias sumiram. Quer provar? Não? Mais para mim!' },
    missoes: [
      ['Ingrediente gosmento', 'As Gosmas Tóxicas estragaram meu caldeirão. Derrote 10.', 'm0', 10],
      ['Pedra que envenena', 'Um pouquinho de ônix dá sabor à poção. Traga 8.', 'metal', 8],
      ['Cogumelos malcriados', 'Os Fungos Pútridos responderam para mim! Derrote 10.', 'm1', 10],
      ['Ensopado especial', 'Traga 5 Ensopados de Rã. É para comer mesmo, juro.', 'prato', 5],
      ['Olhos no lodo', 'As Víboras do Brejo não me deixam colher ervas. Derrote 8.', 'm2', 8],
      ['Colheres de micélio', 'Só o talo de micélio não derrete no caldeirão. Traga 10.', 'madeira', 10],
      ['A senhora das teias', 'A Rainha das Teias quer o pântano inteiro. Mostre a ela a saída.', 'chefe', 1],
    ],
  },
  {
    nome: 'Necrópole Lunar', nv: 140, semente: 1717, som: [[0, 2, 3, 5, 8], 185], recorte: 0.45, mata: 0.6,
    cores: { grama: ['#4c5674', '#6e7a98'], areia: '#a0a4b8', agua: [50, 60, 120], borda: '#383e5a', terra: [92, 94, 122], flores: ['#c8d8ff', '#8fe0ff', '#e8e0ff'] },
    metal: { id: 'prataLunar', nome: 'Prata Lunar', ic: '🌙', veio: 'Veio de Prata Lunar', suf: 'de Prata Lunar', cor: '#d8e2ff', pedra: '#5a6080', brilho: '#e8f0ff' },
    madeira: { id: 'teixo', nome: 'Teixo Assombrado', ic: '🪵', arvore: 'Teixo Seco', suf: 'de Teixo', cor: '#8a94c0', tronco: '#3c384c', forma: 'seca' },
    peixe: { cru: 'peixeOsso', nome: 'Peixe-Osso', ic: '🦴', cardume: 'Cardume Fantasma', pronto: 'caldoLunar', prato: 'Caldo Lunar', icP: '🍜' },
    mobs: [
      { id: 'caoTumulo', nome: 'Cão dos Túmulos', forma: 'lobo', mod: 'lobo', cor: '#5a5678', agressivo: true, vel: 3.1, drop: ['coleira', 'Coleira Enferrujada', '⛓️'] },
      { id: 'reiEsqueleto', nome: 'Guarda Real Morto', forma: 'humano', mod: 'esqueleto', cor: '#e8ead8', agressivo: true, vel: 2.2, drop: ['ossoReal', 'Osso Real', '🦴'] },
      { id: 'ceifador', nome: 'Ceifador', forma: 'espectro', cor: '#3a3a5c', luz: '#8fffd0', agressivo: true, voa: true, vel: 2.3, drop: ['mortalha', 'Mortalha Sombria', '🖤'] },
    ],
    chefe: { id: 'reiLich', nome: 'Rei Lich Mordrak', forma: 'espectro', cor: '#4a2a6a', luz: '#6affc0', voa: true, vel: 2.0, escala: 2.1, golpes: ['cruzDupla', 'chuvaForte', 'onda'] },
    npc: { nome: 'Coveiro Anselmo', ic: '⚰️', titulo: 'Zelador da Necrópole', cor: '#3a4058', chapeu: '#20243a', barba: true,
      saudacao: 'Enterrei todos direitinho, eu juro. O problema é que eles não ficam lá.',
      fim: 'Silêncio, enfim. É o melhor som do mundo para um coveiro.' },
    missoes: [
      ['Latidos do além', 'Os Cães dos Túmulos desenterram tudo que eu enterro. Derrote 10.', 'm0', 10],
      ['Caixões reforçados', 'Teixo prende os mortos no lugar. Traga 10.', 'madeira', 10],
      ['A guarda não descansa', 'Os Guardas Reais voltaram ao posto. Derrote 10.', 'm1', 10],
      ['Prata para as lápides', 'Prata Lunar mantém os espíritos quietos. Traga 8.', 'metal', 8],
      ['A colheita acabou', 'Os Ceifadores querem mais almas do que deviam. Derrote 8.', 'm2', 8],
      ['Ceia da meia-noite', 'Vigia longa pede comida quente. Cozinhe 10 pratos.', 'cozinhar', 10],
      ['O rei sem túmulo', 'O Rei Lich Mordrak acordou todos eles. Coloque-o de volta no chão.', 'chefe', 1],
    ],
  },
  {
    nome: 'Pico da Tempestade', masc: true, nv: 156, semente: 1818, som: [[0, 2, 5, 7, 10], 277.18], recorte: 0.55, mata: 0.66,
    cores: { grama: ['#3a5a7c', '#5c86a4'], areia: '#a4b0c4', agua: [70, 80, 150], borda: '#46506e', terra: [98, 100, 130], flores: ['#fff27a', '#8fe0ff', '#ffffff'] },
    metal: { id: 'tempestita', nome: 'Tempestita', ic: '⚡', veio: 'Veio de Tempestita', suf: 'de Tempestita', cor: '#6aa0ff', pedra: '#4c587c', brilho: '#fff27a' },
    madeira: { id: 'cedroRaio', nome: 'Cedro do Raio', ic: '🪵', arvore: 'Cedro Atingido', suf: 'do Raio', cor: '#4a78a8', tronco: '#5a4a48', forma: 'pinheiro', ponta: '#fff27a' },
    peixe: { cru: 'voador', nome: 'Peixe-Voador', ic: '🐠', cardume: 'Peixes-Voadores', pronto: 'voadorBrasa', prato: 'Peixe-Voador na Brasa', icP: '🍱' },
    mobs: [
      { id: 'harpiaTrovao', nome: 'Harpia do Trovão', forma: 'harpia', cor: '#5a6ad0', agressivo: true, voa: true, vel: 3.0, drop: ['plumaTrovao', 'Pluma do Trovão', '🪶'] },
      { id: 'dracoRaio', nome: 'Draco Elétrico', forma: 'lobo', mod: 'reptil', cor: '#3a6ac0', luz: '#fff27a', agressivo: true, vel: 2.8, drop: ['escamaRaio', 'Escama Elétrica', '🔋'] },
      { id: 'raioVivo', nome: 'Raio Vivo', forma: 'elemental', cor: '#8a8aff', luz: '#fff9b0', agressivo: true, voa: true, vel: 2.6, drop: ['centelha', 'Centelha Presa', '⚡'] },
    ],
    chefe: { id: 'roca', nome: 'Roca, Asa do Trovão', forma: 'harpia', cor: '#3a3a9a', voa: true, vel: 2.4, escala: 2.3, golpes: ['cruzDupla', 'investida', 'chuvaForte', 'onda'] },
    npc: { nome: 'Mestre Aruã', ic: '🌩️', titulo: 'Monge da tempestade', cor: '#e0a83a', chapeu: '#3a5a9a', bandana: true,
      saudacao: 'Respire. Conte até o trovão. Se ainda estiver de pé, podemos conversar.',
      fim: 'Você aprendeu a ouvir a tempestade. Agora é ela quem escuta você.' },
    missoes: [
      ['Asas elétricas', 'As Harpias do Trovão derrubam os sinos do templo. Derrote 10.', 'm0', 10],
      ['Para-raios', 'A Tempestita chama o raio para longe. Traga 10.', 'metal', 10],
      ['Dentes de faísca', 'Os Dracos Elétricos dormem na escadaria. Acorde 10 deles.', 'm1', 10],
      ['Refeição leve', 'Quem luta no céu come o que voa. Traga 6 Peixes-Voadores na Brasa.', 'prato', 6],
      ['Pegue o raio', 'Dizem que não dá para vencer um raio. Vença 8.', 'm2', 8],
      ['Armas do templo', 'Forje 4 equipamentos para os novos monges.', 'forjar', 4],
      ['A asa do trovão', 'Roca trouxe a tempestade que nunca termina. Suba até o pico e acabe com ela.', 'chefe', 1],
    ],
  },
  {
    nome: 'Ilha do Vazio', nv: 172, semente: 1919, som: [[0, 1, 4, 6, 8], 164.81], recorte: 0.7, mata: 0.57,
    cores: { grama: ['#2c2250', '#46347a'], areia: '#5c4c84', agua: [30, 14, 60], borda: '#1e1838', terra: [66, 48, 104], flores: ['#ff5ae0', '#8a5aff', '#5effe8'] },
    metal: { id: 'vazita', nome: 'Vazita', ic: '🔮', veio: 'Veio de Vazita', suf: 'do Vazio', cor: '#7a3ae0', pedra: '#2e2850', brilho: '#ff5ae0' },
    madeira: { id: 'cristalVivo', nome: 'Ramo de Cristal', ic: '💠', arvore: 'Árvore de Cristal', suf: 'de Cristal Vivo', cor: '#8a4dff', tronco: '#3a2c5c', forma: 'cristal' },
    peixe: { cru: 'abissal', nome: 'Peixe Abissal', ic: '🐡', cardume: 'Cardume Abissal', pronto: 'abissalReal', prato: 'Abissal Real', icP: '🍥' },
    mobs: [
      { id: 'diabreteVazio', nome: 'Diabrete do Vazio', forma: 'humano', mod: 'diabrete', cor: '#4a3a8a', agressivo: true, vel: 3.0, drop: ['garraVazio', 'Garra do Vazio', '🌑'] },
      { id: 'fragmento', nome: 'Fragmento do Vazio', forma: 'elemental', cor: '#7a2ad0', luz: '#ff8af0', agressivo: true, voa: true, vel: 2.4, drop: ['estilhaco', 'Estilhaço Negro', '🔻'] },
      { id: 'devorador', nome: 'Devorador', forma: 'planta', cor: '#5a1a8a', luz: '#ff5ae0', agressivo: true, vel: 2.2, drop: ['olhoVazio', 'Olho do Vazio', '👁️'] },
    ],
    chefe: { id: 'titaVazio', nome: 'Titã do Vazio', forma: 'golem', mod: 'titaVazio', cor: '#3a2a6a', luz: '#ff5ae0', vel: 1.9, escala: 2.4, golpes: ['cruzDupla', 'onda', 'leque', 'chuvaForte'] },
    npc: { nome: 'Eco', ic: '👤', titulo: 'Viajante perdida', cor: '#6a4ab0', chapeu: '#1c1638', capuz: true,
      saudacao: 'Você também caiu? Não... você veio porque quis. Isso é novo por aqui.',
      fim: 'Já consigo ver as estrelas daqui. Obrigada. Acho que lembrei o caminho de casa.' },
    missoes: [
      ['Sombras com garras', 'Os Diabretes do Vazio roubam lembranças. Derrote 10 e talvez eu lembre das minhas.', 'm0', 10],
      ['O que brilha no escuro', 'A Vazita guarda ecos de outros lugares. Traga 10.', 'metal', 10],
      ['Pedaços do nada', 'Derrote 10 Fragmentos do Vazio antes que se juntem.', 'm1', 10],
      ['Um caminho de cristal', 'Com 12 Ramos de Cristal dá para abrir uma passagem.', 'madeira', 12],
      ['Fome sem fim', 'Os Devoradores comem até a luz. Derrote 8.', 'm2', 8],
      ['Sabor de casa', 'Faz tanto tempo que não como... Traga 6 Abissais Reais.', 'prato', 6],
      ['O dono do silêncio', 'O Titã do Vazio segura a porta de saída. Derrube-o.', 'chefe', 1],
    ],
  },
  {
    nome: 'Coroa da Aurora', nv: 188, semente: 2020, som: [[0, 2, 4, 7, 9, 11], 329.63], recorte: 0.4, mata: 0.62, cidade: 'Aurélia',
    falas: ['Bem-vindo a Aurélia!', 'Daqui se veem todas as ilhas.', 'As estrelas estão inquietas...', 'A Aurora era gentil, antes.', 'Você veio de tão longe!', 'Dizem que você venceu o Titã.', 'Quer polir essa armadura?', 'Que pet lindo!'],
    cores: { grama: ['#5ac8b0', '#a4f0d0'], areia: '#fdf4e0', agua: [120, 130, 235], borda: '#8a80c0', terra: [214, 196, 226], flores: ['#ffd75e', '#ff9ae0', '#ffffff', '#b48cff'] },
    metal: { id: 'estelar', nome: 'Metal Estelar', ic: '🌟', veio: 'Meteorito', suf: 'de Metal Estelar', cor: '#fff0c8', pedra: '#6a6aa0', brilho: '#7effea' },
    madeira: { id: 'freixoCeu', nome: 'Freixo Celeste', ic: '🪵', arvore: 'Freixo da Aurora', suf: 'Celeste', cor: '#f0a0e0', tronco: '#f4ecff', forma: 'copa' },
    peixe: { cru: 'carpaEstelar', nome: 'Carpa Estelar', ic: '🎏', cardume: 'Cardume Estelar', pronto: 'manjar', prato: 'Manjar da Aurora', icP: '🍱' },
    mobs: [
      { id: 'cavEstelar', nome: 'Cavaleiro Estelar', forma: 'humano', mod: 'cavaleiro', cor: '#8a9af0', agressivo: true, vel: 2.4, drop: ['brasao', 'Brasão Estelar', '🔰'] },
      { id: 'cosmica', nome: 'Serpente Cósmica', forma: 'serpente', cor: '#6a4ad8', luz: '#ffd75e', agressivo: true, vel: 2.9, drop: ['escamaCosmica', 'Escama Cósmica', '🌌'] },
      { id: 'dragaoAstral', nome: 'Dragão Astral', forma: 'dragao', cor: '#4ab8c8', luz: '#ffe9a0', agressivo: true, vel: 2.2, drop: ['coracaoAstral', 'Coração Astral', '💖'] },
    ],
    chefe: { id: 'primordial', nome: 'Aurora Primordial', forma: 'serafim', cor: '#8af0e0', voa: true, vel: 2.2, escala: 2.1, golpes: ['cruzDupla', 'chuvaForte', 'onda', 'leque', 'investida'] },
    npc: { nome: 'Rainha Aurélia', ic: '👑', titulo: 'Senhora da Coroa', cor: '#f4e8ff', chapeu: '#ffd75e', capuz: true,
      saudacao: 'Vi sua luz desde a Alvorada, ilha após ilha. Falta só mais um passo, e é o mais difícil.',
      fim: 'A Aurora voltou a ser luz. Da Alvorada até aqui, todas as ilhas sabem o seu nome.' },
    missoes: [
      ['Juramento quebrado', 'Os Cavaleiros Estelares esqueceram a quem serviam. Derrote 12.', 'm0', 12],
      ['Um pedaço do céu', 'As muralhas pedem Metal Estelar. Traga 10.', 'metal', 10],
      ['Entre as estrelas', 'As Serpentes Cósmicas apertam a cidade. Derrote 12.', 'm1', 12],
      ['Jantar real', 'Receba meus convidados com 6 Manjares da Aurora.', 'prato', 6],
      ['Fogo antigo', 'Os Dragões Astrais acordaram com fome. Derrote 10.', 'm2', 10],
      ['As últimas armas', 'Forje 5 equipamentos. Vamos precisar de cada um.', 'forjar', 5],
      ['A primeira luz', 'A Aurora Primordial criou as ilhas e agora quer apagá-las. Salve todas elas.', 'chefe', 1],
    ],
  },
];

// ---------------------------------------------------------------------
//  Registro nas tabelas do jogo
// ---------------------------------------------------------------------
// monstro das ilhas altas: a força vem da curva, o resto vem da descrição
function monstroAlto(b, nv, papel, chefe) {
  const C = CURVA_ALTA, f = chefe ? PAPEL_CHEFE : PAPEIS[papel], red = (v) => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.round(v / p) * p; };
  const ouro = C.ouro(nv) * (chefe ? f.ouro : f.xp);
  return {
    nome: b.nome, nv, vida: red(C.vida(nv) * f.vida), dano: red(C.dano(nv) * f.dano), def: Math.round(C.def(nv) * f.def), xp: red(C.xp(nv) * f.xp),
    ouro: [red(ouro * 0.7), red(ouro * 1.3)], drop: b.drop[0], cor: b.cor, luz: b.luz, forma: b.forma, mod: b.mod,
    agressivo: !!b.agressivo || !!chefe, vel: b.vel, voa: !!b.voa, chefe: !!chefe, escala: chefe ? b.escala : undefined, golpe: chefe ? 1.45 : undefined,
  };
}
ILHAS_ALTAS.forEach((a, k) => {
  const tier = 5 + k, col = 40 + k * 10, valor = Math.round(28 + 14 * (k + 1) + k * k * 2), xpCol = Math.round(xpPara(col) / 36);
  a.tier = tier;
  const mat = (id, nome, ic, v, extra) => { MATERIAIS[id] = Object.assign({ nome, ic, valor: v }, extra); return id; };
  // coleta
  mat(a.metal.id, a.metal.nome, a.metal.ic, valor); mat(a.madeira.id, a.madeira.nome, a.madeira.ic, Math.round(valor * 0.85));
  mat(a.peixe.cru, a.peixe.nome, a.peixe.ic, Math.round(valor * 0.9), { desc: 'Cozinhe na fogueira para poder comer.' });
  const cura = Math.round(CURA_ALTA(a.nv) / 10) * 10;
  mat(a.peixe.pronto, a.peixe.prato, a.peixe.icP, Math.round(valor * 1.8), { cura, desc: `Recupera ${cura.toLocaleString('pt-BR')} de vida.` });
  COMIDAS.push(a.peixe.pronto);
  COZINHA.push({ cru: a.peixe.cru, pronto: a.peixe.pronto, nv: col, xp: Math.round(xpCol * 1.05) });
  const T = Math.min(6, 3.6 + (k + 1) * 0.2);
  RECURSOS['arvore' + tier] = { nome: a.madeira.arvore, hab: 'lenhador', nv: col, item: a.madeira.id, xp: xpCol, tempo: T, cargas: [3, 5], forma: 'arvore', cor: a.madeira.cor, tronco: a.madeira.tronco, copa: a.madeira.forma, ponta: a.madeira.ponta };
  RECURSOS['rocha' + tier] = { nome: a.metal.veio, hab: 'mineracao', nv: col, item: a.metal.id, xp: Math.round(xpCol * 1.1), tempo: T + 0.2, cargas: [2, 4], forma: 'rocha', cor: a.metal.brilho, pedra: a.metal.pedra };
  RECURSOS['pesca' + tier] = { nome: a.peixe.cardume, hab: 'pesca', nv: col, item: a.peixe.cru, xp: Math.round(xpCol * 1.05), tempo: T + 0.6, cargas: [99, 99], forma: 'pesca' };
  // monstros, chefe e os materiais que soltam
  a.mobs.forEach((b, i) => { mat(b.drop[0], b.drop[1], b.drop[2], valor); MONSTROS[b.id] = monstroAlto(b, a.nv + i * 5, i, false); });
  a.chefe.drop = a.mobs[2].drop;
  MONSTROS[a.chefe.id] = monstroAlto(a.chefe, a.nv + (k === ILHAS_ALTAS.length - 1 ? 17 : 15), 0, true);
  // equipamentos
  TIER_MAT[tier] = { metal: a.metal.id, madeira: a.madeira.id, a: a.mobs[0].drop[0], b: a.mobs[1].drop[0], c: a.mobs[2].drop[0] };
  NV_TIER[tier] = a.nv; NOME_TIER[tier] = a.metal.suf; NOME_TIER_MADEIRA[tier] = a.madeira.suf;
  ILHAS.push({
    nome: a.nome, masc: a.masc, nivel: `${a.nv}–${MONSTROS[a.chefe.id].nv}`, tier, semente: a.semente, cores: a.cores, cidade: a.cidade, falas: a.falas, som: a.som,
    recorte: a.recorte, mata: a.mata, lagos: a.lagos,
    monstros: a.mobs.map((b, i) => [b.id, i < 2 ? 6 : 5]), chefe: a.chefe.id,
    recursos: { arvore: 'arvore' + tier, rocha: 'rocha' + tier, pesca: 'pesca' + tier },
  });
});

// NPC da ilha alta, com as recompensas calculadas pelo nível
function npcAlto(a, k) {
  const L = a.nv, m = a.mobs, hab = { metal: 'mineracao', madeira: 'lenhador', prato: 'cozinha', forjar: 'forja', cozinhar: 'cozinha' };
  const missoes = a.missoes.map(([nome, fala, tipo, qtd], i) => {
    const caca = /^m\d$/.test(tipo), nvM = caca ? L + tipo[1] * 5 : L + 5, ouro = Math.round(CURVA_ALTA.ouro(nvM) * 16 / 50) * 50;
    const obj = caca ? { tipo: 'matar', mid: m[+tipo[1]].id, qtd }
      : tipo === 'chefe' ? { tipo: 'matar', mid: a.chefe.id, qtd: 1 }
      : tipo === 'metal' || tipo === 'madeira' ? { tipo: 'entregar', item: a[tipo].id, qtd }
      : tipo === 'prato' ? { tipo: 'entregar', item: a.peixe.pronto, qtd } : { tipo, qtd };
    let rec;
    if (tipo === 'chefe') rec = { ouro: ouro * 5, xp: { combate: Math.round(xpPara(L + 15) / 100) * 100 }, mats: { cristal: 5 + k }, item: 3, pontos: 3 };
    else if (caca) rec = { ouro, xp: { combate: Math.round(xpPara(nvM) * 0.4 / 50) * 50 }, ...[{ mats: { essencia: 8 + k } }, { item: 2 }, { pontos: 2 }][+tipo[1]] };
    else rec = { ouro, xp: { [hab[tipo]]: Math.round(xpPara(40 + k * 10) * 0.5 / 50) * 50 }, mats: i % 2 ? { pocao: 8 } : { essencia: 8 + k, cristal: 1 } };
    return { nome, fala, obj, rec };
  });
  return Object.assign({}, a.npc, { missoes });
}
