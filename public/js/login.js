/* ══════════════════════════════════════════════════════════════════════════════
   LOGIN.JS — form behaviour, error handling, transitions
   ══════════════════════════════════════════════════════════════════════════════ */

const form      = document.getElementById('login-form');
const panel     = document.getElementById('panel');
const overlay   = document.getElementById('transition-overlay');
const loginBtn  = document.getElementById('login-btn');
const errorBox  = document.getElementById('error-box');

const elUsername = document.getElementById('username');
const elPassword = document.getElementById('password');
const btnLabel   = loginBtn.querySelector('.btn-label');
const btnSpinner = loginBtn.querySelector('.btn-spinner');
const btnArrow   = loginBtn.querySelector('.btn-arrow');

// ── State helpers ──────────────────────────────────────────────────────────────
function setLoading(loading) {
  loginBtn.disabled   = loading;
  btnLabel.hidden     = loading;
  btnSpinner.hidden   = !loading; 
  btnArrow.hidden     = loading;
}

function showError(msg) {
  errorBox.innerHTML =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0">' +
    '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/>' +
    '<circle cx="12" cy="16" r="0.5" fill="currentColor"/></svg><span></span>';
  errorBox.querySelector('span').textContent = msg;
  errorBox.classList.add('visible');

  // Trigger shake — double rAF ensures re-animation on repeat errors
  panel.classList.remove('shake');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    panel.classList.add('shake');
  }));
  panel.addEventListener('animationend', () => panel.classList.remove('shake'), { once: true });
}

function clearError() {
  errorBox.classList.remove('visible');
  errorBox.innerHTML = '';
}

// ── Smooth fade-to-black transition ───────────────────────────────────────────
function navigateTo(url, delay = 0) {
  setTimeout(() => {
    overlay.classList.add('fade-in');
    setTimeout(() => { window.location.href = url; }, 560);
  }, delay);
}

// ── Form submit ────────────────────────────────────────────────────────────────
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const username = elUsername.value.trim();
  const password = elPassword.value;

  if (!username || !password) {
    showError('Please fill in all fields.');
    return;
  }

  clearError();
  setLoading(true);

  try {
    const res  = await fetch('/login', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ username, password }),
    });
    const data = await res.json();

    if (data.success) {
      // Success state — green button, then fade out
      loginBtn.classList.add('success');
      btnLabel.textContent = 'WELCOME';
      btnLabel.hidden  = false;
      btnSpinner.hidden = true;
      btnArrow.hidden  = false;
      loginBtn.disabled = true;

      navigateTo('/landing', 480);
    } else {
      setLoading(false);
      showError(data.message || 'Invalid credentials.');
    }
  } catch {
    setLoading(false);
    showError('Connection error — please try again.');
  }
});

// ── Clear error on typing ──────────────────────────────────────────────────────
[elUsername, elPassword].forEach(el => el.addEventListener('input', clearError));

// ── Auto-focus ────────────────────────────────────────────────────────────────
elUsername.focus();
