import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';

config();

const app = express();
const prisma = new PrismaClient();

app.use(helmet());
app.use(cors());
app.use(express.json());

const limiter = rateLimit({
  windowMs: 60_000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false
});
app.use(limiter);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Account routes
import accountRouter from './routes/accounts';
import accountDetailRouter from './routes/accounts/[id]';
app.use('/accounts', accountRouter);
app.use('/accounts', accountDetailRouter);

// Token routes
import tokenValidateRouter from './routes/tokens/validate';
import tokenRefreshRouter from './routes/tokens/refresh';
app.use('/tokens/validate', tokenValidateRouter);
app.use('/tokens/refresh', tokenRefreshRouter);

// OwO Bot routes
import owoAcceptRouter from './routes/owo/accept';
app.use('/owo/accept', owoAcceptRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
