import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { AppError, UnauthorizedError } from '../utils/errors.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { sendEmail } from '../services/email.service.js';
import { logAudit } from '../services/audit.service.js';

export const authRouter = Router();

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  phone: z.string().min(8).max(20).optional(),
  referralCode: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

authRouter.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password, phone, referralCode } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
    }

    const customerRole = await prisma.role.findUnique({ where: { name: 'CUSTOMER' } });
    if (!customerRole) {
      throw new AppError('System roles not initialized. Run database seed.', 500, 'ROLES_MISSING');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verifyToken = crypto.randomBytes(24).toString('hex');
    const myReferral = `MC${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const user = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        passwordHash,
        phone,
        roleId: customerRole.id,
        emailVerifyToken: verifyToken,
        referralCode: myReferral,
        referredByCode: referralCode || null,
        loyaltyPoints: referralCode ? 100 : 50,
      },
      include: { role: true },
    });

    if (referralCode) {
      const referrer = await prisma.user.findUnique({ where: { referralCode } });
      if (referrer) {
        await prisma.user.update({
          where: { id: referrer.id },
          data: { loyaltyPoints: { increment: 100 } },
        });
        await prisma.loyaltyTransaction.create({
          data: {
            userId: referrer.id,
            points: 100,
            type: 'REFERRAL_BONUS',
            description: `Referral bonus for inviting ${name}`,
          },
        });
      }
    }

    await sendEmail({
      to: user.email,
      subject: 'Welcome to Maison Crème Patisserie — Verify Your Email',
      html: `<p>Welcome ${user.name}! Verify your email with token: <strong>${verifyToken}</strong></p>`,
    });

    const accessToken = signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role.name,
      permissions: (user.role.permissions as string[]) || [],
    });
    const refreshToken = signRefreshToken(user.id);
    const refreshHash = await bcrypt.hash(refreshToken, 10);
    await prisma.user.update({ where: { id: user.id }, data: { refreshTokenHash: refreshHash } });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      success: true,
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role.name,
        loyaltyPoints: user.loyaltyPoints,
        referralCode: user.referralCode,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: { role: true },
    });

    if (!user || !user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedError('Invalid email or password');
    }
    if (!user.isActive) {
      throw new UnauthorizedError('Account is deactivated');
    }

    const accessToken = signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role.name,
      permissions: (user.role.permissions as string[]) || [],
    });
    const refreshToken = signRefreshToken(user.id);
    const refreshHash = await bcrypt.hash(refreshToken, 10);
    await prisma.user.update({ where: { id: user.id }, data: { refreshTokenHash: refreshHash } });

    await logAudit({ userId: user.id, action: 'LOGIN', entity: 'User', entityId: user.id, ipAddress: req.ip });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      success: true,
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role.name,
        loyaltyPoints: user.loyaltyPoints,
        referralCode: user.referralCode,
        isEmailVerified: user.isEmailVerified,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/refresh', async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!token) throw new UnauthorizedError('Refresh token missing');

    const decoded = verifyRefreshToken(token);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: { role: true },
    });

    if (!user || !user.refreshTokenHash || !(await bcrypt.compare(token, user.refreshTokenHash))) {
      throw new UnauthorizedError('Invalid refresh session');
    }

    const accessToken = signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role.name,
      permissions: (user.role.permissions as string[]) || [],
    });
    const newRefresh = signRefreshToken(user.id);
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: await bcrypt.hash(newRefresh, 10) },
    });

    res.cookie('refreshToken', newRefresh, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ success: true, accessToken });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', authenticate, async (req, res, next) => {
  try {
    if (req.user) {
      await prisma.user.update({
        where: { id: req.user.userId },
        data: { refreshTokenHash: null },
      });
    }
    res.clearCookie('refreshToken');
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/forgot-password', validateBody(z.object({ email: z.string().email() })), async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { email: req.body.email.toLowerCase().trim() } });
    if (user) {
      const token = crypto.randomBytes(24).toString('hex');
      const expires = new Date(Date.now() + 60 * 60 * 1000);
      await prisma.user.update({
        where: { id: user.id },
        data: { resetPasswordToken: token, resetPasswordExpires: expires },
      });
      await sendEmail({
        to: user.email,
        subject: 'Maison Crème — Reset Your Password',
        html: `<p>Use this reset token within 1 hour: <strong>${token}</strong></p>`,
      });
    }
    res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
  } catch (err) {
    next(err);
  }
});

authRouter.post(
  '/reset-password',
  validateBody(z.object({ token: z.string().min(10), password: z.string().min(8) })),
  async (req, res, next) => {
    try {
      const user = await prisma.user.findFirst({
        where: {
          resetPasswordToken: req.body.token,
          resetPasswordExpires: { gt: new Date() },
        },
      });
      if (!user) throw new AppError('Invalid or expired reset token', 400, 'INVALID_TOKEN');

      await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: await bcrypt.hash(req.body.password, 10),
          resetPasswordToken: null,
          resetPasswordExpires: null,
        },
      });
      res.json({ success: true, message: 'Password updated successfully' });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post('/verify-email', validateBody(z.object({ token: z.string().min(10) })), async (req, res, next) => {
  try {
    const user = await prisma.user.findFirst({ where: { emailVerifyToken: req.body.token } });
    if (!user) throw new AppError('Invalid verification token', 400, 'INVALID_TOKEN');

    await prisma.user.update({
      where: { id: user.id },
      data: { isEmailVerified: true, emailVerifyToken: null },
    });
    res.json({ success: true, message: 'Email verified successfully' });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatarUrl: true,
        dateOfBirth: true,
        loyaltyPoints: true,
        referralCode: true,
        isEmailVerified: true,
        preferences: true,
        notificationSettings: true,
        role: { select: { name: true } },
      },
    });
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
});
