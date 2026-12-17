/* =====================================================================
   GELATINA CADENTE — anni '90
   Dal cielo cadono pezzi di gelatina con le faccine. Incastrali:
   ogni riga completa si scioglie e ti dà punti. Ogni tanto arriva una
   BOMBA-CARAMELLA che fa sparire la gelatina intorno a dove atterra.
   ===================================================================== */

const W = 256, H = 192;
const COLONNE = 10, RIGHE = 18, L = 10;   // campo 10×18, ogni cella 10 pixel
const BX = 78, BY = 11;                   // angolo in alto a sinistra del campo

// I pezzi di gelatina: un mix di pezzi da 3 e da 4 blocchi
const PEZZI = [
  { nome: 'stecco', col: 'ciano',   celle: [[0, 0], [1, 0], [2, 0]] },
  { nome: 'angolo', col: 'verde',   celle: [[0, 0], [1, 0], [0, 1]] },
  { nome: 'cubo',   col: 'giallo',  celle: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  { nome: 'funghetto', col: 'rosa', celle: [[0, 0], [1, 0], [2, 0], [1, 1]] },
  { nome: 'pipa',   col: 'arancio', celle: [[0, 0], [0, 1], [0, 2], [1, 2]] },
  { nome: 'scala',  col: 'viola',   celle: [[0, 0], [1, 0], [1, 1], [2, 1]] },
  { nome: 'lungo',  col: 'blu',     celle: [[0, 0], [1, 0], [2, 0], [3, 0]] },
];
const BOMBA = { nome: 'bomba', col: 'rosso', celle: [[0, 0]], bomba: true };
const OGNI_BOMBA = 14; // una bomba ogni 14 pezzi

// --- aiutanti -------------------------------------------------------
function normalizza(celle) {
  const mx = Math.min(...celle.map((c) => c[0])), my = Math.min(...celle.map((c) => c[1]));
  return celle.map(([x, y]) => [x - mx, y - my]);
}
const larghezzaDi = (celle) => Math.max(...celle.map((c) => c[0])) + 1;
const altezzaDi = (celle) => Math.max(...celle.map((c) => c[1])) + 1;

function valido(stato, celle, x, y) {
  return celle.every(([cx, cy]) => {
    const gx = x + cx, gy = y + cy;
    return gx >= 0 && gx < COLONNE && gy >= 0 && gy < RIGHE && !stato.campo[gy][gx];
  });
}

function scegliTipo(stato) {
  stato.contatore++;
  return stato.contatore % OGNI_BOMBA === 0 ? BOMBA : Retro.scegli(PEZZI);
}

function prossimoPezzo(stato) {
  const tipo = stato.prossimo;
  const celle = tipo.celle.map((c) => c.slice());
  stato.pezzo = { tipo, celle, x: Math.floor((COLONNE - larghezzaDi(celle)) / 2), y: 0 };
  stato.prossimo = scegliTipo(stato);
  stato.caduta = 0;
  if (!valido(stato, celle, stato.pezzo.x, 0)) stato.finito = true; // non c'è più spazio!
}

function muovi(stato, dx) {
  const p = stato.pezzo;
  if (valido(stato, p.celle, p.x + dx, p.y)) { p.x += dx; return true; }
  return false;
}

function ruota(stato) {
  const p = stato.pezzo;
  const nuove = normalizza(p.celle.map(([x, y]) => [-y, x]));
  const centra = Math.floor((larghezzaDi(p.celle) - larghezzaDi(nuove)) / 2);
  for (const spinta of [0, -1, 1, -2, 2]) {
    if (valido(stato, nuove, p.x + centra + spinta, p.y)) {
      p.celle = nuove; p.x += centra + spinta;
      Retro.nota(520, 0.04, 'square', 0.05);
      return;
    }
  }
}

function blocca(stato) {
  const p = stato.pezzo;
  stato.pezzo = null;

  if (p.tipo.bomba) {
    // BOOM: sparisce tutto in un quadrato 3×3
    let tolti = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const gx = p.x + dx, gy = p.y + dy;
        if (gx >= 0 && gx < COLONNE && gy >= 0 && gy < RIGHE && stato.campo[gy][gx]) {
          Retro.esplodi(BX + gx * L + 5, BY + gy * L + 5, stato.campo[gy][gx], 6, 1.2);
          stato.campo[gy][gx] = null;
          tolti++;
        }
      }
    }
    const guadagno = 50 + tolti * 25;
    stato.punti += guadagno;
    Retro.esplodi(BX + p.x * L + 5, BY + p.y * L + 5, 'arancio', 30, 2);
    Retro.scritta('BOOM +' + guadagno, BX + p.x * L + 5, BY + p.y * L - 4, 'giallo');
    Retro.scuoti(4, 18);
    Retro.lampo('arancio', 8);
    Retro.suono('esplosione');
  } else {
    for (const [cx, cy] of p.celle) stato.campo[p.y + cy][p.x + cx] = p.tipo.col;
    stato.schiaccia = 8; // la gelatina "ballonzola" quando atterra
    Retro.nota(160, 0.06, 'triangle', 0.12);
  }

  // Righe complete?
  const piene = [];
  for (let y = 0; y < RIGHE; y++) if (stato.campo[y].every(Boolean)) piene.push(y);
  if (piene.length) {
    const n = piene.length;
    const guadagno = n * n * 50 * stato.livello;
    stato.punti += guadagno;
    stato.righe += n;
    stato.svuota = { righe: piene, t: 22 };
    const yMedia = BY + piene[0] * L;
    Retro.scritta((n >= 3 ? 'SUPER! +' : '+') + guadagno, BX + COLONNE * L / 2, yMedia, n >= 3 ? 'rosa' : 'giallo');
    Retro.suono(n >= 3 ? 'vittoria' : 'moneta');
    if (n >= 3) Retro.scuoti(2, 12);
    const livello = 1 + Math.floor(stato.righe / 8);
    if (livello > stato.livello) { stato.livello = livello; stato.banner = 100; Retro.suono('potenziamento'); }
  } else {
    prossimoPezzo(stato);
  }
}

