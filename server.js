import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const PUBLIC_ASSETS = new Set([
  '/index.html',
  '/styles.css',
  '/VISMANOS.jpg',
  '/RAMOS.jpg',
  '/og-image.png',
  '/apple-touch-icon.png',
  '/favicon.ico',
  '/favicon.svg',
  '/robots.txt',
  '/sitemap.xml',
  '/fonts/anton-latin.woff2',
  '/fonts/OFL.txt',
]);

export function validateFeedback(body) {
  const fullname = typeof body?.fullname === 'string' ? body.fullname.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const feedback = typeof body?.feedback === 'string' ? body.feedback.trim() : '';
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  return Boolean(fullname && validEmail && feedback);
}

export function getCacheControl(filePath) {
  if (filePath.endsWith('.woff2')) {
    return 'public, max-age=31536000, immutable';
  }
  if (/\.(?:jpg|png|ico|svg)$/i.test(filePath)) {
    return 'public, max-age=86400';
  }
  if (filePath.endsWith('.css')) {
    return 'public, max-age=3600';
  }
  return 'no-cache';
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.urlencoded({ extended: false }));

  const staticMiddleware = express.static(__dirname, {
    dotfiles: 'ignore',
    index: false,
    setHeaders: (res, filePath) => {
      res.setHeader('Cache-Control', getCacheControl(filePath));
    },
  });

  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return next();
    }
    if (req.path === '/') {
      res.setHeader('Cache-Control', 'no-cache');
      return res.sendFile(path.join(__dirname, 'index.html'));
    }
    if (PUBLIC_ASSETS.has(req.path)) {
      return staticMiddleware(req, res, next);
    }
    return next();
  });

  app.post('/submit', (req, res) => {
    const target = validateFeedback(req.body) ? '/#feedback-sent' : '/#feedback-error';
    res.redirect(303, target);
  });

  app.use((_req, res) => {
    res.status(404).type('text/plain').send('Not Found');
  });

  return app;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const PORT = Number(process.env.PORT) || 3000;
  const HOST = '0.0.0.0';
  const app = createApp();
  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}
