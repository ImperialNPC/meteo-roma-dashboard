const DISTRICTS = {
  centro: { name: 'Centro Storico', lat: 41.9028, lon: 12.4964 },
  trastevere: { name: 'Trastevere', lat: 41.8897, lon: 12.4694 },
  prati: { name: 'Prati', lat: 41.9089, lon: 12.4622 },
  eur: { name: 'EUR', lat: 41.8339, lon: 12.4682 },
  montesacro: { name: 'Montesacro', lat: 41.9436, lon: 12.5349 },
  ostia: { name: 'Ostia Lido', lat: 41.7308, lon: 12.2768 },
};

const WMO_CODES = {
  0: { label: 'Cielo sereno', icon: 'sun', sky: 'clear-day' },
  1: { label: 'Prevalentemente sereno', icon: 'sun', sky: 'clear-day' },
  2: { label: 'Parzialmente nuvoloso', icon: 'partly', sky: 'partly-cloudy' },
  3: { label: 'Coperto', icon: 'cloud', sky: 'overcast' },
  45: { label: 'Nebbia', icon: 'fog', sky: 'overcast' },
  48: { label: 'Nebbia con brina', icon: 'fog', sky: 'overcast' },
  51: { label: 'Pioviggine leggera', icon: 'drizzle', sky: 'rain' },
  53: { label: 'Pioviggine moderata', icon: 'drizzle', sky: 'rain' },
  55: { label: 'Pioviggine intensa', icon: 'drizzle', sky: 'rain' },
  56: { label: 'Pioviggine gelata', icon: 'drizzle', sky: 'rain' },
  57: { label: 'Pioviggine gelata intensa', icon: 'drizzle', sky: 'rain' },
  61: { label: 'Pioggia debole', icon: 'rain', sky: 'rain' },
  63: { label: 'Pioggia moderata', icon: 'rain', sky: 'rain' },
  65: { label: 'Pioggia forte', icon: 'rain', sky: 'rain' },
  66: { label: 'Pioggia gelata', icon: 'rain', sky: 'rain' },
  67: { label: 'Pioggia gelata forte', icon: 'rain', sky: 'rain' },
  71: { label: 'Neve debole', icon: 'snow', sky: 'overcast' },
  73: { label: 'Neve moderata', icon: 'snow', sky: 'overcast' },
  75: { label: 'Neve forte', icon: 'snow', sky: 'overcast' },
  77: { label: 'Granelli di neve', icon: 'snow', sky: 'overcast' },
  80: { label: 'Rovesci deboli', icon: 'rain', sky: 'rain' },
  81: { label: 'Rovesci moderati', icon: 'rain', sky: 'rain' },
  82: { label: 'Rovesci intensi', icon: 'rain', sky: 'rain' },
  85: { label: 'Rovesci di neve', icon: 'snow', sky: 'overcast' },
  86: { label: 'Rovesci di neve forti', icon: 'snow', sky: 'overcast' },
  95: { label: 'Temporale', icon: 'storm', sky: 'rain' },
  96: { label: 'Temporale con grandine', icon: 'storm', sky: 'rain' },
  99: { label: 'Temporale forte con grandine', icon: 'storm', sky: 'rain' },
};

const state = {
  district: 'centro',
  loadedDistrict: 'centro',
  unit: 'C',
  chartType: 'temperature',
  chartHours: 24,
  weather: null,
  airQuality: null,
  airQualitySource: 'cams_europe',
  chartInstance: null,
  loading: false,
  abortController: null,
};

const el = {};

function cacheDom() {
  const ids = [
    'coordsLabel', 'districtSelector', 'refreshBtn', 'statusBanner',
    'skyHero', 'districtName', 'romeClock', 'lastUpdated', 'heroIcon',
    'currentTemp', 'currentCondition', 'feelsLike', 'weatherAdvice',
    'todayMinMax', 'heroWind', 'heroRainProb', 'heroHumidity', 'hourlyStrip',
    'chartSubtitle', 'chartTabs', 'rangeToggle', 'weatherChart',
    'kpi1Label', 'kpi1Value', 'kpi2Label', 'kpi2Value', 'kpi3Label', 'kpi3Value',
    'dailyList', 'daylightDuration', 'solarArcProgress', 'sunMarker',
    'sunriseTime', 'sunsetTime', 'solarPhaseText',
    'aqiBadge', 'aqiValue', 'aqiSummary', 'aqiMarker',
    'pm25Val', 'pm10Val', 'no2Val', 'o3Val',
    'windDirectionBadge', 'uvValue', 'uvNote', 'pressureValue',
    'pressureNote', 'dewPointValue', 'dewNote', 'cloudCoverValue',
    'visibilityNote', 'footerCoords',
  ];
  ids.forEach((id) => {
    el[id] = document.getElementById(id);
  });
}

