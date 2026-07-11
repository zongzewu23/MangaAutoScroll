console.log("popup.js is running...");

// 1. Восстанавливаем настройки при открытии popup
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
        if (tabs.length === 0) {
            console.error("No active tabs found.");
            return;
        }
        chrome.tabs.sendMessage(tabs[0].id, { action: "start" }, (response) => {
            if (chrome.runtime.lastError) {
                console.warn("Script injection failed: ", chrome.runtime.lastError.message);
            }
        });
    });
});

document.getElementById('stop').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        chrome.tabs.sendMessage(tabs[0].id, { action: "stop" });
    });
});

document.getElementById('speedControl').addEventListener('input', (event) => {
    const speed = parseInt(event.target.value, 10);

    chrome.storage.local.set({ scrollSpeed: speed });

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        chrome.tabs.sendMessage(tabs[0].id, { action: "setSpeed", speed: speed });
    });
});

const keepSpeedCheckbox = document.getElementById('keepSpeed');
if (keepSpeedCheckbox) {
    keepSpeedCheckbox.addEventListener('change', (event) => {
        const isChecked = event.target.checked;

        // Сохраняем состояние чекбокса в память
        chrome.storage.local.set({ keepSpeed: isChecked });

        // Отправляем сообщение напрямую (исправлена ошибка с sendMessageToActiveTab)
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            chrome.tabs.sendMessage(tabs[0].id, {
                action: "setKeepSpeed",
                value: isChecked
            });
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