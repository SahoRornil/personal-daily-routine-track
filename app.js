// Data Models
let notes = JSON.parse(localStorage.getItem('dashboard_notes')) || [{ id: Date.now().toString(), title: 'Note 1', content: '' }];
let currentNoteId = notes[0]?.id;

let todos = JSON.parse(localStorage.getItem('dashboard_todos')) || {}; // { "YYYY-MM-DD": [{id, text, completed}] }

let currentDate = new Date(); // Current viewed month

// --- Notes Logic ---
const notesSelect = document.getElementById('notes-select');
const addNoteBtn = document.getElementById('add-note-btn');
const deleteNoteBtn = document.getElementById('delete-note-btn');
const noteContent = document.getElementById('note-content');

function saveNotes() {
    localStorage.setItem('dashboard_notes', JSON.stringify(notes));
}

function renderNotesSelect() {
    notesSelect.innerHTML = '';
    notes.forEach((note, index) => {
        const option = document.createElement('option');
        option.value = note.id;
        option.textContent = note.title;
        if (note.id === currentNoteId) option.selected = true;
        notesSelect.appendChild(option);
    });
    
    const currentNote = notes.find(n => n.id === currentNoteId);
    if (currentNote) {
        noteContent.value = currentNote.content;
    } else {
        noteContent.value = '';
    }
}

notesSelect.addEventListener('change', (e) => {
    currentNoteId = e.target.value;
    renderNotesSelect();
});

addNoteBtn.addEventListener('click', () => {
    const newId = Date.now().toString();
    notes.push({ id: newId, title: `Note ${notes.length + 1}`, content: '' });
    currentNoteId = newId;
    saveNotes();
    renderNotesSelect();
});

deleteNoteBtn.addEventListener('click', () => {
    if (notes.length <= 1) return; // keep at least one
    notes = notes.filter(n => n.id !== currentNoteId);
    currentNoteId = notes[0].id;
    saveNotes();
    renderNotesSelect();
});

noteContent.addEventListener('input', (e) => {
    const currentNote = notes.find(n => n.id === currentNoteId);
    if (currentNote) {
        currentNote.content = e.target.value;
        // Optionally update title based on first line
        const firstLine = e.target.value.split('\n')[0].substring(0, 15);
        if (firstLine.trim()) {
            currentNote.title = firstLine;
            // update select without full re-render
            const option = notesSelect.querySelector(`option[value="${currentNoteId}"]`);
            if (option) option.textContent = currentNote.title;
        }
        saveNotes();
    }
});

// --- Weather Logic ---
const weatherIcon = document.getElementById('weather-icon');
const currentTemp = document.getElementById('current-temp');
const weatherDesc = document.getElementById('weather-desc');
const precipProb = document.getElementById('precip-prob');
const forecastContainer = document.getElementById('weather-forecast');

function getWeatherIcon(code) {
    // Open-Meteo WMO codes mapping
    if (code === 0) return '☀️'; // clear
    if (code >= 1 && code <= 3) return '⛅'; // partly cloudy
    if (code >= 45 && code <= 48) return '🌫️'; // fog
    if (code >= 51 && code <= 67) return '🌧️'; // rain
    if (code >= 71 && code <= 77) return '❄️'; // snow
    if (code >= 80 && code <= 82) return '🌦️'; // showers
    if (code >= 95 && code <= 99) return '⛈️'; // thunderstorm
    return '🌤️';
}

function getWeatherDesc(code) {
    if (code === 0) return 'Clear';
    if (code >= 1 && code <= 3) return 'Cloudy';
    if (code >= 45 && code <= 48) return 'Foggy';
    if (code >= 51 && code <= 67) return 'Rainy';
    if (code >= 71 && code <= 77) return 'Snowy';
    if (code >= 80 && code <= 82) return 'Showers';
    if (code >= 95 && code <= 99) return 'Storm';
    return 'Unknown';
}