function convertTemp(celsius) {
  if (celsius === null || celsius === undefined || Number.isNaN(celsius)) return null;
  return state.unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
}

function formatTemp(celsius, showUnit = false) {
  const val = convertTemp(celsius);
  if (val === null) return '--°';
  return `${Math.round(val)}°${showUnit ? state.unit : ''}`;
}

function getWmoInfo(code) {
  return WMO_CODES[code] || { label: 'Condizioni variabili', icon: 'partly', sky: 'partly-cloudy' };
}

function windCompass(deg) {
  if (deg === null || deg === undefined || Number.isNaN(deg)) return '--';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  const normalized = ((deg % 360) + 360) % 360;
  return dirs[Math.round(normalized / 45) % 8];
}

function getWeatherIconSvg(type, isDay = 1) {
  const sunColor = 'var(--icon-sun, #D98A16)';
  const moonColor = 'var(--icon-moon, #546F99)';
  const cloudColor = 'var(--icon-cloud, #6B7E94)';
  const rainColor = 'var(--icon-rain, #2664C9)';
  const snowColor = 'var(--icon-snow, #4E86C6)';

  if (type === 'sun') {
    if (!isDay) {
      return `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M31.5 29.8A12.5 12.5 0 0 1 18.2 11a12.5 12.5 0 1 0 18.8 18.8 12.4 12.4 0 0 1-5.5 0Z" fill="${moonColor}" stroke="${moonColor}" stroke-width="2" stroke-linejoin="round"/></svg>`;
    }
    return `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="9" fill="${sunColor}"/><g stroke="${sunColor}" stroke-width="2.6" stroke-linecap="round"><line x1="24" y1="5" x2="24" y2="10"/><line x1="24" y1="38" x2="24" y2="43"/><line x1="5" y1="24" x2="10" y2="24"/><line x1="38" y1="24" x2="43" y2="24"/><line x1="10.6" y1="10.6" x2="14.1" y2="14.1"/><line x1="33.9" y1="33.9" x2="37.4" y2="37.4"/><line x1="37.4" y1="10.6" x2="33.9" y2="14.1"/><line x1="14.1" y1="33.9" x2="10.6" y2="37.4"/></g></svg>`;
  }
  if (type === 'partly') {
    const orb = isDay
      ? `<circle cx="19" cy="18" r="7" fill="${sunColor}"/>`
      : `<path d="M23 19.5A6.5 6.5 0 0 1 16 11a6.5 6.5 0 1 0 9.2 9.2 6 6 0 0 1-2.2-.7Z" fill="${moonColor}"/>`;
    return `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true">${orb}<path d="M15 35h19a7 7 0 0 0 1.4-13.86A10 10 0 0 0 16.2 19.5 6.5 6.5 0 0 0 15 35Z" fill="${cloudColor}" fill-opacity="0.92"/></svg>`;
  }
  if (type === 'cloud') {
    return `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M14 35h21a7.5 7.5 0 0 0 1.3-14.88A10.5 10.5 0 0 0 16 18.5 7 7 0 0 0 14 35Z" fill="${cloudColor}" fill-opacity="0.9"/></svg>`;
  }
  if (type === 'fog') {
    return `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M14 27h21a6 6 0 0 0 1-11.9A9 9 0 0 0 18.5 14 6 6 0 0 0 14 27Z" fill="${cloudColor}" fill-opacity="0.82"/><g stroke="${cloudColor}" stroke-opacity="0.78" stroke-width="2.5" stroke-linecap="round"><line x1="10" y1="33" x2="38" y2="33"/><line x1="14" y1="39" x2="34" y2="39"/></g></svg>`;
  }
  if (type === 'drizzle' || type === 'rain') {
    const drops = type === 'rain'
      ? `<line x1="17" y1="33" x2="15" y2="40"/><line x1="24" y1="33" x2="22" y2="41"/><line x1="31" y1="33" x2="29" y2="40"/>`
      : `<line x1="19" y1="34" x2="18" y2="38"/><line x1="27" y1="34" x2="26" y2="38"/>`;
    return `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M14 29h20a6.5 6.5 0 0 0 1.2-12.88A9.5 9.5 0 0 0 16.6 15 6 6 0 0 0 14 29Z" fill="${cloudColor}" fill-opacity="0.92"/><g stroke="${rainColor}" stroke-width="2.6" stroke-linecap="round">${drops}</g></svg>`;
  }
  if (type === 'storm') {
    return `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M14 28h20a6.5 6.5 0 0 0 1.2-12.88A9.5 9.5 0 0 0 16.6 14 6 6 0 0 0 14 28Z" fill="${cloudColor}" fill-opacity="0.94"/><path d="M25 28l-4 8h4l-2 7 8-10h-4.5L29 28h-4Z" fill="${sunColor}"/></svg>`;
  }
  return `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M14 29h20a6.5 6.5 0 0 0 1.2-12.88A9.5 9.5 0 0 0 16.6 15 6 6 0 0 0 14 29Z" fill="${cloudColor}" fill-opacity="0.92"/><g fill="${snowColor}"><circle cx="17" cy="36" r="2"/><circle cx="24" cy="38" r="2"/><circle cx="31" cy="36" r="2"/></g></svg>`;
}

