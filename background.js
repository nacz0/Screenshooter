// Background service worker for screenshot capture coordination

let captureState = {
    isCapturing: false,
    tabId: null,
    screenshots: [],
    pageInfo: null
};

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'captureFullPage') {
        captureFullPage(message.tabId);
    }
});

async function captureFullPage(tabId) {
    if (captureState.isCapturing) {
        sendProgressToPopup('captureError', { error: 'Przechwytywanie już trwa' });
        return;
    }

    captureState = {
        isCapturing: true,
        tabId: tabId,
        screenshots: [],
        pageInfo: null
    };

    try {
        // Inject content script
        await chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: ['content.js']
        });

        // Get page dimensions
        const [dimResult] = await chrome.scripting.executeScript({
            target: { tabId: tabId },
            func: getPageDimensions
        });

        captureState.pageInfo = dimResult.result;
        console.log('Page info:', captureState.pageInfo);

        let { scrollHeight, clientHeight, scrollWidth, clientWidth, devicePixelRatio } = captureState.pageInfo || {};

        // Default devicePixelRatio if missing
        devicePixelRatio = devicePixelRatio || 1;

        // Validate dimensions
        if (!scrollHeight || !clientHeight || scrollHeight <= 0 || clientHeight <= 0) {
            throw new Error(`Invalid page dimensions: ${scrollWidth}x${scrollHeight}, clientHeight: ${clientHeight}`);
        }

        // Calculate number of captures needed
        const totalScrolls = Math.ceil(scrollHeight / clientHeight);
        console.log(`Dimensions: ${scrollWidth}x${scrollHeight}, clientHeight: ${clientHeight}, totalScrolls: ${totalScrolls}, dpr: ${devicePixelRatio}`);

        sendProgressToPopup('captureProgress', {
            progress: 5,
            text: `${scrollWidth}x${scrollHeight}px`
        });

        // Scroll to top first
        await chrome.scripting.executeScript({
            target: { tabId: tabId },
            func: scrollToPosition,
            args: [0]
        });

        // Hide scrollbars BEFORE any captures
        await chrome.scripting.executeScript({
            target: { tabId: tabId },
            func: () => window.__screenshooterUtils?.hideScrollbars()
        });

        await delay(100);

        // Capture screenshots while scrolling
        for (let i = 0; i < totalScrolls; i++) {
            const scrollY = i * clientHeight;
            const isLastCapture = i === totalScrolls - 1;
            const isFirstCapture = i === 0;

            // Scroll to position
            await chrome.scripting.executeScript({
                target: { tabId: tabId },
                func: scrollToPosition,
                args: [scrollY]
            });

            // Wait for content to render - shorter delay for speed
            await delay(200);

            // Capture visible area (JPEG is faster to encode than PNG)
            const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: 'jpeg', quality: 92 });

            // After first capture, hide fixed/sticky elements to prevent duplication
            if (isFirstCapture && totalScrolls > 1) {
                await chrome.scripting.executeScript({
                    target: { tabId: tabId },
                    func: () => window.__screenshooterUtils?.hideFixedElements()
                });
            }

            // Get actual scroll position (might differ from requested)
            const [posResult] = await chrome.scripting.executeScript({
                target: { tabId: tabId },
                func: getCurrentScrollPosition
            });

            captureState.screenshots.push({
                dataUrl: dataUrl,
                scrollY: posResult.result.scrollY,
                isLast: isLastCapture
            });

            const progress = 10 + Math.round((i / totalScrolls) * 70);
            sendProgressToPopup('captureProgress', {
                progress: progress,
                text: `Przechwytywanie ${i + 1}/${totalScrolls}...`
            });
        }

        // Restore fixed elements
        await chrome.scripting.executeScript({
            target: { tabId: tabId },
            func: () => window.__screenshooterUtils?.restoreFixedElements()
        });

        // Scroll back to top
        await chrome.scripting.executeScript({
            target: { tabId: tabId },
            func: scrollToPosition,
            args: [0]
        });

        sendProgressToPopup('captureProgress', {
            progress: 85,
            text: 'Stitching...'
        });

        // Stitch images together (may return array if split)
        const result = await stitchImages(captureState.screenshots, captureState.pageInfo);
        const images = Array.isArray(result) ? result : [result];

        sendProgressToPopup('captureProgress', {
            progress: 95,
            text: 'Opening preview...'
        });

        // Store images in chrome.storage.local and open preview page
        const storageKey = 'screenshot_' + Date.now();
        await chrome.storage.local.set({
            [storageKey]: images,
            [storageKey + '_count']: images.length
        });

        // Open preview page
        await chrome.tabs.create({
            url: chrome.runtime.getURL(`preview.html?key=${storageKey}`)
        });

        sendProgressToPopup('captureComplete', {});

    } catch (error) {
        console.error('Capture error:', error);
        sendProgressToPopup('captureError', { error: error.message || 'Błąd podczas przechwytywania' });
    } finally {
        captureState.isCapturing = false;
        captureState.screenshots = [];
    }
}

