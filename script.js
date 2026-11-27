const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const locationBtn = document.getElementById("location-btn");
const errorMsg = document.getElementById("error-msg");

const cityNameEl = document.getElementById("city-name");
const currentDateEl = document.getElementById("current-date");
const weatherBadgeEl = document.getElementById("weather-badge");
const weatherIconEl = document.getElementById("weather-icon");
const temperatureEl = document.getElementById("temperature");
const humidityEl = document.getElementById("humidity");
const windSpeedEl = document.getElementById("wind-speed");
const conditionTextEl = document.getElementById("condition-text");
const forecastGridEl = document.getElementById("forecast-grid");

// Map Open-Meteo WMO weather codes to theme ('sunny', 'cloudy', 'rainy'), label, and icon
function interpretWeatherCode(code) {
  if (code === 0 || code === 1) {
    return { theme: "sunny", label: "Sunny", icon: "☀️" };
  }
  if (code === 2 || code === 3 || code === 45 || code === 48) {
    return { theme: "cloudy", label: "Cloudy", icon: "☁️" };
  }
  // Drizzle, Rain, Showers, Thunderstorm, or Snow/Sleet codes
  return { theme: "rainy", label: "Rainy", icon: "🌧️" };
}

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.classList.remove("hidden");
}

function clearError() {
  errorMsg.textContent = "";
  errorMsg.classList.add("hidden");
}

// Fetch coordinates for a city name using Open-Meteo Geocoding API
async function fetchCityCoordinates(city) {
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    city
  )}&count=1&language=en&format=json`;

  const response = await fetch(geoUrl);
  if (!response.ok) throw new Error("Unable to reach geocoding service.");

  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    throw new Error(`City "${city}" not found. Please check the spelling and try again.`);
  }

  const place = data.results[0];
  return {
    name: `${place.name}${place.country ? ", " + place.country : ""}`,
    latitude: place.latitude,
    longitude: place.longitude,
  };
}

// Fetch current weather + 3-day forecast from Open-Meteo Weather API
async function fetchWeather(latitude, longitude, displayLocationName) {
  clearError();

  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4`;

  const response = await fetch(weatherUrl);
  if (!response.ok) throw new Error("Failed to fetch weather data.");

  const data = await response.json();
  updateDashboard(data, displayLocationName);
}

// Update DOM and switch CSS background class
function updateDashboard(data, locationName) {
  const current = data.current;
  const weatherInfo = interpretWeatherCode(current.weather_code);

  // Switch body class ('sunny', 'cloudy', or 'rainy') to change the CSS picture
  document.body.className = weatherInfo.theme;

  // Format current date
  const now = new Date();
  currentDateEl.textContent = now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  // Update main weather card
  cityNameEl.textContent = locationName;
  weatherBadgeEl.textContent = weatherInfo.label;
  weatherIconEl.textContent = weatherInfo.icon;
  temperatureEl.textContent = Math.round(current.temperature_2m);
  humidityEl.textContent = `${current.relative_humidity_2m}%`;
  windSpeedEl.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  conditionTextEl.textContent = weatherInfo.label;

  // Render next 3 days forecast (indices 1, 2, 3)
  forecastGridEl.innerHTML = "";
  for (let i = 1; i <= 3; i++) {
    const dateStr = data.daily.time[i];
    const dayName = new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    const maxTemp = Math.round(data.daily.temperature_2m_max[i]);
    const minTemp = Math.round(data.daily.temperature_2m_min[i]);
    const dayWeather = interpretWeatherCode(data.daily.weather_code[i]);

    const card = document.createElement("div");
    card.className = "forecast-card";
    card.innerHTML = `
      <div class="forecast-day">${dayName}</div>
      <div class="forecast-icon">${dayWeather.icon}</div>
      <div class="forecast-condition">${dayWeather.label}</div>
      <div class="forecast-temps">${maxTemp}° / ${minTemp}°C</div>
    `;
    forecastGridEl.appendChild(card);
  }
}

// Search handler
async function handleSearch() {
  const city = cityInput.value.trim();
  if (!city) {
    showError("Please enter a city name first.");
    return;
  }

  try {
    const coords = await fetchCityCoordinates(city);
    await fetchWeather(coords.latitude, coords.longitude, coords.name);
  } catch (err) {
    showError(err.message);
  }
}

// Current location handler (Bonus)
function handleCurrentLocation() {
  if (!navigator.geolocation) {
    showError("Geolocation is not supported by your browser.");
    return;
  }

  clearError();
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        await fetchWeather(latitude, longitude, "Your Current Location");
      } catch (err) {
        showError("Unable to retrieve weather for your location.");
      }
    },
    () => {
      showError("Location permission denied. Please search for a city manually.");
    }
  );
}

// Event Listeners
searchBtn.addEventListener("click", handleSearch);
cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleSearch();
});
locationBtn.addEventListener("click", handleCurrentLocation);

// Load default city on startup
(async function init() {
  try {
    const defaultCity = await fetchCityCoordinates("Bengaluru");
    await fetchWeather(defaultCity.latitude, defaultCity.longitude, defaultCity.name);
  } catch (err) {
    showError("Could not load initial weather data.");
  }
})();