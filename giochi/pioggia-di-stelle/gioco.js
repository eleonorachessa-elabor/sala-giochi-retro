/* =====================================================================
   PIOGGIA DI STELLE — anni '80
   Il robottino BIP raccoglie stelle cadenti e schiva i meteoriti.
   Più stelle di fila = moltiplicatore più alto. Ogni 250 punti si sale
   di livello e il cielo diventa più affollato.
   ===================================================================== */

const W = 160, H = 144, SUOLO = 128;

// --- SPRITE ---------------------------------------------------------
const BIP_1 = Retro.sprite([
  '....R....',
  '....S....',
  '.CCCCCCC.',
  '.CBNCBNC.',
  '.CCCCCCC.',
  '.CCPPPCC.',
  '..CCCCC..',
  '.SCCCCCS.',
  '..S...S..',
  '.SS...SS.',
]);
const BIP_2 = Retro.sprite([
  '....R....',
  '....S....',
  '.CCCCCCC.',
  '.CBNCBNC.',
  '.CCCCCCC.',
  '.CCPPPCC.',
  '..CCCCC..',
  '.SCCCCCS.',
  '...S.S...',
  '..SS.SS..',
]);
const STELLA = Retro.sprite([
  '...G...',
  '..GGG..',
  'GGGBGGG',
  '.GGGGG.',
  '..GGG..',
  '.GG.GG.',
  '.G...G.',
]);
const METEORA = Retro.sprite([
  '..MMMM..',
  '.MAMMMM.',
  'MAAMMMMM',
  'MMMMMAMM',
  'MMMMAAMM',
  'MMMMMMMM',
  '.MMMAMM.',
  '..MMMM..',
]);
const CUORE = Retro.sprite([
  '.PP.PP.',
  'PBPPPPP',
  'PPPPPPP',
  '.PPPPP.',
  '..PPP..',
  '...P...',
]);
const SPRITE = { stella: STELLA, meteora: METEORA, cuore: CUORE };

