chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'sv-fetch') {
        fetch(message.url, {
            headers: {
                'Accept': 'text/javascript, application/javascript, */*; q=0.01',
                'X-Requested-With': 'XMLHttpRequest'
            }
        })
        .then(response => response.text())
        .then(text => sendResponse({ text }))
        .catch(error => sendResponse({ error: error.message }));
        return true;
    }
});
