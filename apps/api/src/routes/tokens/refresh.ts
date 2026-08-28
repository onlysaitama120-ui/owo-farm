import { Router, Request, Response } from 'express';
import { prisma } from '@owo-farming/database';
import { encryptToken } from '@owo-farming/shared/src/utils/token-utils';
import { Logger } from '@owo-farming/logger';

const router = Router();
const logger = new Logger('TokenRefresh');

// PUT /tokens/:accountId – replace token (rotation)
router.put('/:accountId', async (req: Request, res: Response) => {
  const { accountId } = req.params;
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: 'New token required' });
  try {
    const account = await prisma.account.findUnique({ where: { id: accountId } });
    if (!account) return res.status(404).json({ error: 'Account not found' });
    const encrypted = encryptToken(token);
    const mask = token.slice(0, 4) + '...' + token.slice(-4);
    await prisma.account.update({
      where: { id: accountId },
      data: {
        tokenEncrypted: encrypted.encryptedData,
        tokenIv: encrypted.iv,
        tokenAuthTag: encrypted.authTag,
        tokenMask: mask,
        tokenStatus: 'PENDING_VALIDATION' as any,
        tokenLastValidated: new Date()
      }
    });
    logger.info(`Token rotated for account ${account.username}`);
    res.json({ accountId, tokenMask: mask, tokenStatus: 'PENDING_VALIDATION' });
  } catch (e: any) {
    logger.error(`Rotation error: ${e.message}`);
    res.status(500).json({ error: 'Internal error' });
  }
});

export default router;