function findCurrentHourIndex(weather) {
  const prefix = `${weather.current.time.slice(0, 13)}:00`;
  const idx = weather.hourly.time.findIndex((t) => t >= prefix);
  return idx === -1 ? 0 : idx;
}

function buildAdvice(current, nextRainProb, maxUv) {
  if ([95, 96, 99].includes(current.weather_code)) {
    return 'Temporali in atto o in avvicinamento su Roma: evita parchi alberati e zone esposte.';
  }
  if (current.precipitation > 0 || nextRainProb >= 60) {
    return `Alta probabilità di pioggia (${Math.round(nextRainProb)}%) nelle prossime ore: porta un ombrello.`;
  }
  if (current.wind_gusts_10m >= 45) {
    return `Raffiche sostenute fino a ${Math.round(current.wind_gusts_10m)} km/h: attenzione negli spostamenti su due ruote.`;
  }
  if (current.temperature_2m >= 31) {
    return 'Caldo intenso in città: prediligi le ore del mattino o serali per attività all\'aperto e idratati bene.';
  }
  if (current.temperature_2m <= 7) {
    return 'Aria fredda sulla capitale: consigliato abbigliamento a strati pesanti.';
  }
  if (maxUv >= 7 && current.is_day) {
    return `Indice UV elevato oggi (picco ${maxUv.toFixed(1)}): usa protezione solare nelle ore centrali.`;
  }
  return current.is_day
    ? 'Condizioni stabili e gradevoli per muoversi a piedi o all\'aperto a Roma.'
    : 'Serata tranquilla su Roma, senza fenomeni significativi in arrivo.';
}

function showStatus(message) {
  if (!message) {
    el.statusBanner.hidden = true;
    el.statusBanner.textContent = '';
    return;
  }
  el.statusBanner.hidden = false;
  el.statusBanner.textContent = message;
}

function isZeroedAirQuality(aqiJson) {
  const cur = aqiJson && aqiJson.current;
  if (!cur) return true;
  const metrics = [cur.european_aqi, cur.pm2_5, cur.pm10, cur.nitrogen_dioxide, cur.ozone];
  const hasAnyNumeric = metrics.some((v) => typeof v === 'number' && !Number.isNaN(v));
  if (!hasAnyNumeric) return true;
  return metrics.every((v) => v == null || Number(v) === 0);
}

function buildAirQualityUrl(d, domain) {
  const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  url.searchParams.set('latitude', String(d.lat));
  url.searchParams.set('longitude', String(d.lon));
  url.searchParams.set('timezone', 'Europe/Rome');
  if (domain) {
    url.searchParams.set('domains', domain);
  }
  url.searchParams.set('current', 'european_aqi,pm10,pm2_5,nitrogen_dioxide,ozone');
  return url.toString();
}

