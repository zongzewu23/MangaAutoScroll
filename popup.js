console.log("popup.js is running...");

document.addEventListener("DOMContentLoaded", () => {
    chrome.storage.local.get(['scrollSpeed', 'keepSpeed'], (result) => {
        if (result.scrollSpeed !== undefined) {
            document.getElementById('speedControl').value = result.scrollSpeed;
        }
        if (result.keepSpeed !== undefined) {
            document.getElementById('keepSpeed').checked = result.keepSpeed;
        }
    });
});

document.getElementById('start').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tabId = tabs[0]?.id;
        if (tabId === undefined) {
            console.error("No active tabs found.");
            return;
        }

        chrome.scripting.executeScript({
            target: { tabId },
            files: ["content.js"]
        }, () => {
            if (chrome.runtime.lastError) {
                console.error("Script injection failed:", chrome.runtime.lastError.message);
                return;
            }

            chrome.tabs.sendMessage(tabId, { action: "start" }, () => {
                if (chrome.runtime.lastError) {
                    console.error("Could not start scrolling:", chrome.runtime.lastError.message);
                }
            });
        });
    });
});

function sendMessageToActiveTab(message) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tabId = tabs[0]?.id;
        if (tabId === undefined) return;

        chrome.tabs.sendMessage(tabId, message, () => {
            if (chrome.runtime.lastError) {
                console.debug("No Manga Auto Scroll content script is active in this tab yet.");
            }
        });
    });
}

document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const isSpeedControl = event.target === document.getElementById('speedControl');
    const isArrowKey = event.key === 'ArrowDown' || event.key === 'ArrowUp';
    const isScrollShortcut = event.key === ' ' || (isArrowKey && !isSpeedControl);
    const isPositionShortcut = event.ctrlKey && (key === 'm' || key === 'b');

    if (!isScrollShortcut && !isPositionShortcut) return;

    event.preventDefault();
    event.stopPropagation();
    sendMessageToActiveTab({
        action: "keyControl",
        key: event.key,
        ctrlKey: event.ctrlKey
    });
}, true);

document.getElementById('stop').addEventListener('click', () => {
    sendMessageToActiveTab({ action: "stop" });
});

document.getElementById('speedControl').addEventListener('input', (event) => {
    const speed = parseInt(event.target.value, 10);

    chrome.storage.local.set({ scrollSpeed: speed });

    sendMessageToActiveTab({ action: "setSpeed", speed: speed });
});

const keepSpeedCheckbox = document.getElementById('keepSpeed');
if (keepSpeedCheckbox) {
    keepSpeedCheckbox.addEventListener('change', (event) => {
        const isChecked = event.target.checked;

        chrome.storage.local.set({ keepSpeed: isChecked });

        sendMessageToActiveTab({
            action: "setKeepSpeed",
            value: isChecked
        });
    });
}

function startScrolling() {
    if (!window.isScrolling) {
        window.isScrolling = true;
        window.scrollSpeed = window.scrollSpeed || 2;
        window.scrollInterval = setInterval(() => {
            window.scrollBy(0, window.scrollSpeed);
        }, 16);
    }
}

function stopScrolling() {
    window.isScrolling = false;
    clearInterval(window.scrollInterval);
}

function updateScrollSpeed(speed) {
    window.scrollSpeed = speed;
}
