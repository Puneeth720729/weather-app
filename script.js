// script.js

const searchBtn = document.getElementById("searchbtn");
const geoLocationBtn = document.getElementById("geoLocationBtn");
const cityInput = document.getElementById("cityInput");
const weatherResult = document.getElementById("weatherResult");
const unitToggleBtn = document.getElementById("unitToggleBtn");
const themeToggleBtn = document.getElementById("themeToggleBtn");
const forecastContainer = document.getElementById("forecastContainer");
const forecastHeader = document.getElementById("forecastHeader");
const autocompleteResults = document.getElementById("autocompleteResults");

// 🚨 IMPORTANT: Replace with your actual OpenWeatherMap API key
const apiKey = "e10f351767c0da7c409e05fc5bee48fe";

// State management
let currentWeatherData = null;
let currentUnit = 'metric';
let currentCity = '';
let currentAutocomplete = [];
let activeItemIndex = -1; // NEW: Index for keyboard navigation

// --- ADVISORY MESSAGES (Unchanged) ---
const advisoryMessages = {
    Thunderstorm: {
        safety: "🛑 DANGER: Severe thunderstorms are active. Seek indoor shelter immediately. Avoid water and metal objects.",
        activity: "Cancel outdoor plans. Perfect time for indoor hobbies or a movie. Stay updated on severe weather alerts."
    },
    Extreme: {
        safety: "🛑 EXTREME: Conditions are hazardous (e.g., extreme heat/cold). Avoid all non-essential travel.",
        activity: "Stay hydrated/warm indoors. Check on neighbors and vulnerable persons."
    },
    Snow: {
        safety: "⚠️ CAUTION: Icy conditions possible. Drive slowly and ensure tires have good tread. Dress warmly.",
        activity: "Excellent day for skiing, snowboarding, or building a snowman! Just remember to layer up."
    },
    Rain: {
        safety: "⚠️ CAUTION: Wet roads and reduced visibility. Drive with headlights on. Be aware of standing water.",
        activity: "Good for indoor activities, but a jog or walk with proper rain gear can still be refreshing."
    },
    Mist: {
        safety: "⚠️ CAUTION: Visibility is low. Drive carefully and use fog lights. Watch your steps outside.",
        activity: "A cool day for a short walk, but visibility makes hiking or biking risky."
    },
    Clear: {
        safety: "✅ SAFE: Conditions are generally safe. Remember sunscreen and hydration during peak sun hours.",
        activity: "Ideal for any outdoor activity: hiking, picnics, cycling, or spending the day at the park."
    },
    Clouds: {
        safety: "✅ SAFE: Mild conditions. Low sun exposure risk, but still safe for all outdoor activities.",
        activity: "Perfect conditions for a long walk, running, or outdoor sports without worrying about sunburn."
    }
};
function debounce(func, delay) {
    let timer;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => func.apply(this, args), delay);
    };
}

// --- EVENT LISTENERS ---
searchBtn.addEventListener("click", () => {
    currentCity = cityInput.value.trim();
    getWeatherByCity(currentCity, currentUnit);
});

// MODIFIED: 'Enter' key now uses the active autocomplete item if one is selected.
cityInput.addEventListener("keypress", (e) => {
    if (e.key === 'Enter') {
        e.preventDefault(); // Stop default form submission
        
        if (activeItemIndex > -1 && currentAutocomplete.length > activeItemIndex) {
            // Select the highlighted item
            selectAutocompleteItem(activeItemIndex);
        } else {
            // Otherwise, search the typed text
            autocompleteResults.innerHTML = ''; 
            currentCity = cityInput.value.trim();
            getWeatherByCity(currentCity, currentUnit);
        }
    }
});

cityInput.addEventListener('input', debounce(handleAutocomplete, 300));
cityInput.addEventListener('keydown', handleKeyNavigation); // NEW: Keyboard listener

unitToggleBtn.addEventListener("click", toggleUnit);
geoLocationBtn.addEventListener("click", getWeatherByLocation);
themeToggleBtn.addEventListener("click", toggleTheme);

