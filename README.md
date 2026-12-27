# Ilha Aurora

RPG de ilhas para Android, em visão isométrica: escolha uma classe, cace monstros,
colete recursos, forje equipamentos com raridades e bônus sorteados, derrote os chefes
e viaje de barco para ilhas cada vez mais perigosas.

> Versão 0.1: jogo solo, com o progresso salvo no celular. O modo online (jogadores
> se vendo no mapa) é o próximo grande passo.

## Como baixar e instalar

1. Abra a página **Releases** deste repositório no celular.
2. Toque em **IlhaAurora.apk** na versão mais recente.
3. Abra o arquivo. Na primeira vez, permita "instalar apps desconhecidos".
4. Novas versões instalam por cima, sem perder o personagem.

## O que tem no jogo

- **Classes:** Guerreiro (corpo a corpo, resistente), Mago (dano mágico à distância),
  Arqueiro (ataques rápidos e críticos) e Clérigo (meia distância, cura a si e aos amigos), cada uma com 8 habilidades liberadas nos níveis 1, 10, 20, 30, 50, 90, 130 e 180 de Combate:
  - Guerreiro: Redemoinho, Investida (atordoa), Grito de Guerra (+dano e defesa), Golpe Sísmico (onda em linha),
    Salto Esmagador, Sede de Sangue (ataque rápido e roubo de vida), Muralha (menos dano recebido) e Fúria dos Titãs (ondas em volta).
  - Mago: Meteoro, Raio em Cadeia, Escudo Arcano (absorve dano), Nevasca (área que deixa lento),
    Passo Arcano (teleporte), Orbe do Vazio (puxa os monstros), Distorção do Tempo (zera recargas) e Chuva de Meteoros.
  - Arqueiro: Chuva de Flechas, Tiro Perfurante, Disparo Triplo, Armadilha de Gelo (congela),
    Flecha Explosiva (deixa fogo no chão), Olhar do Falcão (crítico e velocidade), Marca do Caçador (+30% de dano no alvo) e Tempestade de Flechas.
  - Clérigo: Luz Sagrada (dano em volta e cura), Martelo Divino (atordoa), Bênção (+dano, defesa e cura), Julgamento (até 6 inimigos),
    Solo Sagrado (fere e cura numa área), Lança de Luz, Anjo da Guarda (evita uma queda) e Ira Celestial.
  - A barra tem 3 espaços, mais um no nível 50 e outro no 90. Em 📜 Habilidades dá para escolher quais ficam nela; o AUTO usa só as da barra.
- **Árvore de passivas:** 512 pontos numa árvore única, no estilo do Path of Exile, com 1 ponto por nível de Combate. Cada classe
  começa num canto e pode chegar à área das outras. No centro das rodas ficam 28 **Mestres**, que mudam o jeito de lutar
  (projétil adicional, ricochete, conjuração dupla, golpe duplo, veneno, fúria, renascer...), e os 20 losangos dourados são
  fortes, mas cobram um preço. A lista ⭐ Mestres mostra quantos pontos faltam até cada um.
- **14 ilhas, do nível 1 ao 205:** Ilha da Alvorada (Nv 1–10), Ilha Brumosa (Nv 11–21), Ilha Ígnea (Nv 22–32) e Ilha Áurea (Nv 33–43),
  com a cidade de Solara e equipamentos de Solarita.
  Depois vêm Ilha Esmeralda (44–59), Deserto de Âmbar (60–75), Ilha Glacial (76–91), Recife Perdido (92–107),
  Ilha das Engrenagens (108–123), Pântano Púrpura (124–139), Necrópole Lunar (140–155), Pico da Tempestade (156–171),
  Ilha do Vazio (172–187) e Coroa da Aurora (188–205). O nível máximo das habilidades é 250.
  Cada uma tem seus recursos, 3 monstros com drops próprios e um chefe. Vencer o chefe
  libera o barco para a próxima ilha.