// --- IL GIOCO -------------------------------------------------------
Retro.gioco({
  id: 'pioggia-di-stelle',
  titolo: 'Pioggia di Stelle',
  epoca: 80,
  comandi: [['◀ ▶', 'muovi'], ['SPAZIO', 'scatto']],

  nuovaPartita() {
    return {
      punti: 0, vite: 3, livello: 1, combo: 1,
      bip: { x: W / 2 - 4, y: SUOLO - 10, w: 9, h: 10, verso: 1, passo: 0, invincibile: 0, scatto: 0, ricarica: 0 },
      oggetti: [],
      prossimo: 40,
      banner: 0,
      cielo: Array.from({ length: 45 }, () => ({ x: Retro.intero(0, W - 1), y: Retro.intero(10, SUOLO - 20), fase: Math.random() * 6 })),
    };
  },

  aggiorna(stato, tasti) {
    const bip = stato.bip;

    // Movimento e scatto
    if (bip.ricarica > 0) bip.ricarica--;
    if (bip.invincibile > 0) bip.invincibile--;
    if (tasti.appena('A') && bip.ricarica === 0) {
      bip.scatto = 12; bip.ricarica = 50;
      Retro.suono('salto');
    }
    let dir = 0;
    if (tasti.tiene('sinistra')) dir = -1;
    if (tasti.tiene('destra')) dir = 1;
    if (dir) { bip.verso = dir; bip.passo++; }
    let velocita = 1.5;
    if (bip.scatto > 0) {
      bip.scatto--;
      velocita = 3.5;
      if (!dir) dir = bip.verso;
      Retro.esplodi(bip.x + 4, bip.y + 9, 'ciano', 1, 0.5);
    }
    bip.x = Retro.limita(bip.x + dir * velocita, 0, W - bip.w);

    // Nascono nuovi oggetti dal cielo
    stato.prossimo--;
    if (stato.prossimo <= 0) {
      stato.prossimo = Math.max(12, 42 - stato.livello * 4) + Retro.intero(0, 12);
      const r = Math.random();
      const pMeteora = Math.min(0.5, 0.25 + stato.livello * 0.04);
      let tipo = 'stella';
      if (stato.vite < 3 && r < 0.04) tipo = 'cuore';
      else if (r < 0.04 + pMeteora) tipo = 'meteora';
      const spr = SPRITE[tipo];
      stato.oggetti.push({
        tipo, x: Retro.intero(2, W - spr.w - 2), y: -spr.h, w: spr.w, h: spr.h,
        vy: 0.5 + stato.livello * 0.1 + Retro.caso(0, 0.4),
        vx: tipo === 'meteora' ? Retro.caso(-0.3, 0.3) : 0,
      });
    }

    // Gli oggetti cadono e si scontrano
    const corpo = { x: bip.x + 1, y: bip.y + 2, w: bip.w - 2, h: bip.h - 2 };
    for (const o of stato.oggetti) {
      o.y += o.vy;
      o.x = Retro.limita(o.x + o.vx, 0, W - o.w);
      if (o.tipo === 'meteora' && stato.tempo % 3 === 0) {
        Retro.esplodi(o.x + 4, o.y, Retro.scegli(['arancio', 'rosso', 'giallo']), 1, 0.3);
      }

      const toccato = Retro.tocca(o, corpo) && !(o.tipo === 'meteora' && bip.invincibile > 0);
      if (toccato) {
        o.via = true;
        if (o.tipo === 'stella') {
          const guadagno = 10 * stato.combo;
          stato.punti += guadagno;
          stato.combo = Math.min(5, stato.combo + 1);
          Retro.scritta('+' + guadagno, o.x + 3, o.y, 'giallo');
          Retro.esplodi(o.x + 3, o.y + 3, 'giallo', 10);
          Retro.suono('moneta');
        } else if (o.tipo === 'cuore') {
          stato.vite = Math.min(3, stato.vite + 1);
          Retro.scritta('+1 VITA', o.x + 3, o.y, 'rosa');
          Retro.esplodi(o.x + 3, o.y + 3, 'rosa', 14);
          Retro.suono('potenziamento');
        } else {
          stato.vite--;
          stato.combo = 1;
          bip.invincibile = 90;
          Retro.esplodi(o.x + 4, o.y + 4, 'arancio', 25, 2);
          Retro.scuoti(4, 20);
          Retro.lampo('rosso', 12);
          Retro.suono('esplosione');
        }
      } else if (o.y + o.h >= SUOLO) {
        o.via = true;
        if (o.tipo === 'meteora') {
          Retro.esplodi(o.x + 4, SUOLO - 1, 'arancio', 12, 1.2);
          Retro.scuoti(1, 6);
          Retro.suono('colpo');
        } else if (o.tipo === 'stella') {
          stato.combo = 1; // stella persa: il moltiplicatore riparte da 1
          Retro.esplodi(o.x + 3, SUOLO - 1, 'grigio', 4, 0.6);
        }
      }
    }
    stato.oggetti = stato.oggetti.filter((o) => !o.via);

    // Livelli
    const livello = 1 + Math.floor(stato.punti / 250);
    if (livello > stato.livello) {
      stato.livello = livello;
      stato.banner = 100;
      Retro.suono('potenziamento');
    }
    if (stato.banner > 0) stato.banner--;

    if (stato.vite <= 0) stato.finito = true;
  },

  disegna(stato, schermo) {
    schermo.pulisci('nero');

    // Cielo stellato che scintilla
    for (const c of stato.cielo) {
      const acceso = Math.sin(stato.tempo * 0.05 + c.fase) > -0.3;
      schermo.pixel(c.x, c.y, acceso ? 'bianco' : 'grigio');
    }

    // Sole al tramonto a strisce
    for (let dy = -32; dy <= 0; dy++) {
      const riga = SUOLO + dy;
      if (dy > -16 && riga % 4 === 0) continue;
      const dx = Math.floor(Math.sqrt(32 * 32 - dy * dy));
      const colore = dy < -22 ? 'giallo' : dy < -11 ? 'arancio' : 'rosa';
      schermo.rett(W / 2 - dx, riga, dx * 2 + 1, 1, colore);
    }

    // Terreno a griglia
    schermo.rett(0, SUOLO, W, H - SUOLO, 'viola');
    for (let k = -8; k <= 8; k++) schermo.linea(W / 2 + k * 6, SUOLO, W / 2 + k * 22, H, 'rosa');
    const scorre = (stato.tempo * 0.15) % 1;
    for (const y of [2, 5, 9, 14]) schermo.rett(0, SUOLO + y + scorre, W, 1, 'rosa');
    schermo.rett(0, SUOLO, W, 1, 'ciano');

    // Oggetti che cadono
    for (const o of stato.oggetti) schermo.sprite(SPRITE[o.tipo], o.x, o.y);

    // BIP (lampeggia quando è invincibile)
    const bip = stato.bip;
    if (bip.invincibile % 8 < 4) {
      const fermo = bip.passo === 0;
      const spr = fermo ? BIP_1 : Retro.fotogramma([BIP_1, BIP_2], bip.passo, 6);
      schermo.sprite(spr, bip.x, bip.y, { flip: bip.verso < 0 });
    }

    // Barra dello scatto e moltiplicatore
    schermo.rett(2, H - 4, 20, 2, 'nero');
    schermo.rett(2, H - 4, 20 * (1 - bip.ricarica / 50), 2, bip.ricarica === 0 ? 'ciano' : 'grigio');
    if (stato.combo > 1) schermo.testo('X' + stato.combo, 2, 10, 'ciano');

    if (stato.banner > 0 && stato.banner % 20 < 14) {
      schermo.testo('LIVELLO ' + stato.livello, W / 2, 46, 'ciano', { centro: true, scala: 2 });
    }
  },
});
