import axios from 'axios';
import { Logger } from '@owo-farming/logger';
import { decryptToken } from '@owo-farming/shared/src/utils/token-utils';
import { prisma } from '@owo-farming/database';
import { OwOBotAction } from '@prisma/client';

export class OwOBotService {
  private logger = new Logger('OwOBotService');
  private readonly OWO_BOT_ID = process.env.OWO_BOT_ID || '408785106942164992';

  /** Main entry – ensure the bot is accepted for the given account */
  async ensureAccepted(accountId: string): Promise<boolean> {
    const account = await prisma.account.findUnique({ where: { id: accountId } });
    if (!account) throw new Error('Account not found');
    const token = decryptToken({
      encryptedData: account.tokenEncrypted,
      iv: account.tokenIv,
      authTag: account.tokenAuthTag,
      algorithm: 'aes-256-gcm',
      keyId: ''
    });

    // If already accepted, nothing to do
    if (account.owoBotAccepted) return true;

    try {
      // 1. Send / accept friend request
      await this.putRelationship(token, 1);
      await this.logAction(accountId, OwOBotAction.SEND_FRIEND_REQUEST, true);

      // 2. Open DM channel
      const channelId = await this.createDM(token);
      await this.logAction(accountId, OwOBotAction.OPEN_DMS, true);

      // 3. Send a benign command to verify interaction
      await this.sendMessage(token, channelId, 'owo ping');
      await this.logAction(accountId, OwOBotAction.SEND_INITIAL_COMMAND, true);

      // Mark as accepted
      await prisma.account.update({
        where: { id: accountId },
        data: {
          owoBotAccepted: true,
          owoBotAcceptedAt: new Date(),
          owoBotFriendRequestSent: true,
          owoBotFriendRequestAccepted: true,
          owoBotDMsOpen: true,
          owoBotAcceptanceRetryCount: account.owoBotAcceptanceRetryCount + 1,
          owoBotLastAttempt: new Date()
        }
      });
      this.logger.info(`OwO Bot accepted for account ${account.username}`);
      return true;
    } catch (e: any) {
      this.logger.error(`OwO Bot acceptance failed for ${account.username}: ${e.message}`);
      await prisma.account.update({
        where: { id: accountId },
        data: {
          owoBotFriendRequestSent: true,
          owoBotFriendRequestAccepted: false,
          owoBotDMsOpen: false,
          owoBotAcceptanceRetryCount: account.owoBotAcceptanceRetryCount + 1,
          owoBotLastAttempt: new Date()
        }
      });
      await this.logAction(accountId, OwOBotAction.SEND_FRIEND_REQUEST, false, e.message);
      return false;
    }
  }

  private async putRelationship(token: string, type: number) {
    const url = `https://discord.com/api/v9/users/@me/relationships/${this.OWO_BOT_ID}`;
    await axios.put(
      url,
      { type },
      { headers: { Authorization: token, 'Content-Type': 'application/json' } }
    );
  }

  private async createDM(token: string): Promise<string> {
    const resp = await axios.post(
      'https://discord.com/api/v9/users/@me/channels',
      { recipient_id: this.OWO_BOT_ID },
      { headers: { Authorization: token, 'Content-Type': 'application/json' } }
    );
    return resp.data.id as string;
  }

  private async sendMessage(token: string, channelId: string, content: string) {
    await axios.post(
      `https://discord.com/api/v9/channels/${channelId}/messages`,
      { content },
      { headers: { Authorization: token, 'Content-Type': 'application/json' } }
    );
  }

  private async logAction(accountId: string, action: OwOBotAction, success: boolean, error?: string) {
    await prisma.owoBotAcceptanceLog.create({
      data: {
        accountId,
        action,
        success,
        error: error ?? null,
        retryCount: 0 // not used here – could be incremented later
      }
    });
  }
}
