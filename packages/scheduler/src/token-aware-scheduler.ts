import { Queue, Worker, QueueScheduler, Job } from 'bullmq';
import { prisma } from '@owo-farming/database';
import { FarmJobStatus } from '@prisma/client';
import { Logger } from '@owo-farming/logger';
import { CooldownManager } from './cooldown-manager';

export class TokenAwareScheduler {
  private queue: Queue;
  private worker: Worker;
  private queueScheduler: QueueScheduler;
  private logger: Logger;
  private cdManager: CooldownManager;

  constructor() {
    const connection = {
      host: process.env.REDIS_HOST || 'localhost',
      port: Number(process.env.REDIS_PORT) || 6379
    };
    this.queue = new Queue('farm', { connection });
    this.queueScheduler = new QueueScheduler('farm', { connection });
    this.logger = new Logger('Scheduler');
    this.cdManager = new CooldownManager();
    this.worker = new Worker('farm', this.processJob.bind(this), { connection });
  }

  /** Add a farm job if not already pending and if cooldown permits */
  async addJob(jobData: any, opts?: any) {
    const { accountId, command, cooldownMs } = jobData;
    // Duplicate check
    const existing = await prisma.farmJob.findFirst({
      where: { accountId, command, status: FarmJobStatus.PENDING }
    });
    if (existing) {
      this.logger.warn(`Duplicate pending job for ${command} on account ${accountId} – skipping`);
      return;
    }
    // Cooldown check
    if (cooldownMs && !(await this.cdManager.canExecute(accountId, command))) {
      this.logger.warn(`Cooldown active for ${command} on account ${accountId} – job not queued`);
      return;
    }
    await this.queue.add('farmJob', jobData, opts);
    this.logger.info(`Queued job ${command} for account ${accountId}`);
  }

  private async processJob(job: Job) {
    const { accountId, command, args = [], cooldownMs } = job.data;
    this.logger.info(`Processing job ${job.id} – ${command} for ${accountId}`);
    // Placeholder: call farming-engine TokenExecutor (not implemented fully)
    // After success, set cooldown if provided
    if (cooldownMs) {
      await this.cdManager.setCooldown(accountId, command, cooldownMs);
    }
    return { success: true };
  }
}
