import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

const transporter =
  env.smtpHost && env.smtpUser && env.smtpPass
    ? nodemailer.createTransport({
        host: env.smtpHost,
        port: env.smtpPort,
        secure: env.smtpPort === 465,
        auth: {
          user: env.smtpUser,
          pass: env.smtpPass,
        },
      })
    : null;

export async function sendEmail(options: EmailOptions): Promise<void> {
  if (!transporter) {
    console.info(`[EMAIL:DEV] To=${options.to} | Subject=${options.subject}`);
    return;
  }

  await transporter.sendMail({
    from: env.emailFrom,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
  });
}

export async function sendOrderConfirmationEmail(
  to: string,
  orderNumber: string,
  totalAmount: string,
  customerName: string
) {
  await sendEmail({
    to,
    subject: `Order Confirmed: ${orderNumber} — Maison Crème Patisserie`,
    html: `
      <div style="font-family: Georgia, serif; color: #2B1816; background: #FCF8F3; padding: 32px;">
        <h2 style="color: #4A2C2A;">Thank you for your order, ${customerName}!</h2>
        <p>Your artisanal cake order <strong>${orderNumber}</strong> has been received.</p>
        <p><strong>Total Amount:</strong> ₹${totalAmount}</p>
        <p>You can track your cake's baking and delivery progress anytime in your Maison Crème dashboard.</p>
        <p style="color: #C88A7B;">Warmly,<br/>Maison Crème Patisserie</p>
      </div>
    `,
  });
}

export async function sendOrderStatusEmail(
  to: string,
  orderNumber: string,
  status: string
) {
  await sendEmail({
    to,
    subject: `Order Update (${status.replace(/_/g, ' ')}) — ${orderNumber}`,
    html: `
      <div style="font-family: Georgia, serif; color: #2B1816; background: #FCF8F3; padding: 32px;">
        <h2 style="color: #4A2C2A;">Order ${orderNumber} Status Update</h2>
        <p>Your order status is now: <strong>${status.replace(/_/g, ' ')}</strong>.</p>
        <p style="color: #C88A7B;">Maison Crème Patisserie</p>
      </div>
    `,
  });
}
