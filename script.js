// Elements
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const message = document.getElementById("message");
const current = document.getElementById("current");
const cityName = document.getElementById("cityName");
const temp = document.getElementById("temp");
const description = document.getElementById("description");
const wind = document.getElementById("wind");
const forecast = document.getElementById("forecast");
const forecastTitle = document.getElementById("forecastTitle");

// Weather codes from Open-Meteo -> emoji + text
function getWeatherText(code) {
  if (code === 0) return "☀️ Clear sky";
  if (code <= 3) return "⛅ Cloudy";
  if (code <= 48) return "🌫️ Fog";
  if (code <= 67) return "🌧️ Rain";
  if (code <= 77) return "❄️ Snow";
  if (code <= 82) return "🌦️ Rain showers";
  if (code <= 86) return "🌨️ Snow showers";
  return "⛈️ Thunderstorm";
}

function hideWeather() {
  current.style.display = "none";
  forecastTitle.style.display = "none";
  forecast.innerHTML = "";
}

// Step 1: get coordinates of the city (Geocoding API)
async function getCoordinates(city) {
  const lang = /[а-яА-ЯёЁ]/.test(city) ? "ru" : "en";
  const url =
    "https://geocoding-api.open-meteo.com/v1/search?name=" +
    encodeURIComponent(city) +
    "&count=1&language=" +
    lang;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Geocoding request failed");
  }

  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    return null;
  }
  return data.results[0];
}

// Step 2: get weather by coordinates (Forecast API)
async function getWeather(lat, lon) {
  const url =
    "https://api.open-meteo.com/v1/forecast?latitude=" +
    lat +
    "&longitude=" +
    lon +
    "&current_weather=true" +
    "&daily=temperature_2m_max,temperature_2m_min,weathercode" +
    "&timezone=auto";
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Forecast request failed");
  }
  return response.json();
}

// Show data on the page
function showWeather(place, data) {
  const cur = data.current_weather;
  cityName.textContent = place.country ? place.name + ", " + place.country : place.name;
  temp.textContent = Math.round(cur.temperature) + " °C";
  description.textContent = getWeatherText(cur.weathercode);
  wind.textContent = "Wind: " + Math.round(cur.windspeed) + " km/h";
  current.style.display = "block";

  forecast.innerHTML = "";
  for (let i = 1; i <= 5; i++) {
    const maxTemp = Math.round(data.daily.temperature_2m_max[i]);
    const minTemp = Math.round(data.daily.temperature_2m_min[i]);
    const day = document.createElement("div");
    day.className = "day";
    day.innerHTML =
      "<b>" + data.daily.time[i].slice(5) + "</b><br>" +
      maxTemp + "° / " + minTemp + "°<br>" +
      getWeatherText(data.daily.weathercode[i]);
    forecast.appendChild(day);
  }
  forecastTitle.style.display = "block";
}

// Main function
async function search() {
  const city = cityInput.value.trim();
  message.textContent = "";

  if (city === "") {
    hideWeather();
    message.textContent = "Please enter a city name";
    return;
  }

  try {
    message.textContent = "Loading...";
    const place = await getCoordinates(city);

    if (place === null) {
      hideWeather();
      message.textContent = "City not found";
      return;
    }

    const data = await getWeather(place.latitude, place.longitude);
    showWeather(place, data);
    message.textContent = "";
  } catch (error) {
    hideWeather();
    message.textContent = "Error loading data. Check your internet.";
  }
}

searchBtn.addEventListener("click", search);
cityInput.addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    search();
  }
});