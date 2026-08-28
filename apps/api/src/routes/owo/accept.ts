import { Router, Request, Response } from 'express';
import { Logger } from '@owo-farming/logger';
import { OwOBotService } from '@owo-farming/farming-engine/src/services/owo-bot-service';

const router = Router();
const logger = new Logger('OwOBotAPI');
const service = new OwOBotService();

// POST /owo/accept/:accountId – attempt auto‑accept
router.post('/:accountId', async (req: Request, res: Response) => {
  const { accountId } = req.params;
  try {
    const success = await service.ensureAccepted(accountId);
    res.json({ accountId, accepted: success });
  } catch (e: any) {
    logger.error(`OwO accept error: ${e.message}`);
    res.status(500).json({ error: e.message });
  }
});

export default router;
