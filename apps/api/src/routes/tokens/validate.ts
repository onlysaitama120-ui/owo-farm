import { Router, Request, Response } from 'express';
import { prisma } from '@owo-farming/database';
import axios from 'axios';
import { Logger } from '@owo-farming/logger';
import { encryptToken, decryptToken } from '@owo-farming/shared/src/utils/token-utils';

const router = Router();
const logger = new Logger('TokenValidate');

/** Validate a Discord user token by calling the Discord REST API. */
async function checkDiscordToken(token: string): Promise<'VALID' | 'INVALID' | 'RATE_LIMITED'> {
  try {
    const resp = await axios.get('https://discord.com/api/v9/users/@me', {
      headers: { Authorization: token }
    });
    if (resp.status === 200) return 'VALID';
    return 'INVALID';
  } catch (err: any) {
    if (err.response && err.response.status === 401) return 'INVALID';
    if (err.response && err.response.status === 429) return 'RATE_LIMITED';
    // Treat other errors as invalid for safety
    return 'INVALID';
  }
}

// POST /tokens/validate/:accountId – validate and update status
router.post('/:accountId', async (req: Request, res: Response) => {
  const { accountId } = req.params;
  try {
    const account = await prisma.account.findUnique({ where: { id: accountId } });
    if (!account) return res.status(404).json({ error: 'Account not found' });

    // Decrypt token using shared utils (requires key in env)
    const decrypted = decryptToken({
      encryptedData: account.tokenEncrypted,
      iv: account.tokenIv,
      authTag: account.tokenAuthTag,
      algorithm: 'aes-256-gcm',
      keyId: ''
    });

    const status = await checkDiscordToken(decrypted);
    await prisma.account.update({
      where: { id: accountId },
      data: {
        tokenStatus: status,
        tokenLastValidated: new Date()
      }
    });
    logger.info(`Token for account ${account.username} validated as ${status}`);
    res.json({ accountId, tokenStatus: status });
  } catch (e: any) {
    logger.error(`Validation error: ${e.message}`);
    res.status(500).json({ error: 'Internal error' });
  }
});

export default router;
