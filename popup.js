document.addEventListener('DOMContentLoaded', () => {
  const captureBtn = document.getElementById('captureBtn');
  const progress = document.getElementById('progress');
  const progressFill = document.getElementById('progressFill');
  const progressText = document.getElementById('progressText');
  const status = document.getElementById('status');

  captureBtn.addEventListener('click', async () => {
    captureBtn.disabled = true;
    progress.classList.remove('hidden');
    status.textContent = '';
    status.classList.remove('error');
    progressFill.style.width = '0%';

    try {
      // Get current tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab) {
        throw new Error('Nie można znaleźć aktywnej karty');
      }

      // Check if we can capture this tab
      if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
        throw new Error('Nie można przechwycić stron systemowych Chrome');
      }

      // Send message to background script to start capture
      chrome.runtime.sendMessage({ 
        action: 'captureFullPage', 
        tabId: tab.id 
      });

    } catch (error) {
      status.textContent = error.message;
      status.classList.add('error');
      captureBtn.disabled = false;
      progress.classList.add('hidden');
    }
  });

  // Listen for progress updates from background script
  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === 'captureProgress') {
      progressFill.style.width = `${message.progress}%`;
      progressText.textContent = message.text || 'Przechwytywanie...';
    } else if (message.action === 'captureComplete') {
      progressFill.style.width = '100%';
      progressText.textContent = 'Gotowe!';
      status.textContent = '✓ Screenshot zapisany!';
      setTimeout(() => {
        captureBtn.disabled = false;
        progress.classList.add('hidden');
      }, 1500);
    } else if (message.action === 'captureError') {
      status.textContent = message.error;
      status.classList.add('error');
      captureBtn.disabled = false;
      progress.classList.add('hidden');
    }
  });
});
