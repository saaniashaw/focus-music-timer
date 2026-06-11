const timerDisplay = document.getElementById('timer');
const sessionTime = document.getElementById('sessionTime');
const startButton = document.getElementById('startButton');
const pauseButton = document.getElementById('pauseButton');
const resetButton = document.getElementById('resetButton');
const music = document.getElementById('focusMusic');
const progressBar = document.getElementById('progress-bar');

function getSelectedTime() {
    return Number(sessionTime.value) * 60;
}

let timeLeft = getSelectedTime();
let timer;
let timerStarted = false;
let totalTime = getSelectedTime();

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

            music.pause();
            music.currentTime = 0;

            alert('Focus session completed!');
        }
    }, 1000);
}

function updateProgressBar() {
    const percentage = (timeLeft / totalTime) * 100;

    progressBar.style.width = `${percentage}%`;
}

startButton.addEventListener('click', () => {
    if (!timerStarted) {
        timeLeft = getSelectedTime();
        totalTime = timeLeft;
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
});

sessionTime.addEventListener('change', () => {
    if (!timerStarted) {
        timeLeft = getSelectedTime();
        updateTimer();
        progressBar.style.width = '100%';
    }
});

updateTimer();