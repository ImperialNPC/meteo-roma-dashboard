# Meteo Roma — Osservatorio in tempo reale

Dashboard meteorologica e di qualità dell'aria in tempo reale per i quartieri di Roma, realizzata con HTML, CSS e JavaScript vanilla, Chart.js e le API aperte di Open-Meteo.

## Funzionalità principali

- Selezione rapida tra diversi quartieri di Roma (Centro Storico, Trastevere, Prati, EUR, Montesacro e Ostia Lido).
- Commutazione tra gradi Celsius (`°C`) e Fahrenheit (`°F`) e aggiornamento manuale dei dati.
- Hero atmosferico dinamico con ora locale `Europe/Rome`, consigli contestuali e striscia oraria delle prossime 12 ore.
- Grafici interattivi con Chart.js (temperatura reale/percepita, precipitazioni e vento) su finestre di 24 o 48 ore, con KPI dedicati.
- Previsioni a 7 giorni, arco del ciclo solare, qualità dell'aria (EAQI, PM2.5, PM10, NO₂, O₃ con fallback su `cams_global`) e condizioni al suolo.

## Requisiti e avvio in locale

- Un browser web moderno e connessione a internet (per Open-Meteo, Google Fonts e Chart.js via CDN).
- Un server statico locale (ad esempio Python `http.server` o `npx serve`).

```bash
cd ~/Desktop/meteo-rom
python3 -m http.server 8000
```

Apri poi `http://localhost:8000/` nel browser.
