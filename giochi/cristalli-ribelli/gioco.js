/* =====================================================================
   CRISTALLI RIBELLI — anni '80
   Pilota la navetta FALENA in una nebulosa piena di cristalli al neon.
   Ogni cristallo colpito si spezza in pezzi più piccoli e a volte lascia
   una gemma da raccogliere. Ripulisci il cielo per passare all'ondata dopo!
   ===================================================================== */

const W = 224, H = 168;
const DUE_PI = Math.PI * 2;
const RAGGI = [0, 4, 8, 14];          // grandezza dei cristalli: piccolo, medio, grande
const PUNTI = [0, 100, 50, 20];       // più è piccolo, più vale
const COLORI = [                      // [colore pieno, colore delle sfaccettature]
  ['rosa', 'viola'], ['ciano', 'blu'], ['giallo', 'arancio'], ['verde', 'blu'],
];

// Gemme che i cristalli lasciano cadere (X = colore del cristallo)
const GEMME = {};
for (const [c] of COLORI) GEMME[c] = Retro.sprite(['..X..', '.XBX.', 'XXBXX', '.XXX.', '..X..'], { X: c });
const CUORE = Retro.sprite(['PP.PP', 'PBPPP', 'PPPPP', '.PPP.', '..P..']);

// --- aiutanti -------------------------------------------------------
const giro = (v, m) => ((v % m) + m) % m;   // chi esce da un lato rientra dall'altro

function ruota(forma, x, y, a, scala = 1) {
  const c = Math.cos(a), s = Math.sin(a);
  return forma.map(([px, py]) => [x + (px * c - py * s) * scala, y + (px * s + py * c) * scala]);
}

// Posizioni in cui disegnare un oggetto vicino ai bordi (così "attraversa" lo schermo)
function copie(x, y, r) {
  const ox = [0], oy = [0];
  if (x - r < 0) ox.push(W); if (x + r > W) ox.push(-W);
  if (y - r < 0) oy.push(H); if (y + r > H) oy.push(-H);
  const out = [];
  for (const a of ox) for (const b of oy) out.push([x + a, y + b]);
  return out;
}

function nuovoCristallo(x, y, taglia, colori, vel, dir) {
  const lati = Retro.intero(6, 8);
  return {
    x, y, taglia, r: RAGGI[taglia], colori,
    vx: Math.cos(dir) * vel, vy: Math.sin(dir) * vel,
    a: Math.random() * DUE_PI, spin: Retro.caso(-0.03, 0.03),
    forma: Array.from({ length: lati }, () => Retro.caso(0.72, 1.15)),
  };
}

function creaOndata(n, nave) {
  const lista = [];
  const quanti = Math.min(8, 2 + n);
  for (let i = 0; i < quanti; i++) {
    let x, y;
    do { x = Retro.caso(0, W); y = Retro.caso(10, H); } while (Math.hypot(x - nave.x, y - nave.y) < 60);
    lista.push(nuovoCristallo(x, y, 3, Retro.scegli(COLORI), 0.25 + n * 0.06 + Retro.caso(0, 0.2), Retro.caso(0, DUE_PI)));
  }
  return lista;
}

function nuovaNave() {
  return { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, spinta: false, invincibile: 120 };
}

let NEBULOSA = null; // sfondo disegnato una volta sola
function creaNebulosa() {
  const P = Retro.PALETTE[80];
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const v = Math.sin(x * 0.035 + Math.sin(y * 0.05) * 1.6) + Math.sin(y * 0.028 + x * 0.012) * 0.9 + Math.sin((x - y) * 0.02);
      let col = null;
      if (v > 2.1 && x % 2 === 0 && y % 2 === 0) col = P.rosa;
      else if (v > 1.15 && (x + y) % 2 === 0) col = P.viola;
      else if (v > 0.7 && x % 2 === 0 && y % 2 === 0) col = P.blu;
      if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    }
  }
  return c;
}

const FORMA_NAVE = [[7, 0], [-5, -5], [-2, 0], [-5, 5]];