- **Maestria:** a partir do nível 45 de Combate, os pontos de passiva também podem ir para Fúria, Vigor, Guarda e Fortuna, que se repetem até 60 vezes.
- **Missões e NPCs:** cada ilha tem um morador perto da doca (Vovô Tobias, Irmã Lume, Mestra Brasa, Sábia Helena e mais dez)
  com 7 missões em sequência: caçar, entregar materiais, forjar, cozinhar e derrotar o chefe. As
  recompensas incluem ouro, XP, Cristais Aurora, equipamentos e pontos de atributo. Depois da última,
  o NPC oferece caçadas repetíveis. O ❗ acima do NPC indica missão nova e o ❓ que dá para entregar.
  No multijogador, quem ajuda a derrotar um monstro também avança a própria missão.
- **Abismo da Aurora (pós-32):** derrotar o Wyrm de Magma abre um portal para uma masmorra de andares
  sem fim, acessada pelo ⛵ Barco. Cada andar é uma ilha flutuante com monstros e um chefe (Eco) mais
  fortes, mais XP, ouro e drops. Vencer o chefe libera o próximo andar, e a cada 5 andares ele deixa um item Épico.
- **Habilidades:** Combate, Defesa, Mineração, Forja, Lenhador, Pesca e Cozinha, cada uma com seu nível.
  Peixes são cozidos na fogueira da doca (com chance de queimar nos níveis baixos).
- **Pets (🐾):** escolha um companheiro (Gosminha, Lobinho ou Casquinha) que segue você, ataca o seu alvo
  e dá bônus. Ele ganha XP junto com você, até o seu nível de Combate, e muda de forma nos níveis 10 e 25,
  quando aprende e melhora uma habilidade própria. Golenzinho, Dragonete e Aurorinha aparecem ao vencer a
  Sentinela, o Wyrm e o Guardião da Aurora. Peixes cozidos dão XP extra ao pet.
- **Itens em blocos:** equipamentos, materiais, peixes e comidas têm modelos no mesmo estilo do mundo (`js/voxel_itens.js`).
  A cor do equipamento vem do tier, a joia vem da raridade, e a peça ganha enfeites nos tiers 4, 8 e 12.
- **Auto venda (🎒):** vende na hora os equipamentos que os monstros soltam, nas raridades escolhidas (Comum, Incomum ou Raro).
  Começa desligada e nunca vende peças equipadas, Épicos, Conjunto da Aurora nem itens protegidos com 🔒. Também dá para vender direto na mochila.
- **Aba extra (🎒):** mais 40 espaços na mochila. Por enquanto é de todos; a regra de quem tem direito fica em `temAbaExtra`, no `venda.js`.
- **Baú (📦):** perto da doca, guarda materiais e equipamentos. É o mesmo em todas as ilhas e pode ser ampliado com ouro.
- **Vários personagens:** até 6 no mesmo aparelho, cada um com o próprio nível, ouro, mochila, baú e pets. A escolha fica na tela inicial;
  durante o jogo, 📜 Opções, Trocar ou criar personagem.
- **Tutorial:** personagens novos começam com o Vovô Tobias ensinando a andar, lutar, coletar, forjar e equipar. Dá para pular.
- **Missões diárias (🎁):** 3 missões por dia. Completar as três abre o baú do dia, que melhora por 7 dias seguidos.
- **Conquistas (🎁):** 30 metas com ouro, cristais e pontos de atributo.
- **Golpes de chefe:** os chefes avisam os golpes fortes com uma área vermelha no chão. Saia a tempo, ou atordoe o chefe
  para interromper. Com pouca vida, eles golpeiam mais vezes.
- **Resistência a atordoamento (🛡️):** depois de ser atordoado ou congelado, o monstro resiste por 5s e o chefe por 12s,
  venha o próximo atordoamento de habilidade, passiva, pet ou amigo.
