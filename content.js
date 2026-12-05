(() => {
if (window.__mangaAutoScrollInitialized) return;
window.__mangaAutoScrollInitialized = true;

const DEFAULT_SPEED = 2;
let scrollSpeed = DEFAULT_SPEED;
let keepSpeed = true;
let isScrolling = false;
let animationFrameId;
let isListening = false; // Whether to listen to keyboard events
let savedPosition = null; // Save the marked position
let keyPressCount = 0; // Record the number of key presses
let lastToastTime = 0; // Record the last toast display time
let currentToast = null;

chrome.storage.local.get(['scrollSpeed', 'keepSpeed'], (result) => {
    if (result.scrollSpeed !== undefined) scrollSpeed = result.scrollSpeed;
    if (result.keepSpeed !== undefined) keepSpeed = result.keepSpeed;
});

function showToast(message) {
    if (currentToast) currentToast.remove();

    let toast = document.createElement("div");
    Object.assign(toast.style, {
        position: "fixed", top: "10px", right: "10px",
        background: "rgba(0,0,0,0.85)", color: "white",
        padding: "10px 15px", borderRadius: "5px",
        zIndex: "999999", display: "flex", alignItems: "center",
        fontSize: "14px", boxShadow: "0px 4px 6px rgba(0,0,0,0.3)"
    });

    let icon = document.createElement("img");
    icon.src = chrome.runtime.getURL("icons/icon.png");
    Object.assign(icon.style, { width: "18px", height: "18px", marginRight: "8px" });

    let text = document.createElement("span");
    text.innerText = message;

    toast.append(icon, text);
    document.body.appendChild(toast);
    currentToast = toast;

    setTimeout(() => {
        if (currentToast === toast) {
            toast.remove();
            currentToast = null;
        }
    }, 2000);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.action) {
        case "start":
            startScrolling();
            enableKeyListener();
            break;
        case "stop":
            stopScrolling();
            disableKeyListener();
            break;
        case "setSpeed":
            scrollSpeed = message.speed;
            break;
        case "setKeepSpeed":
            keepSpeed = message.value;
            break;
        case "keyControl":
            if (isListening) handleKeyControl(message.key, message.ctrlKey);
            break;
    }
    sendResponse({ ok: true });
});

function scrollStep() {
    if (isScrolling) {
        window.scrollBy(0, scrollSpeed);
        animationFrameId = requestAnimationFrame(scrollStep);
    }
}

function startScrolling() {
    if (!isScrolling) {
        isScrolling = true;
        animationFrameId = requestAnimationFrame(scrollStep);
    }
}

function stopScrolling() {
    isScrolling = false;
    cancelAnimationFrame(animationFrameId);
}

function resetSpeedIfNeeded() {
    if (!keepSpeed) {
        scrollSpeed = DEFAULT_SPEED;
        chrome.storage.local.set({ scrollSpeed: scrollSpeed });
    }
}

// Enable keyboard event listener
function enableKeyListener() {
    if (!isListening) {
        isListening = true;
        document.addEventListener('keydown', keyControl);
    }
}

// Disable keyboard event listener
function disableKeyListener() {
    if (isListening) {
        isListening = false;
        document.removeEventListener('keydown', keyControl);
    }
}

function handleSpeedChange(delta) {
    if (!isScrolling) startScrolling();

    scrollSpeed += delta;

    if (scrollSpeed === 0) {
        scrollSpeed += delta;
    }

    chrome.storage.local.set({ scrollSpeed: scrollSpeed });

    keyPressCount++;

    let currentTime = Date.now();
    if (keyPressCount >= 10 || (currentTime - lastToastTime > 5000)) {
        let direction = delta > 0 ? 'Speeding Up >>>' : 'Speeding Down <<<';
        showToast(`${direction} (${scrollSpeed}px/s)`);
        keyPressCount = 0;
        lastToastTime = currentTime;
    }
}

// Handle keyboard input
function keyControl(event) {
    handleKeyControl(event.key, event.ctrlKey, () => event.preventDefault());
}

function handleKeyControl(key, ctrlKey, preventDefault = () => {}) {
    if (key === ' ') {
        preventDefault();
        if (isScrolling) {
            stopScrolling();
            showToast("Stopped Scrolling");
        } else {
            resetSpeedIfNeeded();
            startScrolling();
            showToast("Resumed Scrolling");
        }
    } else if (key === 'ArrowDown') { // ↓ Increase speed
        preventDefault();
        handleSpeedChange(2);
    } else if (key === 'ArrowUp') { // ↑ Decrease speed
        preventDefault();
        handleSpeedChange(-2);
    } else if (ctrlKey && key.toLowerCase() === 'm') { // Ctrl + M to mark reading position
        let scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (scrollHeight > 0) {
            savedPosition = window.scrollY;
            stopScrolling();
            let percent = ((savedPosition / scrollHeight) * 100).toFixed(1);
            showToast(`Marked this position at: ${percent}%`);
        } else {
            showToast("Cannot mark position (Page too short)");
        }
    } else if (ctrlKey && key.toLowerCase() === 'b') { // Ctrl + B to return to the marked position
        if (savedPosition !== null) {
            stopScrolling();
            resetSpeedIfNeeded();
            window.scrollTo({ top: savedPosition, behavior: "smooth" });
            showToast("Returned to the marked position");
        } else {
            showToast("No reading position marked!");
        }
    }
}
})();