// Disegna un cubetto di gelatina con la faccina
function cella(schermo, x, y, col, tempo, seme, dimensione = L, schiaccia = 0) {
  const d = dimensione;
  const h = d - schiaccia;
  y += schiaccia;
  schermo.rett(x, y, d, h, col);
  schermo.rett(x, y + h - 2, d, 2, 'rgba(0,0,0,0.3)');    // ombra sotto
  schermo.rett(x + d - 2, y, 2, h, 'rgba(0,0,0,0.2)');    // ombra a destra
  schermo.rett(x + 1, y + 1, 3, 2, 'rgba(255,255,255,0.65)'); // riflesso
  if (d >= 8) {
    const chiusi = (tempo + seme * 37) % 260 < 7;          // ogni tanto sbattono le palpebre
    const oy = y + Math.floor(h / 2) - 1;
    schermo.rett(x + 3, oy + (chiusi ? 1 : 0), 1, chiusi ? 1 : 2, 'nero');
    schermo.rett(x + d - 4, oy + (chiusi ? 1 : 0), 1, chiusi ? 1 : 2, 'nero');
  }
}

function bombetta(schermo, x, y, tempo) {
  schermo.cerchio(x + 5, y + 6, 4, 'nero');
  schermo.rett(x + 3, y + 4, 2, 1, 'grigio');
  schermo.rett(x + 6, y, 1, 2, 'marrone');
  schermo.rett(x + 6 + (tempo % 6 < 3 ? 0 : 1), y - 1, 1, 1, tempo % 4 < 2 ? 'giallo' : 'rosso');
}

function disegnaPezzo(schermo, tipo, celle, px, py, tempo, d = L) {
  for (const [cx, cy] of celle) {
    const x = px + cx * d, y = py + cy * d;
    if (tipo.bomba) bombetta(schermo, x, y, tempo);
    else cella(schermo, x, y, tipo.col, tempo, cx * 3 + cy * 5, d);
  }
}

