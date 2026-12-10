const $ = (s) => document.querySelector(s);
const WEATHER = {
  0: ["Ясно", "☀️"], 1: ["Преимущ. ясно", "🌤️"], 2: ["Облачно", "⛅"], 3: ["Пасмурно", "☁️"],
  45: ["Туман", "🌫️"], 48: ["Изморозь", "🌫️"], 51: ["Морось", "🌦️"], 61: ["Лёгкий дождь", "🌦️"],
  63: ["Дождь", "🌧️"], 65: ["Ливень", "🌧️"], 71: ["Снег", "🌨️"], 73: ["Снегопад", "❄️"],
  80: ["Ливневый дождь", "🌧️"], 95: ["Гроза", "⛈️"]
};
function getWeatherInfo(code) {
  return WEATHER[code] || (code <= 3 ? ["Облачно", "⛅"] : code <= 67 ? ["Дождь", "🌧️"] : code <= 86 ? ["Снег", "❄️"] : ["Гроза", "⛈️"]);
}
function getAdvice(t, code, w) {
  const cloth =
    t < 0 ? "🧥 Тёплый пуховик, шапка и перчатки" :
    t < 10 ? "🧥 Тёплая куртка или пальто" :
    t < 18 ? "🧶 Лёгкая куртка, худи или свитер" :
    t < 25 ? "👕 Футболка и лёгкие брюки" : "🩳 Лёгкая летняя одежда, пейте больше воды";
  const rain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95
    ? "☔ Обязательно возьмите зонт!" : "🌂 Зонт сегодня не понадобится";
  return `${cloth}. ${rain}${w >= 25 ? ". 💨 Сильный ветер — пригодится ветровка." : "."}`;
}
async function fetchCity(query) {
  const lang = /[а-яА-ЯёЁ]/.test(query) ? "ru" : "en";
  const geo = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=${lang}`)).json();
  const p = geo?.results?.[0];
  if (!p) throw new Error("Город не найден");
  const w = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`)).json();
  return {
    name: p.name,
    label: `${p.name}${p.country ? ", " + p.country : ""}`,
    lat: p.latitude,
    lon: p.longitude,
    lang,
    tz: w.timezone ?? p.timezone ?? "—",
    cur: w.current,
    daily: w.daily
  };
}
async function loadWeather(city) {
  try {
    $("#loader").classList.remove("hidden");
    $("#error").classList.add("hidden");
    const info = await fetchCity(city);
    const t = Math.round(info.cur.temperature_2m);
    const w = Math.round(info.cur.wind_speed_10m);
    const [text, emoji] = getWeatherInfo(info.cur.weather_code);
    $("#cityName").textContent = info.label;
    $("#temperature").textContent = `${t}°C`;
    $("#weatherBadge").textContent = `${emoji} ${text}`;
    $("#wind").textContent = `${w} км/ч`;
    $("#humidity").textContent = `${info.cur.relative_humidity_2m}%`;
    $("#timezone").textContent = info.tz;
    $("#advice").textContent = getAdvice(t, info.cur.weather_code, w);
    $("#cmpCity1").value = info.name;
    $("#photoBox").classList.add("hidden");
    fetch(`https://${info.lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(info.name)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.thumbnail?.source) {
          $("#cityImage").src = d.thumbnail.source;
          $("#photoLabel").textContent = info.label;
          $("#photoBox").classList.remove("hidden");
        }
      });
    $("#forecast").innerHTML = [0, 1, 2, 3, 4].map((i) => {
      const [, em] = getWeatherInfo(info.daily.weather_code[i]);
      return `<div class="day-card"><span>${info.daily.time[i].slice(5)}</span><div class="em">${em}</div><b>${Math.round(info.daily.temperature_2m_max[i])}°</b> / ${Math.round(info.daily.temperature_2m_min[i])}°</div>`;
    }).join("");
    $("#dashboard").classList.remove("hidden");
  } catch (e) {
    $("#error").textContent = e.message || "Ошибка загрузки";
    $("#error").classList.remove("hidden");
  } finally {
    $("#loader").classList.add("hidden");
  }
}
async function compareCities() {
  const c1 = $("#cmpCity1").value.trim();
  const c2 = $("#cmpCity2").value.trim();
  $("#cmpError").classList.add("hidden");
  $("#cmpResult").classList.add("hidden");
  if (!c1 || !c2) {
    $("#cmpError").textContent = "Введите оба города для сравнения";
    $("#cmpError").classList.remove("hidden");
    return;
  }
  try {
    const [a, b] = await Promise.all([fetchCity(c1), fetchCity(c2)]);
    if (a.label.toLowerCase() === b.label.toLowerCase() || (Math.abs(a.lat - b.lat) < 0.05 && Math.abs(a.lon - b.lon) < 0.05)) {
      $("#cmpError").textContent = "Выберите два разных города";
      $("#cmpError").classList.remove("hidden");
      return;
    }
    const ta = Math.round(a.cur.temperature_2m);
    const tb = Math.round(b.cur.temperature_2m);
    const box = (x, t) => {
      const [txt, em] = getWeatherInfo(x.cur.weather_code);
      return `<div class="cmp-box"><strong>${x.label}</strong><div class="cmp-t">${t}°C</div><div>${em} ${txt}</div><div>Ветер: ${Math.round(x.cur.wind_speed_10m)} км/ч</div></div>`;
    };
    const diff = ta - tb;
    const summary = diff === 0 ? `Температура одинаковая (${ta}°C)` : diff > 0 ? `В городе ${a.name} теплее на ${diff}°C` : `В городе ${b.name} теплее на ${Math.abs(diff)}°C`;
    $("#cmpResult").innerHTML = `<div class="cmp-cards">${box(a, ta)}${box(b, tb)}</div><div class="cmp-summary">${summary}</div>`;
    $("#cmpResult").classList.remove("hidden");
  } catch (e) {
    $("#cmpError").textContent = e.message || "Ошибка сравнения";
    $("#cmpError").classList.remove("hidden");
  }
}
$("#searchBtn").onclick = () => {
  const q = $("#cityInput").value.trim();
  if (q) loadWeather(q);
};
$("#cityInput").onkeydown = (e) => { if (e.key === "Enter") $("#searchBtn").click(); };
$("#swapBtn").onclick = () => [$("#cmpCity1").value, $("#cmpCity2").value] = [$("#cmpCity2").value, $("#cmpCity1").value];
$("#compareBtn").onclick = compareCities;
$("#cmpCity2").onkeydown = (e) => { if (e.key === "Enter") compareCities(); };
loadWeather("Бишкек");