// Function to be injected - get page dimensions
function getPageDimensions() {
    return {
        scrollHeight: Math.max(
            document.body.scrollHeight,
            document.documentElement.scrollHeight
        ),
        scrollWidth: Math.max(
            document.body.scrollWidth,
            document.documentElement.scrollWidth
        ),
        clientHeight: window.innerHeight,
        clientWidth: window.innerWidth,
        devicePixelRatio: window.devicePixelRatio || 1
    };
}

// Function to be injected - scroll to position
function scrollToPosition(y) {
    window.scrollTo({ top: y, behavior: 'instant' });
}

// Function to be injected - get current scroll position  
function getCurrentScrollPosition() {
    return {
        scrollY: window.scrollY || window.pageYOffset,
        scrollX: window.scrollX || window.pageXOffset
    };
}

// Stitch multiple screenshots into one (or multiple if too large)
async function stitchImages(screenshots, pageInfo) {
    const { scrollHeight, clientHeight, devicePixelRatio } = pageInfo;

    // Load all images first
    const loadedImages = [];
    for (const screenshot of screenshots) {
        const img = await loadImage(screenshot.dataUrl);
        loadedImages.push({
            img,
            scrollY: screenshot.scrollY,
            isLast: screenshot.isLast
        });
    }

    if (loadedImages.length === 0) {
        throw new Error('No screenshots captured');
    }

    // Get dimensions from first captured image
    const imgWidth = loadedImages[0].img.width;
    const imgHeight = loadedImages[0].img.height;

    if (imgWidth <= 0 || imgHeight <= 0) {
        throw new Error(`Invalid image dimensions: ${imgWidth}x${imgHeight}`);
    }

    // Calculate total height
    const totalHeight = Math.ceil(scrollHeight * devicePixelRatio);

    // Max chunk height (PNG format supports up to 65535px)
    const MAX_CHUNK_HEIGHT = 65535;
    const MAX_PIXELS = 250000000; // 250M pixels per chunk (safe limit)
    const maxHeightByPixels = Math.floor(MAX_PIXELS / imgWidth);
    const chunkHeight = Math.min(MAX_CHUNK_HEIGHT, maxHeightByPixels);

    // Calculate number of output images needed
    const numChunks = Math.ceil(totalHeight / chunkHeight);

    console.log(`Total: ${imgWidth}x${totalHeight}, Chunks: ${numChunks}, ChunkHeight: ${chunkHeight}`);

    const outputImages = [];

    for (let chunk = 0; chunk < numChunks; chunk++) {
        const chunkStartY = chunk * chunkHeight;
        const chunkEndY = Math.min((chunk + 1) * chunkHeight, totalHeight);
        const actualChunkHeight = chunkEndY - chunkStartY;

        // Create canvas for this chunk
        const canvas = new OffscreenCanvas(imgWidth, actualChunkHeight);
        const ctx = canvas.getContext('2d');

        // Draw relevant portions of each screenshot
        for (let i = 0; i < loadedImages.length; i++) {
            const { img, scrollY, isLast } = loadedImages[i];
            const imgStartY = Math.round(scrollY * devicePixelRatio);
            const imgEndY = imgStartY + img.height;

            // Check if this image overlaps with current chunk
            if (imgEndY <= chunkStartY || imgStartY >= chunkEndY) {
                continue; // No overlap
            }

            // Calculate source and destination coordinates
            const srcStartY = Math.max(0, chunkStartY - imgStartY);
            const srcEndY = Math.min(img.height, chunkEndY - imgStartY);
            const srcHeight = srcEndY - srcStartY;

            const destStartY = Math.max(0, imgStartY - chunkStartY);

            // Handle last image overlap
            if (isLast && loadedImages.length > 1 && i === loadedImages.length - 1) {
                const remainingHeight = scrollHeight - scrollY;
                const overlap = clientHeight - remainingHeight;
                if (overlap > 0) {
                    const overlapPx = Math.round(overlap * devicePixelRatio);
                    const adjustedSrcStartY = Math.max(srcStartY, overlapPx);
                    const adjustedSrcHeight = srcEndY - adjustedSrcStartY;
                    if (adjustedSrcHeight > 0) {
                        ctx.drawImage(img, 0, adjustedSrcStartY, img.width, adjustedSrcHeight,
                            0, destStartY, img.width, adjustedSrcHeight);
                    }
                    continue;
                }
            }

            ctx.drawImage(img, 0, srcStartY, img.width, srcHeight,
                0, destStartY, img.width, srcHeight);
        }

        // Convert chunk to data URL (JPEG for speed)
        const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
        const dataUrl = await blobToDataURL(blob, 'jpeg');
        outputImages.push(dataUrl);
    }

    // Return single image or array
    return outputImages.length === 1 ? outputImages[0] : outputImages;
}

// Convert blob to data URL (service worker compatible - no URL.createObjectURL)
async function blobToDataURL(blob, format = 'png') {
    const buffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return `data:image/${format};base64,` + btoa(binary);
}

// Load image from data URL using fetch + createImageBitmap (service worker compatible)
async function loadImage(dataUrl) {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    return createImageBitmap(blob);
}

// Helper function for delays
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Send progress to popup
function sendProgressToPopup(action, data) {
    chrome.runtime.sendMessage({ action, ...data }).catch(() => {
        // Popup might be closed, ignore error
    });
}
