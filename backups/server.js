import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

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

app.use(express.static(__dirname));

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
