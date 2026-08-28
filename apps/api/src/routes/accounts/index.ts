import { Router, Request, Response } from 'express';
import { prisma } from '@owo-farming/database';
import { encryptToken } from '@owo-farming/shared/src/utils/token-utils';
import { Logger } from '@owo-farming/logger';

const router = Router();
const logger = new Logger('AccountAPI');

/**
 * Helper to create a masked representation of a token.
 * Shows first 4 and last 4 characters, hides the rest.
 */
function maskToken(token: string): string {
  if (token.length <= 8) return '*'.repeat(token.length);
  return `${token.slice(0, 4)}...${token.slice(-4)}`;
}

// POST /accounts – create a new account with a Discord token
router.post('/', async (req: Request, res: Response) => {
  try {
    const { userId, username, discriminator, avatar, token, guildId } = req.body;
    if (!userId || !username || !token || !guildId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Encrypt token using AES‑256‑GCM
    const encrypted = encryptToken(token);
    const tokenMask = maskToken(token);

    const account = await prisma.account.create({
      data: {
        userId,
        username,
        discriminator: discriminator ?? null,
        avatar: avatar ?? null,
        tokenEncrypted: encrypted.encryptedData,
        tokenIv: encrypted.iv,
        tokenAuthTag: encrypted.authTag,
        tokenMask,
        // default JSON fields – can be empty objects
        cooldowns: {},
        commandQueue: {},
        guildId
      }
    });

    logger.info(`Account ${account.username} created (ID ${account.id})`);
    // Return only non‑secret data
    res.status(201).json({
      id: account.id,
      userId: account.userId,
      username: account.username,
      discriminator: account.discriminator,
      avatar: account.avatar,
      tokenMask: account.tokenMask,
      status: account.status,
      enabled: account.enabled
    });
  } catch (err: any) {
    logger.error(`Failed to create account: ${err.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