- **Código de backup:** em 📜 Opções, o personagem vira um texto para copiar ou enviar. O mesmo código recupera tudo em outro celular.
- **Atributos:** cada nível em qualquer habilidade dá 1 ponto para Força, Agilidade, Destreza,
  Inteligência, Vitalidade ou Sorte. Dá para redistribuir os pontos pagando ouro.
  - Força: dano (principal do Guerreiro), defesa e redução do dano recebido, que nunca passa de 20%.
  - Agilidade: coleta mais rápida (e um pouco de velocidade de ataque e de movimento).
  - Destreza: forja mais rápida e mais chance de raridade alta ao criar.
  - Inteligência: chance de vir um bônus a mais no item e de subir a raridade na reforja.
  - Sorte: crítico, chance de drop e valores melhores nos bônus sorteados.
- **Jogar junto no Wi-Fi:** sem internet e sem servidor. Um celular cria a sala (🌐) e os
  outros na mesma rede entram pela lista ou pelo IP. Monstros, eventos e viagens de barco
  são compartilhados, quem ajuda a derrotar um monstro ganha XP e drops, e tem chat.
- **Som e música:** efeitos para golpes, magias, flechas, coleta, moedas, drops, nível, forja e eventos,
  e música ambiente que muda por ilha, à noite e no Abismo. Tudo gerado no próprio jogo, sem arquivos
  de áudio. O botão 🔊 liga e desliga.
- **Visual em blocos (voxel):** personagens, monstros, árvores e construções feitos de blocos com
  textura em pixel art, que viram para 4 direções e mostram o equipamento. Ilhas flutuantes com ruínas,
  cristais violeta que brilham à noite, mar animado, dia e noite, e interface azul-noite e violeta.
  Há um minimapa no canto e arcos no chão com a vida e a recarga da habilidade. Tudo é gerado no próprio jogo, sem arquivos de imagem.
- **Forja:** cria equipamentos a partir dos materiais. Cada item tem raridade
  (Comum, Incomum, Raro, Épico) e bônus sorteados com tiers (T5 a T1). O nível do item
  limita os melhores tiers.
- **Reforja:** gasta Essência Arcana e ouro para sortear os bônus de novo, com chance de
  subir a raridade. O Cristal Aurora dobra essa chance e favorece tiers melhores.
- **Fenda Aurora (evento):** de tempos em tempos se abre em uma ilha, com cristais raros e o
  Guardião da Aurora, que solta peças do **Conjunto da Aurora** (bônus por 2, 4 e 7 peças).
  Na Reforja, essas peças sobem de tier (sem sorteio) até o melhor tier que o jogador alcança,
  gastando materiais daquele tier, essência, cristais e ouro. Elas também podem receber adicionais
  sorteados, até a quantidade de bônus de um Épico, por um custo maior que a reforja comum.

- **Atlas:** depois de vencer a Aurora Primordial, o mapa do ⛵ Barco se abre para o norte e não tem fim.
  Cada ilha é aberta com uma **Carta**: o grau dela decide a força dos monstros e o **grau dos itens**.
  É uma vida por Carta. O chefe sempre solta uma Carta do grau seguinte, e a cada 10 graus vencidos
  aquele grau ganha Cartas grátis. Reforjar a Carta põe perigos em troca de mais prêmios. O Conjunto da
  Aurora sobe de grau com Pó Estelar. Quanto maior o grau, menos tempo o chefe
  espera entre os golpes. A dificuldade está em `CURVA_ATLAS`, no `atlas.js`.

## Como jogar

- Toque no chão para andar, num monstro para atacar e numa árvore, rocha ou cardume para coletar.
- Arraste o dedo no chão (ou use a base no canto) para andar com o direcional. ⚔️ ataca o monstro mais perto.
- 🎒 mochila e equipamento · 📜 habilidades e atributos · 🧪 comer/poção · botão grande: habilidade da classe.
- 🔊 som ligado/desligado · 🌐 jogar junto no mesmo Wi-Fi · 💬 conversar com o grupo.
- A 🔨 Forja, o 💰 Mercador, o ⛵ Barco e o NPC de missões ficam perto da doca de cada ilha.

