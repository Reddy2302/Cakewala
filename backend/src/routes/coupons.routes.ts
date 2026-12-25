import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, authorize, optionalAuthenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { AppError } from '../utils/errors.js';

export const couponsRouter = Router();

couponsRouter.get('/active', async (_req, res, next) => {
  try {
    const now = new Date();
    const coupons = await prisma.coupon.findMany({
      where: { isActive: true, startsAt: { lte: now }, expiresAt: { gt: now }, assignedUserId: null },
      select: {
        code: true,
        description: true,
        discountType: true,
        discountValue: true,
        minOrderAmount: true,
        maxDiscountAmount: true,
        isFirstOrderOnly: true,
        expiresAt: true,
      },
    });
    res.json({ success: true, coupons });
  } catch (err) {
    next(err);
  }
});

couponsRouter.post(
  '/validate',
  optionalAuthenticate,
  validateBody(z.object({ code: z.string().min(2), subtotal: z.number().positive() })),
  async (req, res, next) => {
    try {
      const code = req.body.code.toUpperCase().trim();
      const coupon = await prisma.coupon.findUnique({ where: { code } });
      const now = new Date();

      if (!coupon || !coupon.isActive || coupon.startsAt > now || coupon.expiresAt < now) {
        throw new AppError('Invalid or expired coupon code', 400, 'INVALID_COUPON');
      }
      if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
        throw new AppError('Coupon usage limit has been reached', 400, 'COUPON_EXHAUSTED');
      }
      if (req.body.subtotal < Number(coupon.minOrderAmount)) {
        throw new AppError(
          `Minimum order of ₹${coupon.minOrderAmount} required for this coupon`,
          400,
          'MIN_ORDER_NOT_MET'
        );
      }
      if (coupon.isFirstOrderOnly && req.user) {
        const orderCount = await prisma.order.count({ where: { userId: req.user.userId } });
        if (orderCount > 0) {
          throw new AppError('This coupon is valid on your first order only', 400, 'FIRST_ORDER_ONLY');
        }
      }

      let discount =
        coupon.discountType === 'PERCENTAGE'
          ? (req.body.subtotal * Number(coupon.discountValue)) / 100
          : Number(coupon.discountValue);

      if (coupon.maxDiscountAmount) {
        discount = Math.min(discount, Number(coupon.maxDiscountAmount));
      }
      discount = Math.round(discount * 100) / 100;

      res.json({
        success: true,
        coupon: {
          code: coupon.code,
          description: coupon.description,
          discount,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

couponsRouter.get('/', authenticate, authorize('ADMIN', 'SUPER_ADMIN'), async (_req, res, next) => {
  try {
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ success: true, coupons });
  } catch (err) {
    next(err);
  }
});

couponsRouter.post(
  '/',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN'),
  validateBody(
    z.object({
      code: z.string().min(3).max(30),
      description: z.string().min(3),
      discountType: z.enum(['PERCENTAGE', 'FIXED']),
      discountValue: z.number().positive(),
      minOrderAmount: z.number().min(0).default(0),
      maxDiscountAmount: z.number().positive().nullable().optional(),
      isFirstOrderOnly: z.boolean().default(false),
      usageLimit: z.number().int().positive().nullable().optional(),
      expiresAt: z.string().datetime(),
    })
  ),
  async (req, res, next) => {
    try {
      const coupon = await prisma.coupon.create({
        data: {
          ...req.body,
          code: req.body.code.toUpperCase().trim(),
          expiresAt: new Date(req.body.expiresAt),
        },
      });
      res.status(201).json({ success: true, coupon });
    } catch (err) {
      next(err);
    }
  }
);
