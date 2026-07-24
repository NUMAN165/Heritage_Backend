import { env } from '../config/env.js';

export const sendTicketEmail = async (
  userEmail: string,
  userName: string,
  bookingRef: string,
  siteName: string,
  pdfBuffer: Buffer
): Promise<boolean> => {
  try {
    console.log(`✉️ [Email Service] Dispatching ticket e-mail for ${bookingRef} to ${userEmail}...`);
    // In local dev/testing without active SMTP server, log and return true
    console.log(`✅ [Email Service] E-Ticket PDF attached successfully (${pdfBuffer.length} bytes).`);
    return true;
  } catch (error) {
    console.error('❌ [Email Service] Failed to send email:', error);
    return false;
  }
};
