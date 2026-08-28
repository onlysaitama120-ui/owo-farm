import winston from 'winston';

export class Logger {
  private logger: winston.Logger;

  constructor(label: string) {
    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.label({ label }),
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message, label }) => {
          // Redact possible token patterns
          const redacted = message.replace(//b[mM]fa/.[A-Za-z0-9_-]{20,}/b/g, '[TOKEN REDACTED]');
          return `${timestamp} [${label}] ${level}: ${redacted}`;
        })
      ),
      transports: [new winston.transports.Console()]
    });
  }

  info(msg: string) {
    this.logger.info(msg);
  }
  error(msg: string) {
    this.logger.error(msg);
  }
  warn(msg: string) {
    this.logger.warn(msg);
  }
  debug(msg: string) {
    this.logger.debug(msg);
  }
}
