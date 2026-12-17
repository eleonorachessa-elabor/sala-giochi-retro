/* =====================================================================
   RETRO.JS — il motore della Sala Giochi Retro
   ---------------------------------------------------------------------
   Un mini-motore per giochi in stile anni '70, '80 e '90.
   Nessuna dipendenza, nessun server: si include con
       <script src="../../motore/retro.js"></script>
   e si apre la pagina con un doppio clic.

   Tutto quello che serve a un gioco sta nell'oggetto globale `Retro`.
   La guida completa è in CLAUDE.md (cartella "Claude Workspace").
   ===================================================================== */
(function () {
  'use strict';

  // ------------------------------------------------------------------
  // TAVOLOZZE — ogni epoca ha gli STESSI nomi di colore, così un gioco
  // può cambiare epoca e cambia "look" da solo.
  // ------------------------------------------------------------------
  const PALETTE = {
    70: {
      nome: "Anni '70 · Fosfori", sfondo: '#020a04', testo: '#d8ffd8', accento: '#33ff66',
      nero: '#020a04', bianco: '#e6fff0', rosso: '#ff4b3a', verde: '#33ff66', blu: '#3f7cff',
      giallo: '#ffd23f', rosa: '#ff6fae', ciano: '#3ff0ff', arancio: '#ffa41f',
      viola: '#a66bff', grigio: '#4f6b57', marrone: '#8a5a2b',
    },
    80: {
      nome: "Anni '80 · Neon", sfondo: '#0b0221', testo: '#fff8f0', accento: '#ff3fa4',
      nero: '#0b0221', bianco: '#fff8f0', rosso: '#ff2a4f', verde: '#3df58a', blu: '#2b59ff',
      giallo: '#ffe74c', rosa: '#ff3fa4', ciano: '#2de2e6', arancio: '#ff8c42',
      viola: '#7b2fd0', grigio: '#6d6390', marrone: '#8b4a2b',
    },
    90: {
      nome: "Anni '90 · 16-bit", sfondo: '#141a3c', testo: '#fff4e6', accento: '#ffcf33',
      nero: '#0c0f22', bianco: '#fff4e6', rosso: '#ef2b55', verde: '#2fd15c', blu: '#2f8cff',
      giallo: '#ffcf33', rosa: '#ff8fc0', ciano: '#7ef2ff', arancio: '#ff9a2e',
      viola: '#8a3fc9', grigio: '#6a6f8c', marrone: '#a5603a',
    },
  };

  // Impostazioni "di carattere" di ogni epoca
  const EPOCHE = {
    70: { larghezza: 128, altezza: 96, onda: 'square', scanline: 0.45 },
    80: { larghezza: 160, altezza: 144, onda: 'square', scanline: 0.28 },
    90: { larghezza: 256, altezza: 192, onda: 'triangle', scanline: 0.12 },
  };

  // Lettere usate per disegnare gli sprite ('.' = trasparente)
  const LEGENDA = {
    N: 'nero', B: 'bianco', R: 'rosso', V: 'verde', U: 'blu', G: 'giallo',
    P: 'rosa', C: 'ciano', A: 'arancio', I: 'viola', S: 'grigio', M: 'marrone',
  };

  // ------------------------------------------------------------------
  // FONT PIXEL 3x5 (ogni carattere = 5 righe da 3 pixel)
  // ------------------------------------------------------------------
  const FONT_DATI = {
    A: '010 101 111 101 101', B: '110 101 110 101 110', C: '011 100 100 100 011',
    D: '110 101 101 101 110', E: '111 100 110 100 111', F: '111 100 110 100 100',
    G: '011 100 101 101 011', H: '101 101 111 101 101', I: '111 010 010 010 111',
    J: '001 001 001 101 010', K: '101 101 110 101 101', L: '100 100 100 100 111',
    M: '101 111 111 101 101', N: '110 101 101 101 101', O: '010 101 101 101 010',
    P: '110 101 110 100 100', Q: '010 101 101 110 011', R: '110 101 110 101 101',
    S: '011 100 010 001 110', T: '111 010 010 010 010', U: '101 101 101 101 111',
    V: '101 101 101 101 010', W: '101 101 111 111 101', X: '101 101 010 101 101',
    Y: '101 101 010 010 010', Z: '111 001 010 100 111',
    0: '111 101 101 101 111', 1: '010 110 010 010 111', 2: '110 001 010 100 111',
    3: '110 001 010 001 110', 4: '101 101 111 001 001', 5: '111 100 110 001 110',
    6: '011 100 111 101 111', 7: '111 001 010 010 010', 8: '111 101 111 101 111',
    9: '111 101 111 001 110',
    ' ': '000 000 000 000 000', '.': '000 000 000 000 010', ',': '000 000 000 010 100',
    '!': '010 010 010 000 010', '?': '110 001 010 000 010', ':': '000 010 000 010 000',
    '-': '000 000 111 000 000', '+': '000 010 111 010 000', '/': '001 001 010 100 100',
    "'": '010 010 000 000 000', '<': '001 010 100 010 001', '>': '100 010 001 010 100',
    '=': '000 111 000 111 000', '(': '010 100 100 100 010', ')': '010 001 001 001 010',
    '*': '101 010 101 000 000', '#': '101 111 101 111 101', '%': '101 001 010 100 101',
    '♥': '101 111 111 010 000', '★': '010 111 010 101 000',
    '◀': '001 011 111 011 001', '▶': '100 110 111 110 100',
    '▲': '000 010 111 000 000', '▼': '000 111 010 000 000',
  };
  const FONT = {};
  for (const k in FONT_DATI) FONT[k] = FONT_DATI[k].replace(/ /g, '');

  function normalizza(str) {
    return String(str).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  function larghezzaTesto(str, scala = 1) {
    const n = [...normalizza(str)].length;
    return n ? n * 4 * scala - scala : 0;
  }
  function scriviSu(g, str, x, y, colore, scala) {
    g.fillStyle = colore;
    let cx = x;
    for (const ch of normalizza(str)) {
      const gl = FONT[ch] || FONT['?'];
      for (let i = 0; i < 15; i++) {
        if (gl[i] === '1') g.fillRect(cx + (i % 3) * scala, y + ((i / 3) | 0) * scala, scala, scala);
      }
      cx += 4 * scala;
    }
  }
  function aCapo(str, max) {
    const righe = [];
    let riga = '';
    for (const parola of String(str).split(/\s+/)) {
      if (riga && (riga + ' ' + parola).length > max) { righe.push(riga); riga = parola; }
      else riga = riga ? riga + ' ' + parola : parola;
    }
    if (riga) righe.push(riga);
    return righe;
  }
  const sei = (n) => String(Math.max(0, Math.floor(n))).padStart(6, '0');

  // ------------------------------------------------------------------
  // STATO DEL MOTORE
  // ------------------------------------------------------------------
  let pal = PALETTE[80];
  let palId = 80;
  let cfg = EPOCHE[80];
  let ctx = null;
  let attivo = false; // true quando un gioco è in esecuzione

  function risolvi(c, p = pal) {
    if (!c) return p.testo;
    if (c[0] === '#' || c.startsWith('rgb') || c.startsWith('hsl')) return c;
    return p[c] || c;
  }

  // ------------------------------------------------------------------
  // SPRITE — disegnati con le lettere (vedi LEGENDA)
  // ------------------------------------------------------------------
  function sprite(righe, legenda) {
    return {
      righe, legenda: Object.assign({}, LEGENDA, legenda || {}),
      w: Math.max(...righe.map((r) => r.length)), h: righe.length, cache: {},
    };
  }
  function rendiSprite(spr, p = pal, id = palId) {
    if (spr.cache[id]) return spr.cache[id];
    const c = document.createElement('canvas');
    c.width = spr.w; c.height = spr.h;
    const g = c.getContext('2d');
    spr.righe.forEach((riga, y) => {
      for (let x = 0; x < riga.length; x++) {
        const nome = spr.legenda[riga[x]];
        if (!nome) continue;
        g.fillStyle = risolvi(nome, p);
        g.fillRect(x, y, 1, 1);
      }
    });
    spr.cache[id] = c;
    return c;
  }

  // ------------------------------------------------------------------
  // SCHERMO — tutte le funzioni di disegno (coordinate in pixel retro)
  // ------------------------------------------------------------------
  const R = Math.round;
  const schermo = {
    get larghezza() { return cfg.larghezza; },
    get altezza() { return cfg.altezza; },
    get ctx() { return ctx; },
    pulisci(c = 'sfondo') { ctx.fillStyle = risolvi(c); ctx.fillRect(0, 0, cfg.larghezza, cfg.altezza); },
    rett(x, y, w, h, c) { ctx.fillStyle = risolvi(c); ctx.fillRect(R(x), R(y), R(w), R(h)); },
    cornice(x, y, w, h, c) {
      x = R(x); y = R(y); w = R(w); h = R(h);
      ctx.fillStyle = risolvi(c);
      ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1);
      ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h);
    },
    pixel(x, y, c) { ctx.fillStyle = risolvi(c); ctx.fillRect(R(x), R(y), 1, 1); },
    linea(x0, y0, x1, y1, c) {
      ctx.fillStyle = risolvi(c);
      x0 = R(x0); y0 = R(y0); x1 = R(x1); y1 = R(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (let i = 0; i < 2000; i++) {
        ctx.fillRect(x0, y0, 1, 1);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    },
    cerchio(x, y, r, c) {
      ctx.fillStyle = risolvi(c);
      x = R(x); y = R(y); r = R(r);
      for (let dy = -r; dy <= r; dy++) {
        const dx = Math.floor(Math.sqrt(r * r - dy * dy));
        ctx.fillRect(x - dx, y + dy, dx * 2 + 1, 1);
      }
    },
    // Poligono pieno a pixel netti. punti = [[x, y], [x, y], ...]
    poligono(punti, c) {
      ctx.fillStyle = risolvi(c);
      const n = punti.length;
      let minY = Infinity, maxY = -Infinity;
      for (const p of punti) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
      for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
        const yc = y + 0.5;
        const xs = [];
        for (let i = 0; i < n; i++) {
          const [x0, y0] = punti[i], [x1, y1] = punti[(i + 1) % n];
          if ((y0 <= yc && y1 > yc) || (y1 <= yc && y0 > yc)) xs.push(x0 + ((yc - y0) / (y1 - y0)) * (x1 - x0));
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const a = R(xs[k]), b = R(xs[k + 1]);
          if (b > a) ctx.fillRect(a, y, b - a, 1);
        }
      }
    },
    // Solo il bordo di un poligono
    contorno(punti, c) {
      for (let i = 0; i < punti.length; i++) {
        const a = punti[i], b = punti[(i + 1) % punti.length];
        schermo.linea(a[0], a[1], b[0], b[1], c);
      }
    },
    sprite(spr, x, y, opz = {}) {
      const img = rendiSprite(spr);
      const sc = opz.scala || 1;
      if (opz.flip) {
        ctx.save();
        ctx.translate(R(x) + spr.w * sc, R(y));
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, spr.w * sc, spr.h * sc);
        ctx.restore();
      } else {
        ctx.drawImage(img, R(x), R(y), spr.w * sc, spr.h * sc);
      }
    },
    testo(str, x, y, c, opz = {}) {
      const sc = opz.scala || 1;
      const w = larghezzaTesto(str, sc);
      const px = R(opz.centro ? x - w / 2 : opz.destra ? x - w : x);
      const py = R(y);
      if (opz.ombra !== false) scriviSu(ctx, str, px + sc, py + sc, risolvi('nero'), sc);
      scriviSu(ctx, str, px, py, risolvi(c || 'testo'), sc);
      return w;
    },
    larghezzaTesto,
  };

  // ------------------------------------------------------------------
  // COMANDI — tastiera + joypad
  // ------------------------------------------------------------------
  const TASTI = {
    sinistra: ['ArrowLeft', 'KeyA'], destra: ['ArrowRight', 'KeyD'],
    su: ['ArrowUp', 'KeyW'], giu: ['ArrowDown', 'KeyS'],
    A: ['Space', 'KeyZ', 'KeyJ'], B: ['KeyX', 'KeyK'],
    start: ['Enter'], pausa: ['KeyP', 'Escape'],
  };
  const gestiti = new Set(Object.values(TASTI).flat());
  const giu = new Set();
  const nuovi = new Set();
  let ora = {}, prima = {};

  addEventListener('keydown', (e) => {
    sbloccaAudio();
    if (attivo && gestiti.has(e.code)) e.preventDefault();
    if (!e.repeat) nuovi.add(e.code);
    giu.add(e.code);
    if (attivo && e.code === 'KeyM' && !e.repeat) alternaAudio();
  });
  addEventListener('keyup', (e) => giu.delete(e.code));
  addEventListener('blur', () => giu.clear());
  addEventListener('pointerdown', sbloccaAudio);

  function leggiInput() {
    prima = ora; ora = {};
    for (const a in TASTI) ora[a] = TASTI[a].some((k) => giu.has(k) || nuovi.has(k));
    nuovi.clear();
    try {
      const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
      if (gp) {
        const b = (i) => gp.buttons[i] && gp.buttons[i].pressed;
        ora.sinistra ||= b(14) || gp.axes[0] < -0.5;
        ora.destra ||= b(15) || gp.axes[0] > 0.5;
        ora.su ||= b(12) || gp.axes[1] < -0.5;
        ora.giu ||= b(13) || gp.axes[1] > 0.5;
        ora.A ||= b(0); ora.B ||= b(1) || b(2);
        ora.start ||= b(9); ora.pausa ||= b(8);
      }
    } catch (e) { /* nessun joypad */ }
  }
  const tasti = {
    tiene: (a) => !!ora[a],              // il tasto è tenuto premuto
    appena: (a) => !!ora[a] && !prima[a], // il tasto è stato appena premuto
  };

  // ------------------------------------------------------------------
  // SUONI — sintetizzati al volo, niente file audio
  // ------------------------------------------------------------------
  let actx = null;
  let muto = false;
  try { muto = localStorage.getItem('retro-muto') === '1'; } catch (e) { /* ok */ }

  function sbloccaAudio() {
    if (!actx) {
      try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    }
    if (actx.state === 'suspended') actx.resume();
  }
  function alternaAudio() {
    muto = !muto;
    try { localStorage.setItem('retro-muto', muto ? '1' : '0'); } catch (e) { /* ok */ }
    aggiornaPannelloAudio();
  }
  function nota(freq, durata = 0.1, onda, volume = 0.12, scivola = 0, ritardo = 0) {
    if (muto || !actx) return;
    const t0 = actx.currentTime + ritardo;
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = onda || cfg.onda;
    o.frequency.setValueAtTime(freq, t0);
    if (scivola) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + scivola), t0 + durata);
    g.gain.setValueAtTime(volume, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + durata);
    o.connect(g).connect(actx.destination);
    o.start(t0);
    o.stop(t0 + durata + 0.02);
  }
  function rumore(durata = 0.3, volume = 0.2) {
    if (muto || !actx) return;
    const n = Math.floor(actx.sampleRate * durata);
    const buf = actx.createBuffer(1, n, actx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = actx.createBufferSource();
    const g = actx.createGain();
    src.buffer = buf;
    g.gain.value = volume;
    src.connect(g).connect(actx.destination);
    src.start();
  }
  const arpeggio = (note, passo, durata, vol) => note.forEach((f, i) => nota(f, durata, null, vol, 0, i * passo));
  const SUONI = {
    salto: () => nota(260, 0.15, null, 0.1, 500),
    moneta: () => { nota(988, 0.07); nota(1319, 0.16, null, 0.12, 0, 0.07); },
    sparo: () => nota(900, 0.1, 'square', 0.08, -700),
    colpo: () => nota(220, 0.12, 'square', 0.1, -160),
    esplosione: () => rumore(0.45, 0.25),
    potenziamento: () => arpeggio([523, 659, 784, 1047], 0.06, 0.09, 0.1),
    via: () => arpeggio([392, 523, 659, 784], 0.08, 0.12, 0.1),
    perso: () => arpeggio([392, 330, 262, 196], 0.16, 0.2, 0.12),
    vittoria: () => arpeggio([523, 659, 784, 1047, 784, 1047], 0.1, 0.16, 0.11),
    menu: () => nota(660, 0.05, 'square', 0.06),
  };

  // ------------------------------------------------------------------
  // EFFETTI — particelle, scritte volanti, scossa, lampo
  // ------------------------------------------------------------------
  let particelle = [], scritte = [];
  let scossa = { forza: 0, durata: 0 };
  let lampo = { colore: 'bianco', durata: 0, totale: 1 };

  function aggiornaEffetti() {
    for (const p of particelle) { p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.vita--; }
    particelle = particelle.filter((p) => p.vita > 0);
    for (const s of scritte) { s.y -= 0.4; s.vita--; }
    scritte = scritte.filter((s) => s.vita > 0);
    if (scossa.durata > 0) scossa.durata--;
    if (lampo.durata > 0) lampo.durata--;
  }
  function disegnaEffetti() {
    for (const p of particelle) {
      const d = p.vita > 25 ? 2 : 1;
      schermo.rett(p.x, p.y, d, d, p.colore);
    }
    for (const s of scritte) {
      if (s.vita > 10 || s.vita % 4 < 2) schermo.testo(s.testo, s.x, s.y, s.colore, { centro: true });
    }
  }

  // ------------------------------------------------------------------
  // IL GIOCO — Retro.gioco({...}) costruisce la pagina e parte
  // ------------------------------------------------------------------
  function avviaGioco(def) {
    const epoca = PALETTE[def.epoca] ? def.epoca : 80;
    palId = epoca; pal = PALETTE[epoca];
    cfg = Object.assign({}, EPOCHE[epoca]);
    if (def.larghezza) cfg.larghezza = def.larghezza;
    if (def.altezza) cfg.altezza = def.altezza;
    const id = def.id || normalizza(def.titolo || 'gioco').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const titolo = def.titolo || 'Senza titolo';
    const W = cfg.larghezza, H = cfg.altezza;
    attivo = true;

    // --- pagina ---
    document.title = titolo + ' · Sala Giochi Retro';
    document.body.classList.add('retro', 'epoca-' + epoca);
    document.body.innerHTML = '';
    const torna = document.createElement('a');
    torna.className = 'torna';
    torna.href = def.sala || '../../index.html';
    torna.textContent = '◀ SALA GIOCHI';
    const cab = document.createElement('div');
    cab.className = 'cabinato';
    const insegna = document.createElement('div');
    insegna.className = 'insegna';
    insegna.append(testoCanvas(titolo, pal.accento, 4));
    const schermoEl = document.createElement('div');
    schermoEl.className = 'schermo';
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const crt = document.createElement('div');
    crt.className = 'crt';
    schermoEl.append(canvas, crt);
    const pannello = document.createElement('div');
    pannello.className = 'pannello';
    const comandi = (def.comandi || []).concat([['INVIO', 'start'], ['P', 'pausa'], ['M', 'audio']]);
    for (const [tasto, azione] of comandi) {
      const el = document.createElement('span');
      el.className = 'tasto';
      const b = document.createElement('b');
      b.textContent = tasto;
      el.append(b, ' ' + azione);
      if (tasto === 'M') el.id = 'tasto-audio';
      pannello.append(el);
    }
    const erroreEl = document.createElement('pre');
    erroreEl.className = 'errore';
    cab.append(insegna, schermoEl, pannello, erroreEl);
    document.body.append(torna, cab);
    aggiornaPannelloAudio();

    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    function adatta() {
      const sc = Math.max(1, Math.floor(Math.min((innerWidth - 70) / W, (innerHeight - 210) / H)));
      canvas.style.width = W * sc + 'px';
      canvas.style.height = H * sc + 'px';
      schermoEl.style.setProperty('--pix', sc + 'px');
      schermoEl.style.setProperty('--scan', sc >= 2 ? cfg.scanline : 0);
    }
    addEventListener('resize', adatta);
    adatta();

    // --- record ---
    const chiave = 'retro-record-' + id;
    let record = 0;
    try { record = parseInt(localStorage.getItem(chiave), 10) || 0; } catch (e) { /* ok */ }
    let nuovoRecord = false;

    // --- scene: titolo → gioco ⇄ pausa → fine → gioco ... ---
    let scena = 'titolo';
    let tempoScena = 0;
    let stato = def.nuovaPartita();
    stato.tempo = 0;

    function nuovaPartita() {
      particelle = []; scritte = [];
      scossa.durata = 0; lampo.durata = 0;
      stato = def.nuovaPartita();
      stato.tempo = 0;
      scena = 'gioco'; tempoScena = 0;
      Retro.suono('via');
    }
    function fine() {
      scena = 'fine'; tempoScena = 0;
      const p = Math.floor(stato.punti || 0);
      nuovoRecord = p > record;
      if (nuovoRecord) {
        record = p;
        try { localStorage.setItem(chiave, String(p)); } catch (e) { /* ok */ }
      }
      Retro.suono(stato.vinto ? 'vittoria' : 'perso');
    }

    function tick() {
      leggiInput();
      tempoScena++;
      if (scena === 'titolo') {
        stato.tempo++;
        if (tasti.appena('start') || tasti.appena('A')) nuovaPartita();
      } else if (scena === 'gioco') {
        if (tasti.appena('pausa')) { scena = 'pausa'; Retro.suono('menu'); return; }
        stato.tempo++;
        def.aggiorna(stato, tasti);
        aggiornaEffetti();
        if (stato.finito) fine();
      } else if (scena === 'pausa') {
        if (tasti.appena('pausa') || tasti.appena('start')) { scena = 'gioco'; Retro.suono('menu'); }
      } else if (scena === 'fine') {
        stato.tempo++;
        aggiornaEffetti();
        if (tempoScena > 40 && (tasti.appena('start') || tasti.appena('A'))) nuovaPartita();
      }
    }

    function velo(a = 0.6) {
      ctx.fillStyle = 'rgba(0,0,0,' + a + ')';
      ctx.fillRect(0, 0, W, H);
    }
    const lampeggia = (ogni = 30) => Math.floor(tempoScena / ogni) % 2 === 0;

    function hud() {
      if (def.hud === false) return;
      if (typeof stato.punti === 'number') schermo.testo(sei(stato.punti), 2, 2, 'testo');
      schermo.testo('REC ' + sei(Math.max(record, stato.punti || 0)), W - 2, 2, 'accento', { destra: true });
      if (typeof stato.vite === 'number' && stato.vite > 0) {
        const n = Math.min(stato.vite, 9);
        const x0 = Math.round(W / 2 - (n * 7 - 2) / 2);
        for (let i = 0; i < n; i++) schermo.sprite(CUORE, x0 + i * 7, 2);
      }
    }

    function scritteTitolo(testo, y, colore) {
      const parole = String(testo).split(/\s+/);
      const lunga = Math.max(...parole.map((p) => p.length));
      const sc = lunga * 12 <= W - 8 ? 3 : lunga * 8 <= W - 8 ? 2 : 1;
      const righe = aCapo(testo, Math.floor((W - 8) / (4 * sc)));
      righe.forEach((r, i) => schermo.testo(r, W / 2, y + i * (6 * sc + 2), colore, { centro: true, scala: sc }));
      return y + righe.length * (6 * sc + 2);
    }

    function disegna() {
      ctx.save();
      if (scossa.durata > 0 && scena !== 'pausa') {
        ctx.translate(R((Math.random() * 2 - 1) * scossa.forza), R((Math.random() * 2 - 1) * scossa.forza));
      }
      def.disegna(stato, schermo);
      disegnaEffetti();
      ctx.restore();
      if (lampo.durata > 0) {
        ctx.globalAlpha = 0.6 * (lampo.durata / lampo.totale);
        schermo.rett(0, 0, W, H, lampo.colore);
        ctx.globalAlpha = 1;
      }

      if (scena === 'titolo') {
        velo(0.55);
        const y = scritteTitolo(titolo, Math.round(H * 0.18), 'accento');
        if (lampeggia()) schermo.testo('PREMI INVIO', W / 2, Math.max(y + 8, H * 0.58), 'bianco', { centro: true });
        schermo.testo('RECORD ' + sei(record), W / 2, H - 16, 'giallo', { centro: true });
      } else if (scena === 'gioco') {
        hud();
      } else if (scena === 'pausa') {
        hud();
        velo(0.6);
        schermo.testo('PAUSA', W / 2, H / 2 - 10, 'ciano', { centro: true, scala: 2 });
        schermo.testo('P PER CONTINUARE', W / 2, H / 2 + 8, 'bianco', { centro: true });
      } else if (scena === 'fine') {
        hud();
        velo(0.6);
        const vinto = !!stato.vinto;
        const y = scritteTitolo(vinto ? 'HAI VINTO!' : 'GAME OVER', Math.round(H * 0.22), vinto ? 'verde' : 'rosso');
        schermo.testo('PUNTI ' + sei(stato.punti || 0), W / 2, y + 6, 'bianco', { centro: true });
        if (nuovoRecord && lampeggia(15)) schermo.testo('NUOVO RECORD!', W / 2, y + 16, 'giallo', { centro: true });
        if (tempoScena > 40 && lampeggia()) schermo.testo('INVIO: RIGIOCA', W / 2, H - 16, 'ciano', { centro: true });
      }
    }

    function mostraErrore(e) {
      console.error(e);
      attivo = false;
      velo(0.75);
      schermo.testo('OPS! ERRORE', W / 2, 10, 'rosso', { centro: true, scala: 2 });
      aCapo(String(e && e.message || e), Math.floor((W - 8) / 4)).slice(0, 8)
        .forEach((r, i) => schermo.testo(r, W / 2, 30 + i * 8, 'bianco', { centro: true }));
      erroreEl.textContent = 'ERRORE NEL GIOCO:\n' + (e && e.stack || e);
      erroreEl.style.display = 'block';
    }

    const PASSO = 1000 / 60;
    let ultimo = performance.now();
    let accumulo = 0;
    function ciclo(adesso) {
      try {
        accumulo += Math.min(adesso - ultimo, 250);
        ultimo = adesso;
        let passi = 0;
        while (accumulo >= PASSO && passi < 5) { tick(); accumulo -= PASSO; passi++; }
        if (passi === 5) accumulo = 0;
        disegna();
      } catch (e) { mostraErrore(e); return; }
      requestAnimationFrame(ciclo);
    }
    try { disegna(); } catch (e) { mostraErrore(e); return; }
    requestAnimationFrame(ciclo);
  }

  function aggiornaPannelloAudio() {
    const el = document.getElementById('tasto-audio');
    if (el) el.lastChild.textContent = muto ? ' audio: spento' : ' audio: acceso';
  }

  const CUORE = sprite(['PP.PP', 'PPPPP', '.PPP.', '..P..']);

  // Scrive un testo pixel su un piccolo canvas (per titoli e insegne)
  function testoCanvas(str, colore = 'accento', scala = 4, epoca) {
    const p = PALETTE[epoca] || pal;
    const c = document.createElement('canvas');
    c.width = Math.max(1, larghezzaTesto(str, scala) + scala);
    c.height = 6 * scala;
    scriviSu(c.getContext('2d'), str, 0, 0, risolvi(colore, p), scala);
    return c;
  }
  // Disegna uno sprite (righe di lettere) su un canvas ingrandito — usato dalla Sala Giochi
  function iconaCanvas(righe, epoca = 80, scala = 6) {
    const spr = sprite(righe);
    const img = rendiSprite(spr, PALETTE[epoca] || PALETTE[80], 'icona-' + epoca);
    const c = document.createElement('canvas');
    c.width = spr.w * scala; c.height = spr.h * scala;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }

  // ------------------------------------------------------------------
  // INTERFACCIA PUBBLICA
  // ------------------------------------------------------------------
  window.Retro = {
    gioco: avviaGioco,
    sprite,
    suono(nome) {
      const f = SUONI[nome];
      if (f) f(); else console.warn('Suono sconosciuto: ' + nome + '. Disponibili: ' + Object.keys(SUONI).join(', '));
    },
    nota: (freq, durata, onda, volume) => nota(freq, durata, onda, volume),
    esplodi(x, y, colore = 'giallo', quante = 12, forza = 1.5) {
      for (let i = 0; i < quante; i++) {
        particelle.push({
          x, y, colore,
          vx: (Math.random() * 2 - 1) * forza,
          vy: (Math.random() * 2 - 1) * forza - 0.4,
          vita: 15 + Math.random() * 25,
        });
      }
    },
    scritta(testo, x, y, colore = 'giallo') { scritte.push({ testo, x, y, colore, vita: 45 }); },
    scuoti(forza = 3, durata = 15) { scossa = { forza, durata }; },
    lampo(colore = 'bianco', durata = 10) { lampo = { colore, durata, totale: durata }; },

    // aiutanti matematici
    caso: (min, max) => min + Math.random() * (max - min),
    intero: (min, max) => Math.floor(min + Math.random() * (max - min + 1)),
    scegli: (lista) => lista[Math.floor(Math.random() * lista.length)],
    probabilita: (p) => Math.random() < p,
    limita: (v, min, max) => Math.max(min, Math.min(max, v)),
    distanza: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    tocca: (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y,
    fotogramma: (lista, tempo, ogni = 8) => lista[Math.floor(tempo / ogni) % lista.length],

    // per la Sala Giochi e gli strumenti
    record(id) { try { return parseInt(localStorage.getItem('retro-record-' + id), 10) || 0; } catch (e) { return 0; } },
    testoCanvas,
    iconaCanvas,
    PALETTE, EPOCHE, LEGENDA,
  };
})();
