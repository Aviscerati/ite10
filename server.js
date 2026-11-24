import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const CSP_HEADER = [
  "default-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://script.google.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self'",
  "font-src 'self'",
  "style-src 'self' 'sha256-x61HVUs0gBCLWKuxnYA80kNqPHkJbb80N9d+5N+m/lE='",
  "script-src 'self' https://static.cloudflareinsights.com",
  "connect-src 'self' https://cloudflareinsights.com https://script.google.com https://script.googleusercontent.com"
].join('; ');

app.disable('x-powered-by');

app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', CSP_HEADER);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()'
  );
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

app.use(express.urlencoded({ extended: false }));

app.post('/submit', (req, res) => {
  const fullname = typeof req.body?.fullname === 'string' ? req.body.fullname.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
  const feedback = typeof req.body?.feedback === 'string' ? req.body.feedback.trim() : '';

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const isValid = Boolean(fullname && feedback && emailPattern.test(email));

  let basePath = '/';
  const referer = req.get('referer');
  if (referer) {
    try {
      const parsed = new URL(referer);
      if (parsed.pathname === '/student-profile.html') {
        basePath = '/student-profile.html';
      }
    } catch {
      // Ignore malformed referer header
    }
  }

  const targetHash = isValid ? '#feedback-sent' : '#feedback-error';
  res.redirect(303, `${basePath}${targetHash}`);
});

app.use(
  express.static(__dirname, {
    setHeaders(res, filePath) {
      const normalized = filePath.replace(/\\/g, '/');
      if (normalized.endsWith('.html')) {
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      } else if (normalized.includes('/fonts/') || normalized.includes('/images/')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=2592000');
      }
    }
  })
);

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