async function fetchDistrictWeather(districtKey) {
  const d = DISTRICTS[districtKey];
  if (!d) return;

  if (state.abortController) {
    state.abortController.abort();
  }
  const controller = new AbortController();
  state.abortController = controller;
  const { signal } = controller;

  state.district = districtKey;
  state.loading = true;
  el.refreshBtn.classList.add('is-loading');
  el.refreshBtn.disabled = true;
  showStatus('');

  const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast');
  forecastUrl.searchParams.set('latitude', String(d.lat));
  forecastUrl.searchParams.set('longitude', String(d.lon));
  forecastUrl.searchParams.set('timezone', 'Europe/Rome');
  forecastUrl.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m'
  );
  forecastUrl.searchParams.set(
    'hourly',
    'temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,dew_point_2m,visibility,uv_index,is_day'
  );
  forecastUrl.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,precipitation_sum'
  );
  forecastUrl.searchParams.set('forecast_days', '7');

  try {
    const [weatherRes, primaryAqiRes] = await Promise.all([
      fetch(forecastUrl.toString(), { signal }),
      fetch(buildAirQualityUrl(d, null), { signal }).catch(() => null),
    ]);

    if (!weatherRes.ok) {
      throw new Error(`Errore HTTP ${weatherRes.status} dal servizio Open-Meteo`);
    }

    const weatherData = await weatherRes.json();
    let aqiData = primaryAqiRes && primaryAqiRes.ok ? await primaryAqiRes.json() : null;
    let aqiSource = 'cams_europe';

    if (isZeroedAirQuality(aqiData)) {
      const fallbackRes = await fetch(buildAirQualityUrl(d, 'cams_global'), { signal }).catch(() => null);
      if (fallbackRes && fallbackRes.ok) {
        const fallbackJson = await fallbackRes.json();
        if (!isZeroedAirQuality(fallbackJson)) {
          aqiData = fallbackJson;
          aqiSource = 'cams_global';
        }
      }
    }

    if (signal.aborted) return;

    state.weather = weatherData;
    state.airQuality = aqiData;
    state.airQualitySource = aqiSource;
    state.loadedDistrict = districtKey;

    renderAll();
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    showStatus(`Impossibile recuperare i dati meteo aggiornati (${err.message}). Verifica la connessione e premi Aggiorna.`);
  } finally {
    if (state.abortController === controller) {
      state.abortController = null;
      state.loading = false;
      el.refreshBtn.classList.remove('is-loading');
      el.refreshBtn.disabled = false;
    }
  }
}

function renderHero() {
  const d = DISTRICTS[state.district];
  const w = state.weather;
  const cur = w.current;
  const wmo = getWmoInfo(cur.weather_code);
  const startIdx = findCurrentHourIndex(w);

  const skyTheme = cur.is_day ? wmo.sky : 'night';
  el.skyHero.dataset.sky = skyTheme;

  el.coordsLabel.textContent = `${d.lat.toFixed(2)}° N, ${d.lon.toFixed(2)}° E`;
  el.districtName.textContent = `Roma, ${d.name}`;
  el.footerCoords.textContent = `Coordinate rilevate: ${d.name} (${d.lat.toFixed(4)}, ${d.lon.toFixed(4)})`;

  const updatedTime = cur.time.slice(11, 16);
  el.lastUpdated.textContent = `Aggiornato alle ${updatedTime} · Open-Meteo`;

  el.heroIcon.innerHTML = getWeatherIconSvg(wmo.icon, cur.is_day);
  el.currentTemp.textContent = formatTemp(cur.temperature_2m);
  el.currentCondition.textContent = wmo.label;
  el.feelsLike.textContent = `Percepita ${formatTemp(cur.apparent_temperature, true)}`;

  const next6Rain = w.hourly.precipitation_probability.slice(startIdx, startIdx + 6);
  const peakRainProb = Math.max(0, ...next6Rain.filter((v) => v != null));
  const maxUvToday = w.daily.uv_index_max[0] ?? 0;

  el.weatherAdvice.textContent = buildAdvice(cur, peakRainProb, maxUvToday);
  el.todayMinMax.textContent = `${formatTemp(w.daily.temperature_2m_min[0])} / ${formatTemp(w.daily.temperature_2m_max[0])}`;
  el.heroWind.textContent = `${Math.round(cur.wind_speed_10m)} km/h ${windCompass(cur.wind_direction_10m)}`;
  el.heroRainProb.textContent = `${Math.round(w.daily.precipitation_probability_max[0] ?? 0)}%`;
  el.heroHumidity.textContent = `${Math.round(cur.relative_humidity_2m)}%`;
}

function renderHourlyStrip() {
  const w = state.weather;
  const startIdx = findCurrentHourIndex(w);
  const items = [];

  for (let i = 0; i < 12; i += 1) {
    const idx = startIdx + i;
    if (idx >= w.hourly.time.length) break;

    const hourLabel = i === 0 ? 'Ora' : w.hourly.time[idx].slice(11, 16);
    const wmo = getWmoInfo(w.hourly.weather_code[idx]);
    const isDay = w.hourly.is_day[idx];
    const temp = formatTemp(w.hourly.temperature_2m[idx]);
    const rainProb = w.hourly.precipitation_probability[idx] ?? 0;

    items.push(`
      <li class="hour-item${i === 0 ? ' is-now' : ''}">
        <span class="hour-time">${hourLabel}</span>
        <span class="hour-icon">${getWeatherIconSvg(wmo.icon, isDay)}</span>
        <span class="hour-temp">${temp}</span>
        <span class="hour-rain">${rainProb >= 15 ? `${rainProb}%` : ''}</span>
      </li>
    `);
  }

  el.hourlyStrip.innerHTML = items.join('');
}

