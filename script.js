const apiKey = "050b8dfaea734719a3252722251309";

async function getWeather(city) {
  const res = await fetch(
    `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${city}&days=5`
  );
  const data = await res.json();

  updateUI(data);
}

function updateUI(data) {
  document.getElementById("city").innerText = data.location.name;

  // Time
  const now = new Date(data.location.localtime);
  document.getElementById("time").innerText =
    now.getHours() + ":" + now.getMinutes();

  document.getElementById("date").innerText = now.toDateString();

  // Weather
  document.getElementById("temp").innerText =
    data.current.temp_c + "°C";

  document.getElementById("feelsLike").innerText =
    "Feels like " + data.current.feelslike_c + "°C";

  document.getElementById("condition").innerText =
    data.current.condition.text;

  document.getElementById("icon").src =
    "https:" + data.current.condition.icon;

  document.getElementById("humidity").innerText =
    data.current.humidity + "%";

  document.getElementById("wind").innerText =
    data.current.wind_kph + " km/h";

  document.getElementById("pressure").innerText =
    data.current.pressure_mb + " hPa";

  document.getElementById("uv").innerText =
    data.current.uv;

  // 5-Day Forecast
  let dailyHTML = "";
  data.forecast.forecastday.forEach(day => {
    dailyHTML += `
      <div>
        <p>${day.date}</p>
        <img src="https:${day.day.condition.icon}">
        <p>${day.day.avgtemp_c}°C</p>
      </div>
    `;
  });
  document.getElementById("daily").innerHTML = dailyHTML;

  // Hourly Forecast
  let hourlyHTML = "";
  data.forecast.forecastday[0].hour.slice(0, 6).forEach(hour => {
    hourlyHTML += `
      <div>
        <p>${hour.time.split(" ")[1]}</p>
        <img src="https:${hour.condition.icon}">
        <p>${hour.temp_c}°C</p>
      </div>
    `;
  });
  document.getElementById("hourly").innerHTML = hourlyHTML;
}

// Search
document.getElementById("cityInput").addEventListener("keypress", e => {
  if (e.key === "Enter") {
    getWeather(e.target.value);
  }
});

// Location
function getLocationWeather() {
  navigator.geolocation.getCurrentPosition(pos => {
    const lat = pos.coords.latitude;
    const lon = pos.coords.longitude;
    getWeather(`${lat},${lon}`);
  });
}