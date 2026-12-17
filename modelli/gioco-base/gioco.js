/* =====================================================================
   MODELLO DI GIOCO — il punto di partenza di ogni nuovo gioco
   ---------------------------------------------------------------------
   Gioco: muovi la creatura e raccogli più monete che puoi in 30 secondi.
   Per creare un gioco nuovo si copia questa cartella in giochi/<nome>/
   e si cambia questo file.
   ===================================================================== */

// 1) SPRITE — si disegnano con le lettere. '.' = trasparente.
//    N nero · B bianco · R rosso · V verde · U blu · G giallo · P rosa
//    C ciano · A arancio · I viola · S grigio · M marrone
const EROE = Retro.sprite([
  '..CCCC..',
  '.CCCCCC.',
  'CCBNCBNC',
  'CCCCCCCC',
  'CPCCCCPC',
  'CCCPPCCC',
  '.CCCCCC.',
  '.C.CC.C.',
]);

const MONETA = Retro.sprite([
  '.AAA.',
  'AGBGA',
  'AGBGA',
  'AGBGA',
  '.AAA.',
]);

const DURATA = 30 * 60; // 30 secondi (il gioco gira a 60 passi al secondo)

// 2) IL GIOCO
Retro.gioco({
  id: 'gioco-base',          // nome unico (serve per salvare il record)
  titolo: 'Gioco Base',      // appare sull'insegna e nella schermata iniziale
  epoca: 80,                 // 70, 80 oppure 90: cambia colori, risoluzione e suoni
  comandi: [['◀ ▲ ▼ ▶', 'muovi']],

  // Prepara una partita nuova: restituisce lo "stato" del gioco.
  // punti / vite / finito / vinto sono parole speciali che il motore capisce.
  nuovaPartita() {
    return {
      punti: 0,
      eroe: { x: 76, y: 70, w: 8, h: 8, verso: 1 },
      moneta: nuovaMoneta(),
    };
  },

  // Chiamata 60 volte al secondo: qui si muove tutto.
  aggiorna(stato, tasti) {
    const eroe = stato.eroe;
    const velocita = 1.5;
    if (tasti.tiene('sinistra')) { eroe.x -= velocita; eroe.verso = -1; }
    if (tasti.tiene('destra'))   { eroe.x += velocita; eroe.verso = 1; }
    if (tasti.tiene('su'))       eroe.y -= velocita;
    if (tasti.tiene('giu'))      eroe.y += velocita;
    eroe.x = Retro.limita(eroe.x, 0, 160 - eroe.w);
    eroe.y = Retro.limita(eroe.y, 10, 144 - eroe.h);

    if (Retro.tocca(eroe, stato.moneta)) {
      stato.punti += 10;
      Retro.suono('moneta');
      Retro.esplodi(stato.moneta.x + 2, stato.moneta.y + 2, 'giallo');
      Retro.scritta('+10', stato.moneta.x + 2, stato.moneta.y - 4);
      stato.moneta = nuovaMoneta();
    }

    if (stato.tempo >= DURATA) stato.finito = true; // tempo scaduto: fine partita
  },

  // Chiamata a ogni fotogramma: qui si disegna tutto.
  disegna(stato, schermo) {
    schermo.pulisci('nero');
    schermo.cornice(0, 9, 160, 135, 'viola');
    schermo.sprite(MONETA, stato.moneta.x, stato.moneta.y);
    schermo.sprite(EROE, stato.eroe.x, stato.eroe.y, { flip: stato.eroe.verso < 0 });
    const secondi = Math.ceil(Math.max(0, DURATA - stato.tempo) / 60);
    schermo.testo('TEMPO ' + secondi, 80, 2, secondi <= 5 ? 'rosso' : 'ciano', { centro: true });
  },
});

function nuovaMoneta() {
  return { x: Retro.intero(6, 148), y: Retro.intero(14, 132), w: 5, h: 5 };
}
