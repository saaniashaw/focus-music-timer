const timerDisplay = document.getElementById('timer');
const sessionTime = document.getElementById('sessionTime');
const startButton = document.getElementById('startButton');
const pauseButton = document.getElementById('pauseButton');
const resetButton = document.getElementById('resetButton');
const music = document.getElementById('focusMusic');
const progressBar = document.getElementById('progress-bar');
const statusMessage = document.getElementById('statusMessage');
const themeButton = document.getElementById('themeButton');
const customTime = document.getElementById('customTime');
const applyTime = document.getElementById('applyTime');
const historyList = document.getElementById('historyList');
const clearHistory = document.getElementById('clearHistory');
const sessionsCompleted = document.getElementById('sessionsCompleted');
const totalFocusTime = document.getElementById('totalFocusTime');

function getSelectedTime() {
    return Number(sessionTime.value) * 60;
}

let timeLeft = getSelectedTime();
let timer;
let timerStarted = false;
let totalTime = getSelectedTime();
let customTimeApplied = false;
let sessionHistory = [];
let stats = {
    sessionsCompleted: 0,
    totalFocusTime: 0
};

function updateTimer() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    timerDisplay.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function startTimer() {

    if(timer) return;

    timer = setInterval(() => {

        if (timeLeft > 0) {
            timeLeft--;
            updateTimer();
            updateProgressBar();
        } else {
            clearInterval(timer);
            timer = null;
            timerStarted = false;
            customTimeApplied = false;

            music.pause();
            music.currentTime = 0;
            statusMessage.textContent = 'Focus session completed!';

            sessionHistory.push(`${Math.floor(totalTime / 60)} min`);
            renderHistory();

            stats.sessionsCompleted++;
            stats.totalFocusTime += Math.floor(totalTime / 60);
            updateStats();

            localStorage.setItem('stats', JSON.stringify(stats));

            localStorage.setItem('sessionHistory', JSON.stringify(sessionHistory)); 
        }
    }, 1000);
}

function updateProgressBar() {
    const percentage = (timeLeft / totalTime) * 100;

    progressBar.style.width = `${percentage}%`;
}

function updateThemeButton() {
    if(document.body.classList.contains('light-theme')) {
        themeButton.textContent = 'Dark Mode';
    } else {
        themeButton.textContent = 'Light Mode';
    }
}

function loadSavedSession() {
    const savedSession = localStorage.getItem('selectedSession');

    if(savedSession) {
        sessionTime.value = savedSession;
        timeLeft = Number(savedSession) * 60;
        updateTimer();
    }
}

function loadTheme() {
    const savedTheme = localStorage.getItem('theme');

    if(savedTheme === 'light') {
        document.body.classList.add('light-theme');
    }
    updateThemeButton();
}

function renderHistory() {
    historyList.innerHTML = '';
    sessionHistory.forEach(session => {
        const li = document.createElement('li');
        li.textContent = session;
        historyList.appendChild(li);
    });
}

function loadHistory() {
    const savedHistory = localStorage.getItem('sessionHistory');

    if(savedHistory) {
        sessionHistory = JSON.parse(savedHistory);
        renderHistory();
    }
}

clearHistory.addEventListener('click',() => {
    sessionHistory = [];
    localStorage.removeItem('sessionHistory');
    renderHistory();
});

function updateStats() {
    sessionsCompleted.textContent = `Sessions Completed: ${stats.sessionsCompleted}`;
    totalFocusTime.textContent = `Total Focus Time: ${stats.totalFocusTime} min`;
}

function loadStats() {
    const savedStats = localStorage.getItem('stats');

    if(savedStats) {
        stats = JSON.parse(savedStats);
        updateStats();
    }
}

startButton.addEventListener('click', () => {
    statusMessage.textContent = '';

    if (!timerStarted) {
        if (!customTimeApplied) {
            timeLeft = getSelectedTime();
            totalTime = timeLeft;
        }
        
        updateTimer();
        timerStarted = true;
    }
    startTimer();
    music.play();
});

pauseButton.addEventListener('click', () => {
    clearInterval(timer);
    timer = null;
    music.pause();
});

resetButton.addEventListener('click', () => {
    clearInterval(timer);
    timer = null;
    timerStarted = false;
    timeLeft = getSelectedTime();
    updateTimer();
    music.pause();
    music.currentTime = 0;
    progressBar.style.width = '100%';
    customTimeApplied = false;
});

sessionTime.addEventListener('change', () => {
    localStorage.setItem(
        'selectedSession',
        sessionTime.value
    );

    if (!timerStarted) {
        timeLeft = getSelectedTime();
        updateTimer();
        progressBar.style.width = '100%';
    }
});

themeButton.addEventListener('click', () => {
    document.body.classList.toggle('light-theme');

    const isLightTheme = document.body.classList.contains('light-theme');
    
    localStorage.setItem('theme', isLightTheme ? 'light' : 'dark');

    updateThemeButton();
});

applyTime.addEventListener('click', () => {

    if (timerStarted) {
        alert('Please reset the current session first');
        return;
    }

    const minutes = Number(customTime.value);

    if (minutes <= 0) {
        alert('Please enter a valid number of minutes');
        return;
    }
    
    timeLeft = minutes * 60;
    totalTime = timeLeft;
    customTimeApplied = true;

    updateTimer();
    updateProgressBar();
});

loadSavedSession();
loadTheme();
loadHistory();
loadStats();