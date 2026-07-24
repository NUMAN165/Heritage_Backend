import PDFDocument from 'pdfkit';
import { IBooking } from '../models/Booking.js';
import { IHeritageSite } from '../models/HeritageSite.js';
import { generateQRCodeDataUrl } from './qrService.js';

export const generateTicketPdfBuffer = async (
  booking: IBooking,
  site: IHeritageSite
): Promise<Buffer> => {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers: Buffer[] = [];

      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      // Header Branding
      doc.rect(0, 0, doc.page.width, 100).fill('#0A192F');
      
      doc
        .fillColor('#D4AF37')
        .fontSize(24)
        .font('Helvetica-Bold')
        .text('HERITAGE PASS INDIA', 40, 30);

      doc
        .fillColor('#FFFFFF')
        .fontSize(10)
        .font('Helvetica')
        .text('ARCHAEOLOGICAL SURVEY OF INDIA OFFICIAL E-TICKET', 40, 60);

      // Booking Reference Badge
      doc
        .fillColor('#D4AF37')
        .fontSize(12)
        .font('Helvetica-Bold')
        .text(`PASS REF: ${booking.bookingReference}`, 400, 40, { align: 'right' });

      doc.moveDown(4);

      // Site Title & Location
      doc
        .fillColor('#1E293B')
        .fontSize(18)
        .font('Helvetica-Bold')
        .text(site.name, 40, 120);

      doc
        .fillColor('#64748B')
        .fontSize(11)
        .font('Helvetica')
        .text(`${site.location.city}, ${site.location.state} | ${site.category}`, 40, 142);

      // Booking Info Box
      doc.rect(40, 165, 515, 60).fillAndStroke('#F8FAFC', '#E2E8F0');
      
      doc.fillColor('#0F172A').fontSize(10).font('Helvetica-Bold');
      doc.text('Visit Date:', 55, 178);
      doc.text('Time Slot:', 200, 178);
      doc.text('Total Amount:', 380, 178);

      doc.font('Helvetica').fillColor('#334155');
      const visitDateFormatted = new Date(booking.visitDate).toLocaleDateString('en-IN', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
      doc.text(visitDateFormatted, 55, 195);
      doc.text(booking.timeSlot, 200, 195);
      doc.text(`₹ ${booking.totalAmount} INR`, 380, 195);

      // QR Code
      const qrDataUrl = await generateQRCodeDataUrl(booking.bookingReference);
      const base64Data = qrDataUrl.replace(/^data:image\/png;base64,/, '');
      const qrBuffer = Buffer.from(base64Data, 'base64');

      doc.image(qrBuffer, 410, 245, { width: 130, height: 130 });
      doc
        .fillColor('#64748B')
        .fontSize(8)
        .font('Helvetica')
        .text('Scan at Entry Gate', 410, 380, { width: 130, align: 'center' });

      // Visitor Table Header
      doc.fillColor('#0F172A').fontSize(12).font('Helvetica-Bold').text('Visitor Breakdown', 40, 245);
      
      let y = 270;
      doc.rect(40, y, 350, 20).fill('#F1F5F9');
      doc.fillColor('#334155').fontSize(9).font('Helvetica-Bold');
      doc.text('Name', 50, y + 5);
      doc.text('Age/Gender', 160, y + 5);
      doc.text('Nationality', 240, y + 5);
      doc.text('ID Proof', 310, y + 5);

      y += 20;
      doc.font('Helvetica').fontSize(9).fillColor('#475569');
      booking.visitors.forEach((visitor) => {
        doc.text(visitor.name, 50, y + 5);
        doc.text(`${visitor.age} yrs / ${visitor.gender[0]}`, 160, y + 5);
        doc.text(visitor.nationality, 240, y + 5);
        doc.text(`${visitor.idProofType} (${visitor.idProofNumber.slice(-4)})`, 310, y + 5);
        y += 20;
      });

      // Guidelines & Rules
      doc.moveDown(3);
      const rulesY = Math.max(y + 30, 420);
      doc.rect(40, rulesY, 515, 90).fill('#FEF3C7');
      doc.fillColor('#92400E').fontSize(10).font('Helvetica-Bold').text('Important Monument Guidelines:', 50, rulesY + 10);
      doc.fillColor('#B45309').fontSize(8).font('Helvetica');
      doc.text('1. Please carry a valid original Government Photo ID matching the registered ID details.', 50, rulesY + 28);
      doc.text('2. Entry is valid strictly for the specified visit date and time slot.', 50, rulesY + 42);
      doc.text('3. Possession of arms, inflammable objects, and plastic bottles may be restricted.', 50, rulesY + 56);
      doc.text('4. Tickets are non-transferable and non-refundable once issued.', 50, rulesY + 70);

      // Footer
      doc
        .fillColor('#94A3B8')
        .fontSize(8)
        .font('Helvetica')
        .text('System Generated E-Ticket — Archaeological Survey of India (ASI)', 40, 780, {
          align: 'center',
          width: 515,
        });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};
