import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { NotFoundError } from '../utils/errors.js';

export const usersRouter = Router();

usersRouter.use(authenticate);

usersRouter.put(
  '/profile',
  validateBody(
    z.object({
      name: z.string().min(2).max(100).optional(),
      phone: z.string().min(8).max(20).optional(),
      dateOfBirth: z.string().datetime().optional().nullable(),
      preferences: z.record(z.unknown()).optional(),
      notificationSettings: z.record(z.boolean()).optional(),
    })
  ),
  async (req, res, next) => {
    try {
      const user = await prisma.user.update({
        where: { id: req.user!.userId },
        data: {
          name: req.body.name,
          phone: req.body.phone,
          dateOfBirth: req.body.dateOfBirth ? new Date(req.body.dateOfBirth) : undefined,
          preferences: req.body.preferences,
          notificationSettings: req.body.notificationSettings,
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          dateOfBirth: true,
          loyaltyPoints: true,
          referralCode: true,
          preferences: true,
          notificationSettings: true,
        },
      });
      res.json({ success: true, user });
    } catch (err) {
      next(err);
    }
  }
);

usersRouter.get('/addresses', async (req, res, next) => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user!.userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    res.json({ success: true, addresses });
  } catch (err) {
    next(err);
  }
});

const addressSchema = z.object({
  label: z.string().min(1).max(30).default('Home'),
  recipientName: z.string().min(2).max(100),
  phone: z.string().min(8).max(20),
  line1: z.string().min(3).max(200),
  line2: z.string().max(200).optional(),
  landmark: z.string().max(120).optional(),
  city: z.string().min(2).max(80),
  state: z.string().min(2).max(80),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
  isDefault: z.boolean().optional(),
});

usersRouter.post('/addresses', validateBody(addressSchema), async (req, res, next) => {
  try {
    if (req.body.isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user!.userId },
        data: { isDefault: false },
      });
    }
    const address = await prisma.address.create({
      data: { ...req.body, userId: req.user!.userId },
    });
    res.status(201).json({ success: true, address });
  } catch (err) {
    next(err);
  }
});

usersRouter.delete('/addresses/:id', async (req, res, next) => {
  try {
    const existing = await prisma.address.findFirst({
      where: { id: req.params.id, userId: req.user!.userId },
    });
    if (!existing) throw new NotFoundError('Address not found');
    await prisma.address.delete({ where: { id: existing.id } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

usersRouter.get('/loyalty', async (req, res, next) => {
  try {
    const [user, transactions] = await Promise.all([
      prisma.user.findUnique({
        where: { id: req.user!.userId },
        select: { loyaltyPoints: true, referralCode: true },
      }),
      prisma.loyaltyTransaction.findMany({
        where: { userId: req.user!.userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
    ]);
    res.json({ success: true, ...user, transactions });
  } catch (err) {
    next(err);
  }
});
