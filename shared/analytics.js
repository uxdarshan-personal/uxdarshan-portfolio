// Vercel Web Analytics initialization
// This script is injected into all pages by assemble.py
(function() {
  // Queue implementation for analytics
  if (window.va) return;
  window.va = function a() {
    (window.vaq = window.vaq || []).push(arguments);
  };
  
  // Inject the analytics script
  var script = document.createElement('script');
  script.src = '/_vercel/insights/script.js';
  script.defer = true;
  script.onerror = function() {
    console.log('[Vercel Web Analytics] Failed to load script. Enable Web Analytics in your Vercel project settings.');
  };
  document.head.appendChild(script);
})();
