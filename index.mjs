import express from "express";
import { getName } from "country-list";

const app = express();
const PORT = process.env.PORT || 3007;

app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

const weatherCodes = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  71: "Slight snow",
  73: "Moderate snow",
  75: "Heavy snow",
  80: "Rain showers",
  81: "Heavy rain showers",
  82: "Violent rain showers",
  95: "Thunderstorm"
};

app.get("/", (req, res) => {
  res.render("home", { title: "Orbital Sentinel Lite" });
});

app.get("/search", (req, res) => {
  res.render("search", { title: "Search" });
});

app.get("/about", (req, res) => {
  res.render("about", { title: "About" });
});

app.get("/home", (req, res) => {
  res.redirect("/");
});

app.get("/report", async (req, res) => {
  const place = req.query.place?.trim();

  if (!place) {
    return res.render("report", {
      title: "Report",
      error: "Enter a location name first.",
      report: null
    });
  }

  try {
    const geoUrl =
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place)}&count=1&language=en&format=json`;

    const geoResponse = await fetch(geoUrl);

    if (!geoResponse.ok) {
      throw new Error("Geocoding service unavailable.");
    }

    const geoData = await geoResponse.json();

    if (!geoData.results || geoData.results.length === 0) {
      return res.render("report", {
        title: "Report",
        error: `No results found for "${place}".`,
        report: null
      });
    }

    const location = geoData.results[0];

    const weatherUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,wind_speed_10m,weather_code&timezone=auto`;

    const weatherResponse = await fetch(weatherUrl);

    if (!weatherResponse.ok) {
      throw new Error("Weather service unavailable.");
    }

    const weatherData = await weatherResponse.json();

    if (!weatherData.current) {
      throw new Error("Weather data is incomplete.");
    }

    const countryName =
      getName(location.country_code) ||
      location.country ||
      "Unknown";

    const report = {
      name: location.name,
      admin1: location.admin1 || "N/A",
      country: countryName,
      countryCode: location.country_code || "N/A",
      latitude: Number(location.latitude).toFixed(4),
      longitude: Number(location.longitude).toFixed(4),
      timezone: weatherData.timezone || "Unknown",
      localTime: weatherData.current?.time || "Unavailable",
      temperature: weatherData.current?.temperature_2m ?? "N/A",
      windSpeed: weatherData.current?.wind_speed_10m ?? "N/A",
      weatherCode: weatherData.current?.weather_code ?? -1,
      weatherText: weatherCodes[weatherData.current?.weather_code] || "Unknown",
      rawLatitude: Number(location.latitude),
      rawLongitude: Number(location.longitude)
    };

    res.render("report", {
      title: `Report: ${report.name}`,
      error: null,
      report
    });
  } catch (err) {
    console.error(err);
    res.render("report", {
      title: "Report",
      error: "Data request failed. Please try again.",
      report: null
    });
  }
});

app.use((req, res) => {
  res.status(404).render("report", {
    title: "Not Found",
    error: "Page not found.",
    report: null
  });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});