// Add a global click listener to close suggestions when clicking outside
document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-box')) {
        autocompleteResults.innerHTML = '';
        activeItemIndex = -1;
    }
});

// --- KEYBOARD NAVIGATION LOGIC (FIX 2) ---
function handleKeyNavigation(e) {
    const items = autocompleteResults.querySelectorAll('.autocomplete-item');
    if (items.length === 0) return;

    if (e.key === 'ArrowDown') {
        e.preventDefault(); // Prevent cursor from moving down in the input
        activeItemIndex = (activeItemIndex < items.length - 1) ? activeItemIndex + 1 : 0;
        updateActiveItem(items);
    } else if (e.key === 'ArrowUp') {
        e.preventDefault(); // Prevent cursor from moving up in the input
        activeItemIndex = (activeItemIndex > 0) ? activeItemIndex - 1 : items.length - 1;
        updateActiveItem(items);
    }
}

function updateActiveItem(items) {
    items.forEach((item, index) => {
        item.classList.remove('active');
        if (index === activeItemIndex) {
            item.classList.add('active');
            // Scroll the active item into view
            item.scrollIntoView({ block: 'nearest' });
        }
    });
}

function selectAutocompleteItem(index) {
    const itemData = currentAutocomplete[index];
    const name = `${itemData.name}${itemData.state ? ', ' + itemData.state : ''}, ${itemData.country}`;
    
    cityInput.value = name;
    autocompleteResults.innerHTML = '';
    activeItemIndex = -1;

    // Use the exact city name for the main search
    currentCity = itemData.name;
    getWeatherByCity(currentCity, currentUnit);
}


// --- AUTOCOMPLETE LOGIC (MODIFIED for FIX 1) ---