function renderDailyForecast() {
  const daily = state.weather.daily;
  const weekMin = Math.min(...daily.temperature_2m_min);
  const weekMax = Math.max(...daily.temperature_2m_max);
  const span = Math.max(weekMax - weekMin, 1);

  const dayFormatter = new Intl.DateTimeFormat('it-IT', { weekday: 'short' });
  const dateFormatter = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' });

  const rows = daily.time.map((isoDate, idx) => {
    const dateObj = new Date(`${isoDate}T12:00:00`);
    const rawDay = idx === 0 ? 'Oggi' : dayFormatter.format(dateObj);
    const dayTitle = rawDay.charAt(0).toUpperCase() + rawDay.slice(1);
    const shortDate = dateFormatter.format(dateObj);
    const wmo = getWmoInfo(daily.weather_code[idx]);
    const rainProb = daily.precipitation_probability_max[idx] ?? 0;
    const tMin = daily.temperature_2m_min[idx];
    const tMax = daily.temperature_2m_max[idx];

    const leftPct = ((tMin - weekMin) / span) * 100;
    const widthPct = Math.max(((tMax - tMin) / span) * 100, 8);

    return `
      <li class="daily-row" title="${wmo.label}">
        <div class="day-name">${dayTitle}<span class="day-date">${shortDate}</span></div>
        <div class="day-icon">${getWeatherIconSvg(wmo.icon, 1)}</div>
        <div class="day-rain${rainProb < 15 ? ' is-dry' : ''}">${rainProb >= 15 ? `${rainProb}%` : '—'}</div>
        <div class="day-range">
          <span class="temp-low">${formatTemp(tMin)}</span>
          <div class="range-track">
            <div class="range-fill" style="left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%;"></div>
          </div>
          <span class="temp-high">${formatTemp(tMax)}</span>
        </div>
      </li>
    `;
  });

  el.dailyList.innerHTML = rows.join('');
}

function parseIsoMinutes(isoString) {
  const [h, m] = isoString.slice(11, 16).split(':').map(Number);
  return h * 60 + m;
}

function renderSolarCycle() {
  const daily = state.weather.daily;
  const sunriseStr = daily.sunrise[0];
  const sunsetStr = daily.sunset[0];
  const curStr = state.weather.current.time;

  const sunriseMin = parseIsoMinutes(sunriseStr);
  const sunsetMin = parseIsoMinutes(sunsetStr);
  const nowMin = parseIsoMinutes(curStr);
  const totalDay = Math.max(sunsetMin - sunriseMin, 1);

  const hours = Math.floor(totalDay / 60);
  const mins = totalDay % 60;
  el.daylightDuration.textContent = `${hours} h ${mins} m di luce`;
  el.sunriseTime.textContent = sunriseStr.slice(11, 16);
  el.sunsetTime.textContent = sunsetStr.slice(11, 16);

  let progress = (nowMin - sunriseMin) / totalDay;
  let phaseText = 'Sole alto';
  if (progress <= 0) {
    progress = 0;
    phaseText = 'Prima dell\'alba';
  } else if (progress >= 1) {
    progress = 1;
    phaseText = 'Dopo il tramonto';
  } else {
    const remMin = sunsetMin - nowMin;
    const remH = Math.floor(remMin / 60);
    const remM = remMin % 60;
    phaseText = `Tramonto tra ${remH}h ${remM}m`;
  }
  el.solarPhaseText.textContent = phaseText;

  // Calcola posizione del sole sulla curva quadratica M 30 116 Q 160 -20 290 116
  const t = progress;
  const oneMinus = 1 - t;
  const x = oneMinus * oneMinus * 30 + 2 * oneMinus * t * 160 + t * t * 290;
  const y = oneMinus * oneMinus * 116 + 2 * oneMinus * t * -20 + t * t * 116;
  el.sunMarker.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);

  const pathLen = el.solarArcProgress.getTotalLength();
  el.solarArcProgress.style.strokeDasharray = `${pathLen}`;
  el.solarArcProgress.style.strokeDashoffset = `${pathLen * (1 - progress)}`;
}

