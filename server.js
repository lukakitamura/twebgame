require('dotenv').config({ quiet: true });
const express    = require('express');
const session    = require('express-session');
const rateLimit  = require('express-rate-limit');
const path       = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Credentials & secrets from environment ────────────────────────────────────
const AUTH = {
  username: process.env.AUTH_USERNAME,
  password: process.env.AUTH_PASSWORD,
};

if (!AUTH.username || !AUTH.password || !process.env.SESSION_SECRET) {
  console.error('Missing required environment variables. Check your .env file.');
  process.exit(1);
}

// ── Remove server fingerprint ─────────────────────────────────────────────────
app.disable('x-powered-by');

// ── Security headers ──────────────────────────────────────────────────────────
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000, // 24 h
    sameSite: 'lax',
  },
}));

// ── Rate limiter — login endpoint ─────────────────────────────────────────────
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15-minute window
  max: 20,                   // max 20 attempts per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Try again later.' },
});

// ── Auth Guard ────────────────────────────────────────────────────────────────
function requireAuth(req, res, next) {
  if (req.session?.authenticated) return next();
  res.redirect('/login');
}

// ── Routes ────────────────────────────────────────────────────────────────────
app.get('/', (_req, res) => res.redirect('/login'));

app.get('/login', (req, res) => {
  if (req.session?.authenticated) return res.redirect('/landing');
  res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

app.post('/login', loginLimiter, (req, res) => {
  const { username, password } = req.body;

  if (username === AUTH.username && password === AUTH.password) {
    // Regenerate session ID to prevent session fixation
    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ success: false, message: 'Session error.' });
      req.session.authenticated = true;
      req.session.username      = username;
      res.json({ success: true });
    });
    return;
  }

  res.status(401).json({ success: false, message: 'Invalid credentials.' });
});

// POST logout — prevents logout CSRF via GET
app.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

app.get('/landing', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'landing.html'));
});

['zone1', 'zone2', 'zone3', 'zone4'].forEach((zone) => {
  app.get(`/${zone}`, requireAuth, (req, res) => {
    res.sendFile(path.join(__dirname, 'views', `${zone}.html`));
  });
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n  twebgame  →  http://localhost:${PORT}\n`);
});
