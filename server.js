import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { saveContactMessage, testConnection } from './firebase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '64kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'portfolio-contact-api' });
});

app.post('/api/contact', async (req, res) => {
  try {
    const saved = await saveContactMessage(req.body);
    return res.status(201).json({
      ok: true,
      id: saved.id,
      entry: {
        name: saved.name,
        email: saved.email,
        subject: saved.subject,
      },
      message: 'Your message has been successfully processed and saved.',
    });
  } catch (error) {
    if (error && error.statusCode === 400) {
      return res.status(400).json({ ok: false, error: error.message });
    }
    console.error('Failed to process contact submission:', error);
    return res.status(500).json({
      ok: false,
      error: 'Unable to save your message right now. Please try again shortly.',
    });
  }
});

app.use(express.static(__dirname));

app.use((_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

testConnection().catch((err) => {
  console.error('Initial Firestore connection check failed:', err);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