function renderAirQuality() {
  const aqiData = state.airQuality && state.airQuality.current;
  if (!aqiData) {
    el.aqiBadge.textContent = 'EAQI n/d';
    el.aqiValue.textContent = '--';
    el.aqiSummary.textContent = 'Dati qualità aria temporaneamente non disponibili';
    return;
  }

  const score = Math.round(aqiData.european_aqi ?? 0);
  let label = 'Buona';
  let level = 'good';
  let summary = 'Aria pulita, ideale per attività all\'aperto';

  if (score > 80) {
    label = 'Molto scarsa';
    level = 'poor';
    summary = 'Concentrazione elevata di particolato: limita sforzi intensi fuori';
  } else if (score > 60) {
    label = 'Scarsa';
    level = 'poor';
    summary = 'Qualità ridotta, attenzione per soggetti sensibili';
  } else if (score > 40) {
    label = 'Moderata';
    level = 'moderate';
    summary = 'Qualità accettabile nel tessuto urbano romano';
  } else if (score > 20) {
    label = 'Discreta';
    level = 'fair';
    summary = 'Aria complessivamente buona nella zona';
  }

  el.aqiBadge.textContent = `EAQI · ${label}`;
  el.aqiBadge.dataset.level = level;
  el.aqiValue.textContent = String(score);
  el.aqiSummary.textContent = summary;

  const pct = Math.min(Math.max((score / 100) * 100, 3), 97);
  el.aqiMarker.style.left = `${pct}%`;

  const fmtPollutant = (v) => (v == null ? '-- µg/m³' : `${v.toFixed(1)} µg/m³`);
  el.pm25Val.textContent = fmtPollutant(aqiData.pm2_5);
  el.pm10Val.textContent = fmtPollutant(aqiData.pm10);
  el.no2Val.textContent = fmtPollutant(aqiData.nitrogen_dioxide);
  el.o3Val.textContent = fmtPollutant(aqiData.ozone);
}

function renderSurfaceDetails() {
  const w = state.weather;
  const cur = w.current;
  const idx = findCurrentHourIndex(w);

  const uvNow = w.hourly.uv_index[idx] ?? 0;
  const dewNow = w.hourly.dew_point_2m[idx];
  const visMeters = w.hourly.visibility[idx];

  el.windDirectionBadge.textContent = `Vento da ${windCompass(cur.wind_direction_10m)} (${Math.round(cur.wind_direction_10m)}°)`;
  el.uvValue.textContent = uvNow.toFixed(1);
  el.uvNote.textContent = uvNow >= 8 ? 'Molto alto' : uvNow >= 6 ? 'Alto' : uvNow >= 3 ? 'Moderato' : 'Basso';

  const pressure = Math.round(cur.pressure_msl);
  el.pressureValue.textContent = `${pressure} hPa`;
  el.pressureNote.textContent = pressure >= 1020 ? 'Alta pressione (stabile)' : pressure <= 1008 ? 'Bassa pressione' : 'Nella norma';

  el.dewPointValue.textContent = formatTemp(dewNow, true);
  el.dewNote.textContent = dewNow >= 20 ? 'Aria afosa' : dewNow >= 15 ? 'Leggermente umida' : 'Aria confortevole';

  el.cloudCoverValue.textContent = `${Math.round(cur.cloud_cover)}%`;
  el.visibilityNote.textContent = visMeters != null
    ? `Visibilità ${(visMeters / 1000).toFixed(1)} km`
    : 'Visibilità non rilevata';
}

function formatHourTick(isoStr, index, totalHours) {
  const time = isoStr.slice(11, 16);
  if (index === 0) return 'Ora';
  if (totalHours > 24 && time === '00:00') {
    const d = new Date(`${isoStr.slice(0, 10)}T12:00:00`);
    const day = new Intl.DateTimeFormat('it-IT', { weekday: 'short' }).format(d);
    return `${day.charAt(0).toUpperCase() + day.slice(1)} 00:00`;
  }
  return time;
}

function setKpis(items) {
  el.kpi1Label.textContent = items[0].label;
  el.kpi1Value.textContent = items[0].value;
  el.kpi2Label.textContent = items[1].label;
  el.kpi2Value.textContent = items[1].value;
  el.kpi3Label.textContent = items[2].label;
  el.kpi3Value.textContent = items[2].value;
}

