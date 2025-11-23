// Constants
const MODES = {
    pomodoro: { time: 25, color: '#ff6b6b' },
    shortBreak: { time: 5, color: '#4ecdc4' },
    longBreak: { time: 15, color: '#45b7d1' }
};

// State
let currentState = {
    mode: 'pomodoro',
    timeLeft: 25 * 60,
    isActive: false,
    totalTime: 25 * 60,
    timerId: null
};

// DOM Elements
const timeDisplay = document.getElementById('time-display');
const toggleBtn = document.getElementById('toggle-btn');
const resetBtn = document.getElementById('reset-btn');
const modeBtns = document.querySelectorAll('.mode-btn');
const progressCircle = document.querySelector('.progress-ring__circle');
const settingsBtn = document.getElementById('settings-btn');
const settingsModal = document.getElementById('settings-modal');
const closeModalBtn = document.getElementById('close-modal');
const saveSettingsBtn = document.getElementById('save-settings');
const inputs = {
    pomodoro: document.getElementById('pomodoro-time'),
    shortBreak: document.getElementById('short-break-time'),
    longBreak: document.getElementById('long-break-time'),
    autoStart: document.getElementById('auto-start')
};

// Audio
// Audio
const beepPlayer = {
    audioContext: null,
    intervalId: null,

    init() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
    },

    playBeep() {
        this.init();
        // Resume context if suspended (browser policy)
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }

        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.type = 'sine';
        osc.frequency.value = 880; // A5

        // Fade in/out to avoid clicking
        const now = this.audioContext.currentTime;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.3, now + 0.05);
        gain.gain.linearRampToValueAtTime(0, now + 0.5);

        osc.start(now);
        osc.stop(now + 0.5);
    },

    startAlarm() {
        this.stopAlarm(); // Clear any existing
        let count = 0;
        this.playBeep(); // First one immediately
        count++;

        this.intervalId = setInterval(() => {
            if (count >= 30) {
                this.stopAlarm();
                return;
            }
            this.playBeep();
            count++;
        }, 1000);
    },

    stopAlarm() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    },

    prepare() {
        this.init();
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }
};

// Initialization
function init() {
    updateDisplay();
    setupEventListeners();
    setupCircle();
}

function setupCircle() {
    const radius = progressCircle.r.baseVal.value;
    const circumference = radius * 2 * Math.PI;

    progressCircle.style.strokeDasharray = `${circumference} ${circumference}`;
    progressCircle.style.strokeDashoffset = 0;
}

function setProgress(percent) {
    const radius = progressCircle.r.baseVal.value;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (percent / 100) * circumference;
    progressCircle.style.strokeDashoffset = offset;
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function updateDisplay() {
    timeDisplay.textContent = formatTime(currentState.timeLeft);
    document.title = `${formatTime(currentState.timeLeft)} - Focus Flow`;

    const percent = (currentState.timeLeft / currentState.totalTime) * 100;
    setProgress(percent);
}

function switchMode(mode) {
    beepPlayer.stopAlarm();
    // Update State
    currentState.mode = mode;
    currentState.totalTime = MODES[mode].time * 60;
    currentState.timeLeft = currentState.totalTime;
    currentState.isActive = false;

    if (currentState.timerId) clearInterval(currentState.timerId);

    // Update UI
    modeBtns.forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.mode === mode) btn.classList.add('active');
    });

    toggleBtn.textContent = 'Start';

    // Update Theme Colors
    const color = MODES[mode].color;
    document.documentElement.style.setProperty('--accent-pomodoro', color);
    progressCircle.style.stroke = color;

    updateDisplay();
}

function toggleTimer() {
    beepPlayer.stopAlarm();
    if (currentState.isActive) {
        // Pause
        clearInterval(currentState.timerId);
        currentState.isActive = false;
        toggleBtn.textContent = 'Start';
    } else {
        // Start
        beepPlayer.prepare();
        currentState.isActive = true;
        toggleBtn.textContent = 'Pause';
        currentState.timerId = setInterval(() => {
            currentState.timeLeft--;
            updateDisplay();

            if (currentState.timeLeft <= 0) {
                completeTimer();
            }
        }, 1000);
    }
}

function completeTimer() {
    clearInterval(currentState.timerId);
    currentState.isActive = false;
    toggleBtn.textContent = 'Start';
    beepPlayer.startAlarm();

    // Auto-switch logic could go here
    if (inputs.autoStart.checked) {
        // Simple auto-switch logic for demonstration
        if (currentState.mode === 'pomodoro') {
            switchMode('shortBreak');
            toggleTimer();
        } else {
            switchMode('pomodoro');
            toggleTimer();
        }
    }
}

function resetTimer() {
    beepPlayer.stopAlarm();
    clearInterval(currentState.timerId);
    currentState.isActive = false;
    currentState.timeLeft = currentState.totalTime;
    toggleBtn.textContent = 'Start';
    updateDisplay();
}

function saveSettings() {
    MODES.pomodoro.time = parseInt(inputs.pomodoro.value);
    MODES.shortBreak.time = parseInt(inputs.shortBreak.value);
    MODES.longBreak.time = parseInt(inputs.longBreak.value);

    // Refresh current mode
    switchMode(currentState.mode);
    closeModal();
}

// Modal Functions
function openModal() {
    settingsModal.classList.remove('hidden');
}

function closeModal() {
    settingsModal.classList.add('hidden');
}

// Event Listeners
function setupEventListeners() {
    toggleBtn.addEventListener('click', toggleTimer);
    resetBtn.addEventListener('click', resetTimer);

    modeBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            switchMode(e.target.dataset.mode);
        });
    });

    settingsBtn.addEventListener('click', openModal);
    closeModalBtn.addEventListener('click', closeModal);
    saveSettingsBtn.addEventListener('click', saveSettings);

    // Close modal on outside click
    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) closeModal();
    });
}

// Start
init();