## Organização do projeto

| Caminho | O que é |
|---|---|
| `app/src/main/assets/www/js/dados.js` | Classes, itens, bônus, monstros, recursos e ilhas (equilíbrio do jogo) |
| `app/src/main/assets/www/js/ilhas_altas.js` | As 10 ilhas do nível 44 ao 205: cores, materiais, monstros, chefes, NPCs, missões e a curva de força |
| `app/src/main/assets/www/js/voxel_altas.js` | Modelos de blocos dos monstros e árvores dessas ilhas |
| `app/src/main/assets/www/js/itens.js` | Geração de itens, raridades, forja e reforja |
| `app/src/main/assets/www/js/mundo.js` | Geração das ilhas, mapa isométrico e caminhos |
| `app/src/main/assets/www/js/jogo.js` | Personagem, atributos, combate, coleta e eventos |
| `app/src/main/assets/www/js/abismo.js` | Abismo da Aurora: andares, escala dos monstros e portal |
| `app/src/main/assets/www/js/atlas.js` | Atlas: Cartas, graus, perigos, rotas, prêmios e a curva de força |
| `app/src/main/assets/www/js/atlas_tela.js` | Mapa do Barco e escolha de Cartas |
| `app/src/main/assets/www/js/habilidades.js` | Habilidades de classe dos níveis 1 a 30, barra de atalhos e escudo |
| `app/src/main/assets/www/js/habilidades_altas.js` | Habilidades dos níveis 50 a 180, bônus temporários, zonas no chão e escolha da barra |
| `app/src/main/assets/www/js/pets.js` | Pets: bônus, evolução, combate, modelos e tela |
| `app/src/main/assets/www/js/progresso.js` | Missões diárias, baú, conquistas e código de backup |
| `app/src/main/assets/www/js/passivas.js` | Miolo da árvore de passivas, regras e maestria |
| `app/src/main/assets/www/js/passivas_mestre.js` | Rodas de fora da árvore, Mestres e os efeitos deles em combate |
| `app/src/main/assets/www/js/arvore_tela.js` | Tela da árvore de passivas |
| `app/src/main/assets/www/js/bau.js` | Baú de itens |
| `app/src/main/assets/www/js/venda.js` | Aba extra da mochila e auto venda |
| `app/src/main/assets/www/js/personagens.js` | Vagas de personagem e tela inicial (escolher, criar e apagar) |
| `app/src/main/assets/www/js/tutorial.js` | Tutorial do Vovô Tobias |
| `app/src/main/assets/www/js/golpes.js` | Golpes avisados dos chefes e controle direcional |
| `app/src/main/assets/www/js/som.js` | Efeitos sonoros e música ambiente (Web Audio) |
| `app/src/main/assets/www/js/missoes.js` | NPCs, missões de cada ilha, diário e caçadas repetíveis |
| `app/src/main/assets/www/js/voxel.js` | Motor de blocos e modelos (personagens, monstros, árvores, prédios) |
| `app/src/main/assets/www/js/visual.js` | Desenho, dia e noite, luzes e partículas |
| `app/src/main/assets/www/js/rede.js` | Multijogador no Wi-Fi (sala, sincronia dos monstros, chat) |
| `app/src/main/java/com/ilhaaurora/jogo/ServidorLan.java` | Servidor de sala que roda no celular do anfitrião |
| `app/src/main/assets/www/js/interface.js` | HUD e telas (mochila, atributos, forja, fogueira, mercador, barco) |
| `.github/workflows/gerar-apk.yml` | Gera o APK automaticamente a cada atualização |

Para testar no computador, abra `app/src/main/assets/www/index.html` no navegador.

> A chave de assinatura (`app/aurora.keystore`) fica no repositório para que todas as
> versões instalem por cima das anteriores. Troque-a por uma chave privada antes de
> publicar na Play Store.

A fonte dos títulos é a Jersey 15 (© The Soft Type Project Authors, licença SIL OFL 1.1).