async function fetchWeather(lat, lon) {
    try {
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`);
        const data = await res.json();
        
        // Current
        const current = data.current;
        weatherIcon.textContent = getWeatherIcon(current.weather_code);
        currentTemp.textContent = `${Math.round(current.temperature_2m)}°C`;
        weatherDesc.textContent = getWeatherDesc(current.weather_code);
        precipProb.textContent = `Precip: ${current.precipitation_probability || 0}%`;

        // Forecast (next 3 days)
        forecastContainer.innerHTML = '';
        for (let i = 1; i <= 3; i++) {
            const dateStr = data.daily.time[i];
            const maxT = Math.round(data.daily.temperature_2m_max[i]);
            const minT = Math.round(data.daily.temperature_2m_min[i]);
            const code = data.daily.weather_code[i];
            
            const dateObj = new Date(dateStr);
            const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
            
            const el = document.createElement('div');
            el.className = 'forecast-item';
            el.innerHTML = `
                <div>${dayName}</div>
                <div class="icon">${getWeatherIcon(code)}</div>
                <div>${minT}° - ${maxT}°</div>
            `;
            forecastContainer.appendChild(el);
        }
    } catch (e) {
        weatherDesc.textContent = "Weather unavailable";
    }
}

function initWeather() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude),
            () => fetchWeather(39.9042, 116.4074) // Default to Beijing
        );
    } else {
        fetchWeather(39.9042, 116.4074);
    }
}

// --- Calendar & To-do Logic ---
const monthDisplay = document.getElementById('current-month-display');
const calendarGrid = document.getElementById('calendar-grid');

function saveTodos() {
    localStorage.setItem('dashboard_todos', JSON.stringify(todos));
}

function renderCalendar() {
    calendarGrid.innerHTML = '';
    
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    monthDisplay.textContent = new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    const firstDay = new Date(year, month, 1).getDay(); // 0 (Sun) to 6 (Sat)
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const prevMonthDays = new Date(year, month, 0).getDate();
    
    // Total cells = Math.ceil((firstDay + daysInMonth) / 7) * 7
    const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;
    
    for (let i = 0; i < totalCells; i++) {
        const cell = document.createElement('div');
        cell.className = 'calendar-cell';
        
        let cellDate;
        let isCurrentMonth = false;
        
        if (i < firstDay) {
            // Previous month
            const day = prevMonthDays - firstDay + i + 1;
            cell.classList.add('other-month');
            cell.innerHTML = `<div class="cell-date">${day}</div>`;
        } else if (i >= firstDay && i < firstDay + daysInMonth) {
            // Current month
            const day = i - firstDay + 1;
            isCurrentMonth = true;
            // Pad with zero for consistency: YYYY-MM-DD
            const mStr = String(month + 1).padStart(2, '0');
            const dStr = String(day).padStart(2, '0');
            const dateKey = `${year}-${mStr}-${dStr}`;
            
            cell.innerHTML = `
                <div class="cell-date">${day}</div>
                <input type="text" class="todo-input" placeholder="Add to-do + Enter" data-date="${dateKey}">
                <div class="todo-list" id="todo-list-${dateKey}"></div>
            `;
            
            // Add event listeners after cell is appended
            setTimeout(() => {
                const input = cell.querySelector('.todo-input');
                input.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter' && input.value.trim()) {
                        addTodo(dateKey, input.value.trim());
                        input.value = '';
                    }
                });
                renderTodos(dateKey);
            }, 0);
            
        } else {
            // Next month
            const day = i - (firstDay + daysInMonth) + 1;
            cell.classList.add('other-month');
            cell.innerHTML = `<div class="cell-date">${day}</div>`;
        }
        
        calendarGrid.appendChild(cell);
    }
}

function addTodo(dateKey, text) {
    if (!todos[dateKey]) todos[dateKey] = [];
    todos[dateKey].push({ id: Date.now().toString(), text, completed: false });
    saveTodos();
    renderTodos(dateKey);
}

function toggleTodo(dateKey, id) {
    const list = todos[dateKey];
    const item = list.find(t => t.id === id);
    if (item) {
        item.completed = !item.completed;
        saveTodos();
        renderTodos(dateKey);
    }
}

function deleteTodo(dateKey, id) {
    todos[dateKey] = todos[dateKey].filter(t => t.id !== id);
    saveTodos();
    renderTodos(dateKey);
}

function renderTodos(dateKey) {
    const listContainer = document.getElementById(`todo-list-${dateKey}`);
    if (!listContainer) return;
    
    listContainer.innerHTML = '';
    const list = todos[dateKey] || [];
    
    // Sort: uncompleted first, completed last
    const sortedList = [...list].sort((a, b) => a.completed === b.completed ? 0 : a.completed ? 1 : -1);
    
    sortedList.forEach(todo => {
        const item = document.createElement('div');
        item.className = `todo-item ${todo.completed ? 'completed' : ''}`;
        
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = todo.completed;
        cb.addEventListener('change', () => toggleTodo(dateKey, todo.id));
        
        const span = document.createElement('span');
        span.textContent = todo.text;
        
        const delBtn = document.createElement('button');
        delBtn.className = 'delete-todo-btn';
        delBtn.innerHTML = '×';
        delBtn.addEventListener('click', () => deleteTodo(dateKey, todo.id));
        
        item.appendChild(cb);
        item.appendChild(span);
        item.appendChild(delBtn);
        
        listContainer.appendChild(item);
    });
}

document.getElementById('prev-month').addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar();
});

document.getElementById('next-month').addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar();
});

document.getElementById('today-btn').addEventListener('click', () => {
    currentDate = new Date();
    renderCalendar();
});

// Initialization
renderNotesSelect();
initWeather();
renderCalendar();
