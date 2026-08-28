import { Router, Request, Response } from 'express';
import { prisma } from '@owo-farming/database';
import { Logger } from '@owo-farming/logger';

const router = Router();
const logger = new Logger('AccountDetail');

router.get('/:accountId', async (req: Request, res: Response) => {
  const { accountId } = req.params;
  try {
    const account = await prisma.account.findUnique({ where: { id: accountId } });
    if (!account) return res.status(404).json({ error: 'Account not found' });
    res.json({
      id: account.id,
      username: account.username,
      tokenMask: account.tokenMask,
      status: account.status,
      enabled: account.enabled,
      owoBotAccepted: account.owoBotAccepted,
      createdAt: account.createdAt,
      updatedAt: account.updatedAt
    });
  } catch (e: any) {
    logger.error(`Error fetching account ${accountId}: ${e.message}`);
    res.status(500).json({ error: 'Internal error' });
  }
});

export default router;
