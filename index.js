import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import accountRoutes from './routes/accounts.js';

const app = express();
const PORT = 8080;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json());
app.use('/account', accountRoutes);
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Wallet app running on ${PORT}`);
});