async function handleAutocomplete() {
    const query = cityInput.value.trim();
    activeItemIndex = -1; // Reset active index on new input

    if (query.length < 3) {
        autocompleteResults.innerHTML = '';
        return;
    }

    const geoUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${query}&limit=10&appid=${apiKey}`;
    
    try {
        const response = await fetch(geoUrl);
        let data = await response.json();

        // FIX 1: Filter out irrelevant/non-city suggestions
        data = data.filter(item => {
            // Filter based on presence of key identifying fields
            return item.country && (item.name.toLowerCase().includes(query.toLowerCase()) || item.local_names);
        });

        currentAutocomplete = data;
        displayAutocomplete(data);
    } catch (error) {
        console.error("Autocomplete fetch error:", error);
    }
}

function displayAutocomplete(data) {
    autocompleteResults.innerHTML = '';
    
    if (data.length === 0) return;

    data.forEach((item, index) => {
        const name = `${item.name}${item.state ? ', ' + item.state : ''}, ${item.country}`;
        const div = document.createElement('div');
        div.classList.add('autocomplete-item');
        div.textContent = name;
        div.setAttribute('data-index', index);
        
        div.addEventListener('click', () => {
            selectAutocompleteItem(index); // Use new selection function
        });
        
        // Handle mouseover for keyboard/mouse integration
        div.addEventListener('mouseover', () => {
            activeItemIndex = index;
            updateActiveItem(autocompleteResults.querySelectorAll('.autocomplete-item'));
        });

        autocompleteResults.appendChild(div);
    });
}

// --- MAIN FETCHING, ADVISORY, UTILITY FUNCTIONS (Unchanged from last version) ---

async function getWeatherByCity(city, units) {
    if (city === "") {
        displayError("Please enter a city name.", false);
        return;
    }
    
    weatherResult.innerHTML = "<p>Loading...</p>";
    clearForecast();
    autocompleteResults.innerHTML = ''; 

    const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=${units}`;
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${apiKey}&units=${units}`;

    try {
        const [currentResponse, forecastResponse] = await Promise.all([
            fetch(currentUrl),
            fetch(forecastUrl)
        ]);
        
        const currentData = await currentResponse.json();
        const forecastData = await forecastResponse.json();

        if (currentData.cod !== 200 || forecastData.cod !== '200') {
            displayError(`City "${city}" not found. Try again.`, false);
            return;
        }

        currentWeatherData = currentData;
        currentUnit = units;
        
        displayWeather(currentData, units);
        displayForecast(forecastData, units);
        setDynamicBackground(currentData.weather[0].main);

    } catch (error) {
        displayError("An error occurred while fetching data.", true);
    }
}


function getWeatherByLocation() {
    weatherResult.innerHTML = "<p>Getting your location...</p>";
    clearForecast();
    
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            
            weatherResult.innerHTML = "<p>Loading weather...</p>";

            const currentUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=${currentUnit}`;
            const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=${currentUnit}`;
            
            try {
                const [currentResponse, forecastResponse] = await Promise.all([
                    fetch(currentUrl),
                    fetch(forecastUrl)
                ]);

                const currentData = await currentResponse.json();
                const forecastData = await forecastResponse.json();
                
                if (currentData.cod !== 200) {
                    displayError("Could not retrieve weather for your location.", false);
                    return;
                }

                cityInput.value = currentData.name;
                currentCity = currentData.name;

                currentWeatherData = currentData;
                displayWeather(currentData, currentUnit);
                displayForecast(forecastData, currentUnit);
                setDynamicBackground(currentData.weather[0].main);

            } catch (error) {
                displayError("Error fetching location weather data.", true);
            }

        }, (error) => {
            displayError(`Geolocation failed: ${error.message}. Please allow location access.`, false);
        });
    } else {
        displayError("Geolocation is not supported by your browser.", false);
    }
}


function displayAdvisory(weatherCondition, temp, wind, humidity, units) {
    let panel = document.getElementById('advisoryPanel');
    if (!panel) {
        panel = document.createElement('div');
        panel.id = 'advisoryPanel';
        weatherResult.parentElement.insertBefore(panel, weatherResult.nextSibling);
    }
    
    let mainCondition = weatherCondition;
    if (mainCondition === 'Drizzle') mainCondition = 'Rain';
    if (mainCondition === 'Atmosphere' || mainCondition === 'Mist' || mainCondition === 'Haze') mainCondition = 'Mist';
    if (mainCondition === 'Tornado' || mainCondition === 'Squall') mainCondition = 'Extreme';
    if (mainCondition === 'Clear' && ((units === 'metric' && temp > 35) || (units === 'imperial' && temp > 95))) mainCondition = 'Extreme'; 

    const advisory = advisoryMessages[mainCondition] || advisoryMessages.Clouds; 

    let refinedActivity = advisory.activity;
    
    const tempLimit = units === 'metric' ? 30 : 86; 
    const windLimit = units === 'metric' ? 15 : 33; 

    if (mainCondition === 'Clear' || mainCondition === 'Clouds') {
        if (temp > tempLimit && humidity > 70) {
            refinedActivity = "High heat and humidity make strenuous activity difficult. Stick to swimming or shade-based activities.";
        } else if (temp < 5 && units === 'metric' || temp < 40 && units === 'imperial') {
            refinedActivity = "It's quite cold! Layer up for outdoor activities or opt for warm indoor hobbies.";
        }
    }
    
    if (wind > windLimit) {
        refinedActivity += " Note: High winds are present; avoid tall structures or boating.";
    }

    panel.innerHTML = `
        <p><strong>Safety Advisory:</strong> ${advisory.safety}</p>
        <p><strong>Activity Suggestion:</strong> ${refinedActivity}</p>
    `;
}

function toggleTheme() {
    const body = document.body;
    const isDark = body.classList.contains('dark-theme');
    
    if (isDark) {
        body.classList.remove('dark-theme');
        body.classList.add('light-theme');
        themeToggleBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-moon"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
    } else {
        body.classList.remove('light-theme');
        body.classList.add('dark-theme');
        themeToggleBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-sun"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
    }
}

function setDynamicBackground(weatherCondition) {
    const condition = weatherCondition.toLowerCase().replace(/ /g, '-');
    
    document.body.classList.remove('clear-sky', 'clouds', 'mist', 'haze', 'rain', 'drizzle', 'thunderstorm', 'snow'); 
    
    let cssClass = '';
    if (condition.includes('clear')) {
        cssClass = 'clear-sky';
    } else if (condition.includes('cloud') || condition.includes('overcast')) {
        cssClass = 'clouds';
    } else if (condition.includes('rain') || condition.includes('drizzle')) {
        cssClass = 'rain';
    } else if (condition.includes('thunderstorm')) {
        cssClass = 'thunderstorm';
    } else if (condition.includes('snow')) {
        cssClass = 'snow';
    } else if (condition.includes('mist') || condition.includes('haze') || condition.includes('fog') || condition.includes('atmosphere')) {
        cssClass = 'mist';
    }

    if (cssClass) {
        document.body.classList.add(cssClass);
    }
}

function toggleUnit() {
    if (!currentWeatherData) {
        alert("Please search for a city first!");
        return;
    }

    const newUnit = currentUnit === 'metric' ? 'imperial' : 'metric';
    
    unitToggleBtn.textContent = newUnit === 'metric' ? 'Switch to °F' : 'Switch to °C';
    unitToggleBtn.setAttribute('data-unit', newUnit);
    
    getWeatherByCity(currentCity, newUnit);
}

function displayWeather(data, units) {
    const unitSymbol = units === 'metric' ? '°C' : '°F';
    const windUnit = units === 'metric' ? 'm/s' : 'mph';
    
    const { name, sys, main, weather, wind } = data;
    const description = weather[0].description.charAt(0).toUpperCase() + weather[0].description.slice(1);
    const { icon, main: weatherMain } = weather[0];
    
    displayAdvisory(weatherMain, main.temp, wind.speed, main.humidity, units);
    
    weatherResult.innerHTML = `
        <h2>${name}, ${sys.country}</h2>
        <img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="${description}" />
        <p><strong>${description}</strong></p>
        <p>🌡️ Temperature: ${Math.round(main.temp)}${unitSymbol}</p>
        <p>😌 Feels Like: ${Math.round(main.feels_like)}${unitSymbol}</p>
        <p>💧 Humidity: ${main.humidity}%</p>
        <p>💨 Wind Speed: ${wind.speed} ${windUnit}</p>
    `;
}

function displayForecast(data, units) {
    const unitSymbol = units === 'metric' ? '°C' : '°F';
    const forecastList = data.list;
    const uniqueDays = [];
    const forecastHTML = [];

    for (let i = 0; i < forecastList.length; i++) {
        const entry = forecastList[i];
        const date = new Date(entry.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        
        if (date.getDay() !== new Date().getDay() && !uniqueDays.includes(dayName)) {
            uniqueDays.push(dayName);
            
            const maxTemp = Math.round(entry.main.temp_max);
            const minTemp = Math.round(entry.main.temp_min);
            const icon = entry.weather[0].icon;

            forecastHTML.push(`
                <div class="forecast-card">
                    <p><strong>${dayName}</strong></p>
                    <img src="https://openweathermap.org/img/wn/${icon}.png" alt="Weather Icon"/>
                    <p>${maxTemp}${unitSymbol}</p>
                    <p class="forecast-temp-min">${minTemp}${unitSymbol}</p>
                </div>
            `);
            if (uniqueDays.length >= 5) break;
        }
    }

    forecastContainer.innerHTML = forecastHTML.join('');
    forecastHeader.style.display = 'block';
}

function clearForecast() {
    forecastContainer.innerHTML = '';
    forecastHeader.style.display = 'none';
    const advisoryPanel = document.getElementById('advisoryPanel');
    if (advisoryPanel) advisoryPanel.remove();
}

function displayError(message, isConsoleError) {
    weatherResult.innerHTML = `<p style='color: #e74c3c; font-weight: bold;'>Error: ${message}</p>`;
    clearForecast();
    document.body.classList.remove('clear-sky', 'clouds', 'mist', 'haze', 'rain', 'drizzle', 'thunderstorm', 'snow'); 
    currentWeatherData = null;
    if (isConsoleError) console.error("Fetch error:", message);
}