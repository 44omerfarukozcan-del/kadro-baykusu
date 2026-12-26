import type { NextFunction, Request, Response } from 'express';
import type { KadroDatabase } from './db.ts';

export function createAiRateLimiter(db: KadroDatabase, dailyLimit = 80) {
  return (req: Request, res: Response, next: NextFunction) => {
    const clientKey =
      (req.headers['x-device-id'] as string | undefined)?.trim() ||
      req.ip ||
      'anonymous';
    const dayKey = new Date().toISOString().slice(0, 10);
    const count = db.incrementAiUsage(clientKey, dayKey);
    const remaining = Math.max(0, dailyLimit - count);

    res.setHeader('X-AI-Daily-Limit', String(dailyLimit));
    res.setHeader('X-AI-Daily-Remaining', String(remaining));

    if (count > dailyLimit) {
      res.status(429).json({
        error: `Günlük Baykuş AI kullanım limitinize (${dailyLimit} istek) ulaştınız. Yarın otomatik yenilenecektir.`,
        dailyLimit,
        remaining: 0,
      });
      return;
    }

    next();
  };
}
