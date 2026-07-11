// Bypass SSL certificate issues caused by antivirus/proxy SSL interception
// This must be set before any imports that make HTTPS requests
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { researchRouter } from './routes/research.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Research routes
app.use('/api', researchRouter);

app.listen(PORT, () => {
  console.log(`🚀 AI Investment Research Agent server running on port ${PORT}`);
});