// --- IL GIOCO -------------------------------------------------------
Retro.gioco({
  id: 'gelatina-cadente',
  titolo: 'Gelatina Cadente',
  epoca: 90,
  comandi: [['◀ ▶', 'muovi'], ['▲', 'ruota'], ['▼', 'giù veloce'], ['SPAZIO', 'tuffo']],

  nuovaPartita() {
    const stato = {
      punti: 0, righe: 0, livello: 1, contatore: 0,
      campo: Array.from({ length: RIGHE }, () => Array(COLONNE).fill(null)),
      pezzo: null, prossimo: null, caduta: 0, svuota: null, banner: 0, schiaccia: 0,
      tieni: { sinistra: 0, destra: 0 },
    };
    stato.prossimo = scegliTipo(stato);
    prossimoPezzo(stato);
    return stato;
  },

  aggiorna(stato, tasti) {
    if (stato.banner > 0) stato.banner--;
    if (stato.schiaccia > 0) stato.schiaccia--;

    // Righe che si sciolgono
    if (stato.svuota) {
      if (--stato.svuota.t > 0) return;
      for (const y of stato.svuota.righe) {
        for (let x = 0; x < COLONNE; x++) Retro.esplodi(BX + x * L + 5, BY + y * L + 5, stato.campo[y][x] || 'bianco', 2, 1);
      }
      const resto = stato.campo.filter((_, y) => !stato.svuota.righe.includes(y));
      while (resto.length < RIGHE) resto.unshift(Array(COLONNE).fill(null));
      stato.campo = resto;
      stato.svuota = null;
      prossimoPezzo(stato);
      return;
    }

    const p = stato.pezzo;
    if (!p) return;

    // Destra e sinistra (tenendo premuto si ripete)
    for (const [nome, dx] of [['sinistra', -1], ['destra', 1]]) {
      if (tasti.tiene(nome)) {
        stato.tieni[nome]++;
        if (stato.tieni[nome] === 1 || (stato.tieni[nome] > 12 && stato.tieni[nome] % 3 === 0)) muovi(stato, dx);
      } else stato.tieni[nome] = 0;
    }

    if (tasti.appena('su') || tasti.appena('B')) ruota(stato);

    // Tuffo: giù fino in fondo
    if (tasti.appena('A')) {
      let caduti = 0;
      while (valido(stato, p.celle, p.x, p.y + 1)) { p.y++; caduti++; }
      stato.punti += caduti * 2;
      Retro.suono('salto');
      blocca(stato);
      return;
    }

    // Gravità
    const veloce = tasti.tiene('giu');
    const soglia = veloce ? 2 : Math.max(3, 44 - stato.livello * 4);
    if (++stato.caduta >= soglia) {
      stato.caduta = 0;
      if (valido(stato, p.celle, p.x, p.y + 1)) {
        p.y++;
        if (veloce) stato.punti += 1;
      } else {
        blocca(stato);
      }
    }
  },

  disegna(stato, schermo) {
    const t = stato.tempo;

    // Sfondo a pois che scorrono
    schermo.pulisci('sfondo');
    const sposta = Math.floor(t / 6) % 16;
    for (let y = -16; y < H; y += 16) {
      for (let x = 0; x < W; x += 16) {
        const xx = x + ((y / 16) % 2 ? 8 : 0);
        schermo.rett(xx, y + sposta, 2, 2, 'viola');
      }
    }

    // Il campo
    schermo.rett(BX - 3, BY - 3, COLONNE * L + 6, RIGHE * L + 6, 'rosa');
    schermo.rett(BX - 2, BY - 2, COLONNE * L + 4, RIGHE * L + 4, 'bianco');
    schermo.rett(BX - 1, BY - 1, COLONNE * L + 2, RIGHE * L + 2, 'nero');
    for (let x = 1; x < COLONNE; x++) schermo.rett(BX + x * L, BY, 1, RIGHE * L, 'rgba(255,255,255,0.04)');

    // Gelatina già atterrata
    for (let y = 0; y < RIGHE; y++) {
      const lampeggia = stato.svuota && stato.svuota.righe.includes(y) && stato.svuota.t % 6 < 3;
      for (let x = 0; x < COLONNE; x++) {
        const c = stato.campo[y][x];
        if (!c) continue;
        if (lampeggia) schermo.rett(BX + x * L, BY + y * L, L, L, 'bianco');
        else cella(schermo, BX + x * L, BY + y * L, c, t, x * 3 + y * 5);
      }
    }

    // Pezzo che cade + la sua "ombra" dove atterrerà
    const p = stato.pezzo;
    if (p) {
      let gy = p.y;
      while (valido(stato, p.celle, p.x, gy + 1)) gy++;
      if (gy !== p.y) for (const [cx, cy] of p.celle) schermo.cornice(BX + (p.x + cx) * L + 1, BY + (gy + cy) * L + 1, L - 2, L - 2, 'grigio');
      disegnaPezzo(schermo, p.tipo, p.celle, BX + p.x * L, BY + p.y * L, t);
    }

    // Pannello sinistro: prossimo pezzo
    schermo.testo('PROSSIMO', 38, 16, 'ciano', { centro: true });
    schermo.rett(10, 24, 56, 46, 'nero');
    schermo.cornice(10, 24, 56, 46, 'ciano');
    if (stato.prossimo) {
      const c = stato.prossimo.celle;
      disegnaPezzo(schermo, stato.prossimo, c, 38 - larghezzaDi(c) * 5, 47 - altezzaDi(c) * 5, t);
    }
    const mancano = OGNI_BOMBA - (stato.contatore % OGNI_BOMBA);
    schermo.testo('BOMBA TRA', 38, 80, 'arancio', { centro: true });
    schermo.testo(String(mancano), 38, 88, mancano <= 2 ? 'rosso' : 'bianco', { centro: true, scala: 2 });

    // Pannello destro: righe e livello
    schermo.testo('RIGHE', 218, 22, 'giallo', { centro: true });
    schermo.testo(String(stato.righe), 218, 30, 'bianco', { centro: true, scala: 3 });
    schermo.testo('LIVELLO', 218, 60, 'rosa', { centro: true });
    schermo.testo(String(stato.livello), 218, 68, 'bianco', { centro: true, scala: 3 });

    // Una grande gelatina che guarda la partita
    cella(schermo, 202, 130, 'verde', t, 99, 32, stato.schiaccia > 0 ? Math.ceil(stato.schiaccia / 2) : 0);

    if (stato.banner > 0 && stato.banner % 20 < 14) {
      schermo.testo('LIVELLO ' + stato.livello, BX + COLONNE * L / 2, 80, 'giallo', { centro: true, scala: 2 });
    }
  },
});
