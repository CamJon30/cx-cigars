import { Resend } from 'resend';

// Email problems must never break an order, so this swallows errors.
// It deliberately logs no customer data.
export async function sendEmail(opts: { to: string | string[]; subject: string; text: string }) {
  if (!process.env.RESEND_API_KEY || !process.env.ORDER_FROM_EMAIL) {
    console.error('Email not sent: RESEND_API_KEY or ORDER_FROM_EMAIL is missing');
    return;
  }
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: process.env.ORDER_FROM_EMAIL,
      to: opts.to,
      subject: opts.subject,
      text: opts.text,
    });
    if (error) console.error('Email provider error:', error.message);
  } catch (e) {
    console.error('Email send failed:', e instanceof Error ? e.message : 'unknown error');
  }
}
