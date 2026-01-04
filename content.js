// Content script for page manipulation
// This script runs in the context of the web page

(function () {
  // Prevent multiple injections
  if (window.__screenshooterInjected) return;
  window.__screenshooterInjected = true;

  // Store hidden elements to restore later
  window.__screenshooterHiddenElements = [];

  // Expose utility functions
  window.__screenshooterUtils = {
    // Hide scrollbars only (call before any captures)
    hideScrollbars: function () {
      // Check if already hidden
      if (document.getElementById('__screenshooter_style')) return;

      // Inject CSS to completely hide all scrollbars
      const style = document.createElement('style');
      style.id = '__screenshooter_style';
      style.textContent = `
        *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
        * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
        html, body { overflow: -moz-scrollbars-none !important; }
      `;
      document.head.appendChild(style);

      // Store for restoration
      const originalScrollbarWidth = document.documentElement.style.scrollbarWidth;
      document.documentElement.style.scrollbarWidth = 'none';

      window.__screenshooterScrollbarState = {
        styleElement: style,
        originalScrollbarWidth: originalScrollbarWidth
      };
    },

    // Hide fixed/sticky elements (call after first capture)
    hideFixedElements: function () {
      const hidden = [];

      // Hide fixed/sticky elements
      document.querySelectorAll('*').forEach(el => {
        const style = window.getComputedStyle(el);
        if (style.position === 'fixed' || style.position === 'sticky') {
          hidden.push({
            element: el,
            originalOpacity: el.style.opacity,
            originalPointerEvents: el.style.pointerEvents,
            originalVisibility: el.style.visibility
          });
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          el.style.visibility = 'hidden';
        }
      });

      window.__screenshooterHiddenElements = hidden;
      return hidden.length;
    },

    // Restore all hidden elements and scrollbars
    restoreFixedElements: function () {
      // Restore fixed elements
      (window.__screenshooterHiddenElements || []).forEach((item) => {
        item.element.style.opacity = item.originalOpacity;
        item.element.style.pointerEvents = item.originalPointerEvents;
        item.element.style.visibility = item.originalVisibility;
      });
      window.__screenshooterHiddenElements = [];

      // Restore scrollbars
      const scrollbarState = window.__screenshooterScrollbarState;
      if (scrollbarState) {
        document.documentElement.style.scrollbarWidth = scrollbarState.originalScrollbarWidth;
        if (scrollbarState.styleElement && scrollbarState.styleElement.parentNode) {
          scrollbarState.styleElement.parentNode.removeChild(scrollbarState.styleElement);
        }
        window.__screenshooterScrollbarState = null;
      }
    },

    getFullHeight: function () {
      return Math.max(
        document.body.scrollHeight,
        document.body.offsetHeight,
        document.documentElement.clientHeight,
        document.documentElement.scrollHeight,
        document.documentElement.offsetHeight
      );
    },

    getFullWidth: function () {
      return Math.max(
        document.body.scrollWidth,
        document.body.offsetWidth,
        document.documentElement.clientWidth,
        document.documentElement.scrollWidth,
        document.documentElement.offsetWidth
      );
    }
  };

  console.log('Screenshooter content script loaded');
})();