// --- IL GIOCO -------------------------------------------------------
Retro.gioco({
  id: 'cristalli-ribelli',
  titolo: 'Cristalli Ribelli',
  epoca: 80,
  larghezza: W, altezza: H,
  comandi: [['◀ ▶', 'ruota'], ['▲', 'spinta'], ['SPAZIO', 'spara']],

  nuovaPartita() {
    const nave = nuovaNave();
    return {
      punti: 0, vite: 3, ondata: 1, prossimaVita: 3000,
      nave, colpi: [], gemme: [],
      cristalli: creaOndata(1, nave),
      ricarica: 0, morto: 0, fineTra: 0, pausaOndata: 0, banner: 90,
      stelle: Array.from({ length: 60 }, () => ({ x: Retro.caso(0, W), y: Retro.caso(0, H), v: Retro.scegli([0.05, 0.1, 0.2]) })),
    };
  },

  aggiorna(stato, tasti) {
    const nave = stato.nave;
    for (const s of stato.stelle) s.x = giro(s.x - s.v, W);

    // --- la navetta ---
    if (stato.morto > 0) {
      stato.morto--;
      if (stato.morto === 0 && stato.vite > 0) stato.nave = nuovaNave();
    } else {
      if (tasti.tiene('sinistra')) nave.a -= 0.08;
      if (tasti.tiene('destra')) nave.a += 0.08;
      nave.spinta = tasti.tiene('su');
      if (nave.spinta) {
        nave.vx += Math.cos(nave.a) * 0.06;
        nave.vy += Math.sin(nave.a) * 0.06;
        if (stato.tempo % 2 === 0) {
          Retro.esplodi(nave.x - Math.cos(nave.a) * 5, nave.y - Math.sin(nave.a) * 5, Retro.scegli(['arancio', 'giallo']), 1, 0.4);
        }
      }
      const vel = Math.hypot(nave.vx, nave.vy);
      if (vel > 3) { nave.vx *= 3 / vel; nave.vy *= 3 / vel; }
      nave.vx *= 0.99; nave.vy *= 0.99;
      nave.x = giro(nave.x + nave.vx, W);
      nave.y = giro(nave.y + nave.vy, H);
      if (nave.invincibile > 0) nave.invincibile--;

      // sparo (tenendo premuto spara a raffica)
      if (stato.ricarica > 0) stato.ricarica--;
      if ((tasti.appena('A') || tasti.tiene('A')) && stato.ricarica === 0 && stato.colpi.length < 6) {
        stato.colpi.push({
          x: nave.x + Math.cos(nave.a) * 7, y: nave.y + Math.sin(nave.a) * 7,
          vx: Math.cos(nave.a) * 3.6 + nave.vx, vy: Math.sin(nave.a) * 3.6 + nave.vy, vita: 48,
        });
        stato.ricarica = 10;
        Retro.suono('sparo');
      }
    }

    // --- colpi ---
    for (const c of stato.colpi) { c.x = giro(c.x + c.vx, W); c.y = giro(c.y + c.vy, H); c.vita--; }

    // --- cristalli ---
    const nuovi = [];
    for (const k of stato.cristalli) {
      k.x = giro(k.x + k.vx, W); k.y = giro(k.y + k.vy, H); k.a += k.spin;

      const colpo = stato.colpi.find((c) => c.vita > 0 && Math.hypot(c.x - k.x, c.y - k.y) < k.r + 1);
      if (colpo) {
        colpo.vita = 0;
        k.via = true;
        stato.punti += PUNTI[k.taglia];
        Retro.esplodi(k.x, k.y, k.colori[0], 6 + k.taglia * 6, 0.8 + k.taglia * 0.4);
        Retro.esplodi(k.x, k.y, 'bianco', 4, 1);
        Retro.suono(k.taglia === 3 ? 'esplosione' : 'colpo');
        if (k.taglia > 1) {
          const dir = Math.atan2(k.vy, k.vx);
          const vel = Math.hypot(k.vx, k.vy) * 1.4 + 0.1;
          nuovi.push(nuovoCristallo(k.x, k.y, k.taglia - 1, k.colori, vel, dir + 0.7));
          nuovi.push(nuovoCristallo(k.x, k.y, k.taglia - 1, k.colori, vel, dir - 0.7));
        }
        if (Retro.probabilita(k.taglia === 1 ? 0.35 : 0.12)) {
          const vita = stato.vite < 5 && Retro.probabilita(0.1);
          stato.gemme.push({ x: k.x, y: k.y, vx: k.vx * 0.3, vy: k.vy * 0.3, tipo: vita ? 'vita' : k.colori[0], durata: 420 });
        }
        continue;
      }

      if (stato.morto === 0 && nave.invincibile === 0 && Math.hypot(nave.x - k.x, nave.y - k.y) < k.r + 3) {
        stato.vite--;
        stato.morto = 80;
        Retro.esplodi(nave.x, nave.y, 'ciano', 20, 2);
        Retro.esplodi(nave.x, nave.y, 'arancio', 20, 1.5);
        Retro.scuoti(4, 24);
        Retro.lampo('rosso', 14);
        Retro.suono('esplosione');
        if (stato.vite <= 0) stato.fineTra = 70;
      }
    }
    stato.cristalli = stato.cristalli.filter((k) => !k.via).concat(nuovi);
    stato.colpi = stato.colpi.filter((c) => c.vita > 0);

    // --- gemme ---
    for (const g of stato.gemme) {
      g.x = giro(g.x + g.vx, W); g.y = giro(g.y + g.vy, H); g.durata--;
      if (stato.morto === 0 && Math.hypot(g.x - nave.x, g.y - nave.y) < 8) {
        g.durata = 0;
        if (g.tipo === 'vita') {
          stato.vite++;
          Retro.scritta('+1 VITA', g.x, g.y - 6, 'rosa');
          Retro.suono('potenziamento');
        } else {
          stato.punti += 150;
          Retro.scritta('+150', g.x, g.y - 6, g.tipo);
          Retro.esplodi(g.x, g.y, g.tipo, 10, 1);
          Retro.suono('moneta');
        }
      }
    }
    stato.gemme = stato.gemme.filter((g) => g.durata > 0);

    // --- vita extra ogni 3000 punti ---
    if (stato.punti >= stato.prossimaVita) {
      stato.prossimaVita += 3000;
      if (stato.vite < 5) { stato.vite++; Retro.scritta('VITA EXTRA!', W / 2, H / 2 + 20, 'rosa'); Retro.suono('potenziamento'); }
    }

    // --- ondate ---
    if (stato.cristalli.length === 0 && stato.pausaOndata === 0) {
      stato.ondata++;
      stato.pausaOndata = 100;
      stato.banner = 100;
      stato.punti += 500;
      Retro.scritta('CIELO PULITO +500', W / 2, H / 2 + 14, 'verde');
      Retro.suono('vittoria');
    }
    if (stato.pausaOndata > 0) {
      stato.pausaOndata--;
      if (stato.pausaOndata === 0) stato.cristalli = creaOndata(stato.ondata, stato.nave);
    }
    if (stato.banner > 0) stato.banner--;

    if (stato.fineTra > 0 && --stato.fineTra === 0) stato.finito = true;
  },

  disegna(stato, schermo) {
    schermo.pulisci('nero');
    const ctx = schermo.ctx;
    if (!NEBULOSA) NEBULOSA = creaNebulosa();
    ctx.globalAlpha = 0.55;
    ctx.drawImage(NEBULOSA, 0, 0);
    ctx.globalAlpha = 1;
    for (const s of stato.stelle) schermo.pixel(s.x, s.y, s.v > 0.15 ? 'bianco' : s.v > 0.07 ? 'grigio' : 'viola');

    // cristalli
    for (const k of stato.cristalli) {
      for (const [x, y] of copie(k.x, k.y, k.r)) {
        const n = k.forma.length;
        const punti = k.forma.map((f, i) => {
          const ang = k.a + (i / n) * DUE_PI;
          return [x + Math.cos(ang) * k.r * f, y + Math.sin(ang) * k.r * f];
        });
        schermo.poligono(punti, k.colori[0]);
        if (k.taglia > 1) for (let i = 0; i < n; i += 2) schermo.linea(x, y, punti[i][0], punti[i][1], k.colori[1]);
        schermo.contorno(punti, 'bianco');
      }
    }

    // gemme (lampeggiano quando stanno per sparire)
    for (const g of stato.gemme) {
      if (g.durata < 90 && g.durata % 10 < 5) continue;
      schermo.sprite(g.tipo === 'vita' ? CUORE : GEMME[g.tipo], g.x - 2, g.y - 2);
    }

    // colpi
    for (const c of stato.colpi) {
      schermo.pixel(c.x - c.vx * 0.5, c.y - c.vy * 0.5, 'arancio');
      schermo.rett(c.x - 1, c.y - 1, 2, 2, 'giallo');
    }

    // navetta
    const nave = stato.nave;
    if (stato.morto === 0 && nave.invincibile % 10 < 6) {
      for (const [x, y] of copie(nave.x, nave.y, 8)) {
        if (nave.spinta) {
          const lungo = 8 + Math.random() * 4;
          schermo.poligono(ruota([[-3, -3], [-lungo, 0], [-3, 3]], x, y, nave.a), 'arancio');
          schermo.poligono(ruota([[-3, -1.5], [-lungo + 3, 0], [-3, 1.5]], x, y, nave.a), 'giallo');
        }
        const punti = ruota(FORMA_NAVE, x, y, nave.a);
        schermo.poligono(punti, 'ciano');
        schermo.contorno(punti, 'bianco');
        const [px, py] = ruota([[2, 0]], x, y, nave.a)[0];
        schermo.pixel(px, py, 'rosa');
      }
    }

    schermo.testo('ONDATA ' + stato.ondata, 2, H - 7, 'grigio');
    if (stato.banner > 0 && stato.banner % 20 < 14) {
      schermo.testo('ONDATA ' + stato.ondata, W / 2, H / 2 - 24, 'giallo', { centro: true, scala: 2 });
    }
  },
});
