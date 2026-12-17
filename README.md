# Sala Giochi Retro 🕹️

Videogiochi originali in stile anni '70, '80 e '90, fatti in HTML e JavaScript puri.

**Gioca:** apri `index.html` nel browser oppure visita la pagina GitHub Pages del progetto.

| Gioco | Epoca | Genere |
|---|---|---|
| Cristalli Ribelli | '80 | sparatutto spaziale |
| Gelatina Cadente | '90 | puzzle a blocchi che cadono |
| Pioggia di Stelle | '80 | raccogli e schiva |

Comandi comuni: **INVIO** inizia · **P** pausa · **M** audio. Funziona anche col joypad.

## Struttura

- `index.html` — la Sala Giochi
- `motore/` — il mini-motore `Retro` condiviso da tutti i giochi
- `giochi/` — un gioco per cartella, registrati in `giochi/elenco.js`
- `modelli/gioco-base/` — il modello da cui nasce ogni nuovo gioco
