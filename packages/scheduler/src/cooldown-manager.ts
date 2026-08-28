import { PrismaClient } from '@prisma/client';
import { Logger } from '@owo-farming/logger';

/** Simple cooldown manager that reads/writes the JSON `cooldowns` column on Account. */
export class CooldownManager {
  private prisma = new PrismaClient();
  private logger = new Logger('CooldownManager');

  /** Returns true if the command can be executed now (no cooldown). */
  async canExecute(accountId: string, command: string): Promise<boolean> {
    const account = await this.prisma.account.findUnique({ where: { id: accountId } });
    if (!account) return false;
    const cdMap: Record<string, number> = account.cooldowns as any || {};
    const now = Date.now();
    const expiry = cdMap[command] ?? 0;
    return now >= expiry;
  }

  /** Set a cooldown for `command` on `accountId` lasting `ms` milliseconds. */
  async setCooldown(accountId: string, command: string, ms: number): Promise<void> {
    const account = await this.prisma.account.findUnique({ where: { id: accountId } });
    if (!account) return;
    const cdMap: Record<string, number> = (account.cooldowns as any) || {};
    cdMap[command] = Date.now() + ms;
    await this.prisma.account.update({
      where: { id: accountId },
      data: { cooldowns: cdMap as any }
    });
    this.logger.info(`Set cooldown for ${command} on account ${accountId} (${ms}ms)`);
  }
}
