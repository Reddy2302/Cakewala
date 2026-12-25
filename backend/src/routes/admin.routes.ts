import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, authorize, optionalAuthenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { uploadImageBuffer } from '../services/upload.service.js';
import { getAICakeRecommendations, handleAIChat } from '../services/ai.service.js';
import { AppError } from '../utils/errors.js';

export const adminRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      return cb(new AppError('Only JPG, PNG, and WEBP images are allowed', 400, 'INVALID_FILE_TYPE'));
    }
    cb(null, true);
  },
});

// Public Settings
adminRouter.get('/settings/public', async (_req, res, next) => {
  try {
    const settings = await prisma.bakerySettings.findUnique({ where: { id: 'default' } });
    res.json({ success: true, settings });
  } catch (err) {
    next(err);
  }
});

adminRouter.put(
  '/settings',
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN'),
  async (req, res, next) => {
    try {
      const settings = await prisma.bakerySettings.upsert({
        where: { id: 'default' },
        update: req.body,
        create: { id: 'default', ...req.body },
      });
      res.json({ success: true, settings });
    } catch (err) {
      next(err);
    }
  }
);

// Newsletter
adminRouter.post(
  '/newsletter/subscribe',
  validateBody(z.object({ email: z.string().email() })),
  async (req, res, next) => {
    try {
      await prisma.newsletterSubscriber.upsert({
        where: { email: req.body.email.toLowerCase().trim() },
        update: { isActive: true },
        create: { email: req.body.email.toLowerCase().trim() },
      });
      res.json({ success: true, message: 'Subscribed to Maison Crème sweet updates!' });
    } catch (err) {
      next(err);
    }
  }
);

// Image upload (custom cake reference, review photo, product image)
adminRouter.post('/uploads/image', upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) throw new AppError('No image file provided', 400, 'FILE_REQUIRED');
    const url = await uploadImageBuffer(req.file.buffer, req.file.originalname, 'cakes');
    res.json({ success: true, url });
  } catch (err) {
    next(err);
  }
});

// AI Recommendations & Chatbot
adminRouter.post('/ai/recommend', optionalAuthenticate, async (req, res, next) => {
  try {
    const result = await getAICakeRecommendations({ ...req.body, userId: req.user?.userId });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/ai/chat',
  optionalAuthenticate,
  validateBody(z.object({ message: z.string().min(1).max(500) })),
  async (req, res, next) => {
    try {
      const result = await handleAIChat(req.body.message, req.user?.userId);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }
);

// Notifications
adminRouter.get('/notifications', authenticate, async (req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { OR: [{ userId: req.user!.userId }, { userId: null }] },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    res.json({ success: true, notifications });
  } catch (err) {
    next(err);
  }
});

// Admin Dashboard Analytics
adminRouter.get('/admin/analytics', authenticate, authorize('ADMIN', 'SUPER_ADMIN'), async (_req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalCustomers,
      revenueAgg,
      todayAgg,
      monthAgg,
      bestSellers,
      recentOrders,
      ingredients,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: { in: ['PENDING', 'CONFIRMED', 'PREPARING', 'BAKING', 'DECORATION'] } } }),
      prisma.order.count({ where: { status: 'DELIVERED' } }),
      prisma.order.count({ where: { status: { in: ['CANCELLED', 'REFUNDED'] } } }),
      prisma.user.count({ where: { role: { name: 'CUSTOMER' } } }),
      prisma.order.aggregate({ where: { status: { not: 'CANCELLED' } }, _sum: { totalAmount: true } }),
      prisma.order.aggregate({
        where: { createdAt: { gte: startOfToday }, status: { not: 'CANCELLED' } },
        _sum: { totalAmount: true },
      }),
      prisma.order.aggregate({
        where: { createdAt: { gte: startOfMonth }, status: { not: 'CANCELLED' } },
        _sum: { totalAmount: true },
      }),
      prisma.product.findMany({
        orderBy: { salesCount: 'desc' },
        take: 5,
        select: { id: true, name: true, salesCount: true, basePrice: true },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: { user: { select: { name: true, email: true } } },
      }),
      prisma.ingredient.findMany(),
    ]);

    const lowStockIngredients = ingredients.filter(
      (i) => Number(i.currentStock) <= Number(i.lowStockThreshold)
    );

    res.json({
      success: true,
      analytics: {
        totalRevenue: Number(revenueAgg._sum.totalAmount || 0),
        todaySales: Number(todayAgg._sum.totalAmount || 0),
        monthlySales: Number(monthAgg._sum.totalAmount || 0),
        totalOrders,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        totalCustomers,
        bestSellers,
        lowStockIngredients,
        recentOrders,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Admin Customers
adminRouter.get('/admin/customers', authenticate, authorize('ADMIN', 'SUPER_ADMIN'), async (_req, res, next) => {
  try {
    const customers = await prisma.user.findMany({
      where: { role: { name: 'CUSTOMER' } },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        loyaltyPoints: true,
        isActive: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, customers });
  } catch (err) {
    next(err);
  }
});
