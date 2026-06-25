/* static/assets/js/utils.js */
export function showToast(message, type = 'info') {
  // type: info, success, error
  const toastContainer = document.getElementById('toastContainer') || createToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function createToastContainer() {
  const container = document.createElement('div');
  container.id = 'toastContainer';
  container.style.position = 'fixed';
  container.style.top = '1rem';
  container.style.right = '1rem';
  container.style.zIndex = '9999';
  document.body.appendChild(container);
  return container;
}

export function showSpinner() {
  if (document.getElementById('globalSpinner')) return; // already shown
  const spinner = document.createElement('div');
  spinner.id = 'globalSpinner';
  spinner.innerHTML = `<div class="spinner"></div>`;
  spinner.style.position = 'fixed';
  spinner.style.top = '0';
  spinner.style.left = '0';
  spinner.style.width = '100%';
  spinner.style.height = '100%';
  spinner.style.display = 'flex';
  spinner.style.alignItems = 'center';
  spinner.style.justifyContent = 'center';
  spinner.style.background = 'rgba(255,255,255,0.6)';
  spinner.style.zIndex = '9998';
  document.body.appendChild(spinner);
}

export function hideSpinner() {
  const spinner = document.getElementById('globalSpinner');
  if (spinner) spinner.remove();
}

export function confirmAction(message) {
  return new Promise((resolve) => {
    const confirmed = window.confirm(message);
    resolve(confirmed);
  });
}