function renderChart() {
  if (typeof Chart === 'undefined' || !state.weather) return;

  const w = state.weather;
  const startIdx = findCurrentHourIndex(w);
  const count = state.chartHours;
  const sliceTimes = w.hourly.time.slice(startIdx, startIdx + count);
  const labels = sliceTimes.map((t, i) => formatHourTick(t, i, count));

  const ctx = el.weatherChart.getContext('2d');
  if (state.chartInstance) {
    state.chartInstance.destroy();
  }

  const gridColor = '#E6ECF3';
  const tickColor = '#5B6C80';
  const fontFamily = "'Plus Jakarta Sans', system-ui, sans-serif";

  let config;

  if (state.chartType === 'temperature') {
    const rawTemps = w.hourly.temperature_2m.slice(startIdx, startIdx + count);
    const rawFeels = w.hourly.apparent_temperature.slice(startIdx, startIdx + count);
    const temps = rawTemps.map((v) => Number(convertTemp(v).toFixed(1)));
    const feels = rawFeels.map((v) => Number(convertTemp(v).toFixed(1)));

    const maxT = Math.max(...temps);
    const minT = Math.min(...temps);
    const maxIdx = temps.indexOf(maxT);
    const minIdx = temps.indexOf(minT);

    el.chartSubtitle.textContent = `Temperatura reale e percepita nelle prossime ${count} ore (°${state.unit})`;
    setKpis([
      { label: `Picco termico (${sliceTimes[maxIdx]?.slice(11, 16) || '--'})`, value: `${maxT.toFixed(1)}°${state.unit}` },
      { label: `Minima (${sliceTimes[minIdx]?.slice(11, 16) || '--'})`, value: `${minT.toFixed(1)}°${state.unit}` },
      { label: 'Escursione nel periodo', value: `${(maxT - minT).toFixed(1)}°${state.unit}` },
    ]);

    const fillGrad = ctx.createLinearGradient(0, 0, 0, 290);
    fillGrad.addColorStop(0, 'rgba(29, 85, 139, 0.22)');
    fillGrad.addColorStop(1, 'rgba(29, 85, 139, 0.01)');

    config = {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: `Temperatura (°${state.unit})`,
            data: temps,
            borderColor: '#1D558B',
            backgroundColor: fillGrad,
            borderWidth: 2.8,
            fill: true,
            tension: 0.35,
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#1D558B',
          },
          {
            label: `Percepita (°${state.unit})`,
            data: feels,
            borderColor: '#C77D1A',
            borderWidth: 2,
            borderDash: [5, 4],
            fill: false,
            tension: 0.35,
            pointRadius: 0,
            pointHoverRadius: 4,
            pointHoverBackgroundColor: '#C77D1A',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            align: 'start',
            labels: { boxWidth: 14, boxHeight: 3, color: '#334559', font: { family: fontFamily, size: 12, weight: '600' } },
          },
          tooltip: {
            backgroundColor: '#132030',
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (item) => `${item.dataset.label}: ${item.parsed.y}°${state.unit}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: tickColor, maxTicksLimit: count > 24 ? 10 : 8, font: { family: fontFamily, size: 11 } },
          },
          y: {
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              font: { family: fontFamily, size: 11 },
              callback: (v) => `${v}°`,
            },
          },
        },
      },
    };
  } else if (state.chartType === 'precipitation') {
    const rainMm = w.hourly.precipitation.slice(startIdx, startIdx + count).map((v) => Number((v ?? 0).toFixed(2)));
    const rainProb = w.hourly.precipitation_probability.slice(startIdx, startIdx + count).map((v) => Math.round(v ?? 0));

    const totalMm = rainMm.reduce((acc, v) => acc + v, 0);
    const peakProb = Math.max(...rainProb, 0);
    const peakMm = Math.max(...rainMm, 0);

    el.chartSubtitle.textContent = `Accumulo pioggia (mm) e probabilità (%) nelle prossime ${count} ore`;
    setKpis([
      { label: 'Accumulo totale', value: `${totalMm.toFixed(1)} mm` },
      { label: 'Probabilità massima', value: `${peakProb}%` },
      { label: 'Picco orario', value: `${peakMm.toFixed(1)} mm/h` },
    ]);

    config = {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            type: 'bar',
            label: 'Pioggia (mm)',
            data: rainMm,
            yAxisID: 'yMm',
            backgroundColor: 'rgba(38, 100, 201, 0.72)',
            borderRadius: 5,
            maxBarThickness: 18,
          },
          {
            type: 'line',
            label: 'Probabilità (%)',
            data: rainProb,
            yAxisID: 'yProb',
            borderColor: '#0E7C74',
            borderWidth: 2.2,
            tension: 0.3,
            pointRadius: 0,
            pointHoverRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            align: 'start',
            labels: { boxWidth: 12, color: '#334559', font: { family: fontFamily, size: 12, weight: '600' } },
          },
          tooltip: {
            backgroundColor: '#132030',
            padding: 10,
            cornerRadius: 8,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: tickColor, maxTicksLimit: count > 24 ? 10 : 8, font: { family: fontFamily, size: 11 } },
          },
          yMm: {
            position: 'left',
            beginAtZero: true,
            suggestedMax: Math.max(peakMm * 1.4, 3),
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              font: { family: fontFamily, size: 11 },
              callback: (v) => `${v} mm`,
            },
          },
          yProb: {
            position: 'right',
            min: 0,
            max: 100,
            grid: { drawOnChartArea: false },
            ticks: {
              color: '#0E7C74',
              font: { family: fontFamily, size: 11 },
              callback: (v) => `${v}%`,
            },
          },
        },
      },
    };
  } else {
    const wind = w.hourly.wind_speed_10m.slice(startIdx, startIdx + count).map((v) => Number((v ?? 0).toFixed(1)));
    const gusts = w.hourly.wind_gusts_10m.slice(startIdx, startIdx + count).map((v) => Number((v ?? 0).toFixed(1)));

    const avgWind = wind.reduce((acc, v) => acc + v, 0) / Math.max(wind.length, 1);
    const maxWind = Math.max(...wind, 0);
    const maxGust = Math.max(...gusts, 0);

    el.chartSubtitle.textContent = `Velocità del vento e raffiche (km/h) nelle prossime ${count} ore`;
    setKpis([
      { label: 'Vento medio', value: `${avgWind.toFixed(1)} km/h` },
      { label: 'Vento massimo', value: `${maxWind.toFixed(1)} km/h` },
      { label: 'Raffica massima', value: `${maxGust.toFixed(1)} km/h` },
    ]);

    const windGrad = ctx.createLinearGradient(0, 0, 0, 290);
    windGrad.addColorStop(0, 'rgba(14, 124, 116, 0.22)');
    windGrad.addColorStop(1, 'rgba(14, 124, 116, 0.01)');

    config = {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Vento (km/h)',
            data: wind,
            borderColor: '#0E7C74',
            backgroundColor: windGrad,
            borderWidth: 2.6,
            fill: true,
            tension: 0.35,
            pointRadius: 0,
            pointHoverRadius: 5,
          },
          {
            label: 'Raffiche (km/h)',
            data: gusts,
            borderColor: '#6C7D91',
            borderWidth: 1.8,
            borderDash: [4, 4],
            fill: false,
            tension: 0.35,
            pointRadius: 0,
            pointHoverRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            align: 'start',
            labels: { boxWidth: 14, boxHeight: 3, color: '#334559', font: { family: fontFamily, size: 12, weight: '600' } },
          },
          tooltip: {
            backgroundColor: '#132030',
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (item) => `${item.dataset.label}: ${item.parsed.y} km/h`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: tickColor, maxTicksLimit: count > 24 ? 10 : 8, font: { family: fontFamily, size: 11 } },
          },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              font: { family: fontFamily, size: 11 },
              callback: (v) => `${v} km/h`,
            },
          },
        },
      },
    };
  }

  state.chartInstance = new Chart(ctx, config);
}

function renderAll() {
  if (!state.weather) return;
  renderHero();
  renderHourlyStrip();
  renderDailyForecast();
  renderSolarCycle();
  renderAirQuality();
  renderSurfaceDetails();
  renderChart();
}

function updateRomeClock() {
  const now = new Date();
  const formatted = new Intl.DateTimeFormat('it-IT', {
    timeZone: 'Europe/Rome',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(now);
  el.romeClock.textContent = formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function bindEvents() {
  el.districtSelector.addEventListener('click', (event) => {
    const btn = event.target.closest('.district-btn');
    if (!btn || state.loading) return;
    const key = btn.dataset.district;
    if (key === state.district) return;

    state.district = key;
    el.districtSelector.querySelectorAll('.district-btn').forEach((b) => {
      b.classList.toggle('is-active', b === btn);
    });
    fetchDistrictWeather(key);
  });

  document.querySelectorAll('.unit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const unit = btn.dataset.unit;
      if (unit === state.unit) return;
      state.unit = unit;
      document.querySelectorAll('.unit-btn').forEach((b) => {
        const active = b.dataset.unit === unit;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderAll();
    });
  });

  el.chartTabs.addEventListener('click', (event) => {
    const btn = event.target.closest('.seg-btn');
    if (!btn) return;
    const type = btn.dataset.chart;
    if (type === state.chartType) return;
    state.chartType = type;
    el.chartTabs.querySelectorAll('.seg-btn').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    renderChart();
  });

  el.rangeToggle.addEventListener('click', (event) => {
    const btn = event.target.closest('.range-btn');
    if (!btn) return;
    const hours = Number(btn.dataset.hours);
    if (hours === state.chartHours) return;
    state.chartHours = hours;
    el.rangeToggle.querySelectorAll('.range-btn').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    renderChart();
  });

  el.refreshBtn.addEventListener('click', () => {
    fetchDistrictWeather(state.district);
  });
}

function init() {
  cacheDom();
  bindEvents();
  updateRomeClock();
  setInterval(updateRomeClock, 30000);
  fetchDistrictWeather(state.district);
}

document.addEventListener('DOMContentLoaded', init);
