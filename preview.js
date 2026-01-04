let imageDataUrls = [];
let currentIndex = 0;

// Get image data from storage
async function loadPreview() {
    const params = new URLSearchParams(window.location.search);
    const storageKey = params.get('key');

    if (storageKey) {
        const result = await chrome.storage.local.get([storageKey, storageKey + '_count']);
        const data = result[storageKey];

        // Handle both single image and array of images
        if (Array.isArray(data)) {
            imageDataUrls = data;
        } else if (data) {
            imageDataUrls = [data];
        }

        // Clean up storage
        await chrome.storage.local.remove([storageKey, storageKey + '_count']);
    }

    if (imageDataUrls.length === 0) {
        document.getElementById('loading').textContent = 'No screenshot found';
        return;
    }

    // Update UI for multiple images
    if (imageDataUrls.length > 1) {
        document.getElementById('pageIndicator').textContent = `1 / ${imageDataUrls.length}`;
        document.getElementById('pageIndicator').style.display = 'block';
        document.getElementById('prevBtn').style.display = 'block';
        document.getElementById('nextBtn').style.display = 'block';
        document.getElementById('saveAllBtn').style.display = 'block';
    }

    loadImage(0);
}

function loadImage(index) {
    currentIndex = index;
    const img = document.getElementById('previewImage');

    img.onload = () => {
        document.getElementById('dimensions').textContent =
            `${img.naturalWidth} × ${img.naturalHeight}`;
        document.getElementById('loading').style.display = 'none';
        document.getElementById('previewWrapper').style.display = 'block';

        if (imageDataUrls.length > 1) {
            document.getElementById('pageIndicator').textContent = `${index + 1} / ${imageDataUrls.length}`;
        }
    };
    img.src = imageDataUrls[index];
}

// Navigation
document.getElementById('prevBtn').addEventListener('click', () => {
    if (currentIndex > 0) {
        loadImage(currentIndex - 1);
    }
});

document.getElementById('nextBtn').addEventListener('click', () => {
    if (currentIndex < imageDataUrls.length - 1) {
        loadImage(currentIndex + 1);
    }
});

// Convert image to specified format using canvas
async function convertToFormat(dataUrl, format) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);

            if (format === 'png') {
                resolve(canvas.toDataURL('image/png'));
            } else {
                resolve(canvas.toDataURL('image/jpeg', 0.92));
            }
        };
        img.src = dataUrl;
    });
}

// Save as JPG
document.getElementById('saveJpgBtn').addEventListener('click', async () => {
    if (imageDataUrls.length === 0) return;

    const suffix = imageDataUrls.length > 1 ? `_part${currentIndex + 1}` : '';
    const filename = `screenshot_${new Date().toISOString().replace(/[:.]/g, '-')}${suffix}.jpg`;
    const link = document.createElement('a');
    link.href = imageDataUrls[currentIndex]; // Already JPEG
    link.download = filename;
    link.click();
});

// Save as PNG (convert from JPEG)
document.getElementById('savePngBtn').addEventListener('click', async () => {
    if (imageDataUrls.length === 0) return;

    const suffix = imageDataUrls.length > 1 ? `_part${currentIndex + 1}` : '';
    const filename = `screenshot_${new Date().toISOString().replace(/[:.]/g, '-')}${suffix}.png`;

    // Convert to PNG
    const pngDataUrl = await convertToFormat(imageDataUrls[currentIndex], 'png');

    const link = document.createElement('a');
    link.href = pngDataUrl;
    link.download = filename;
    link.click();
});

// Save all images as PNG
document.getElementById('saveAllBtn')?.addEventListener('click', async () => {
    for (let i = 0; i < imageDataUrls.length; i++) {
        const suffix = imageDataUrls.length > 1 ? `_part${i + 1}` : '';
        const filename = `screenshot_${new Date().toISOString().replace(/[:.]/g, '-')}${suffix}.png`;
        const pngDataUrl = await convertToFormat(imageDataUrls[i], 'png');
        const link = document.createElement('a');
        link.href = pngDataUrl;
        link.download = filename;
        link.click();
        await new Promise(r => setTimeout(r, 200));
    }
});

// Copy current image to clipboard
document.getElementById('copyBtn').addEventListener('click', async () => {
    if (imageDataUrls.length === 0) return;

    try {
        const response = await fetch(imageDataUrls[currentIndex]);
        const blob = await response.blob();
        await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob })
        ]);

        const btn = document.getElementById('copyBtn');
        btn.textContent = 'Copied!';
        setTimeout(() => btn.textContent = 'Copy', 1500);
    } catch (err) {
        console.error('Failed to copy:', err);
    }
});

loadPreview();
