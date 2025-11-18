// Debug script to identify React app issues
console.log('=== GMAO Platform Debug Script ===');

// Check if React is loaded
if (typeof React !== 'undefined') {
  console.log('✅ React is loaded');
} else {
  console.log('❌ React is not loaded');
}

// Check if ReactDOM is loaded
if (typeof ReactDOM !== 'undefined') {
  console.log('✅ ReactDOM is loaded');
} else {
  console.log('❌ ReactDOM is not loaded');
}

// Check if root element exists
const rootElement = document.getElementById('root');
if (rootElement) {
  console.log('✅ Root element found');
  console.log('Root element content:', rootElement.innerHTML);
} else {
  console.log('❌ Root element not found');
}

// Check for any JavaScript errors
window.addEventListener('error', (event) => {
  console.error('🚨 JavaScript Error:', {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    error: event.error
  });
});

// Check for unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
  console.error('🚨 Unhandled Promise Rejection:', event.reason);
});

// Monitor console errors
const originalError = console.error;
console.error = function(...args) {
  console.log('🚨 Console Error Detected:', args);
  originalError.apply(console, args);
};

console.log('=== Debug script loaded ===');