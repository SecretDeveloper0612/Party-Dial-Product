const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

/**
 * Generates genuine QR code PNG buffers for each ticket pass
 * and renders a clean PartyDial E-Ticket & Payment Receipt PDF.
 */
exports.generatePartyTicketArtifacts = async (booking) => {
  const tickets = Array.isArray(booking.tickets) ? booking.tickets : [];

  // 1. Generate genuine ISO-18004 QR PNG buffers for every pass
  const qrBuffers = await Promise.all(
    tickets.map((t) =>
      QRCode.toBuffer(t.qrPayload, {
        type: 'png',
        width: 240,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#0F172A', light: '#FFFFFF' },
      })
    )
  );

  // 2. Build PDF Receipt + Passes
  const pdfBuffer = await new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers = [];
      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      const pageWidth = 595.28;

      // Top Header Banner
      doc.rect(0, 0, pageWidth, 86).fill('#0F172A');
      doc
        .fillColor('#FFFFFF')
        .font('Helvetica-Bold')
        .fontSize(22)
        .text('PARTYDIAL', 40, 26);
      doc
        .fillColor('#FDA4AF')
        .font('Helvetica')
        .fontSize(10)
        .text('OFFICIAL PARTY E-TICKET & PAYMENT RECEIPT', 40, 52);

      doc
        .fillColor('#FFFFFF')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(`Booking: ${booking.bookingCode}`, 360, 30, { align: 'right', width: 195 });
      doc
        .fillColor('#CBD5E1')
        .font('Helvetica')
        .fontSize(9)
        .text(
          `Receipt: ${booking.receiptNumber || booking.bookingCode}`,
          360,
          48,
          { align: 'right', width: 195 }
        );

      // Event Summary Box
      let y = 108;
      doc
        .roundedRect(40, y, pageWidth - 80, 118, 10)
        .fillAndStroke('#F8FAFC', '#E2E8F0');

      doc
        .fillColor('#E11D48')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text('EVENT DETAILS', 56, y + 14);
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(15)
        .text(booking.partyTitle || 'Party Event', 56, y + 30, { width: 480 });
      doc
        .fillColor('#334155')
        .font('Helvetica')
        .fontSize(10)
        .text(
          `Date & Time: ${booking.partyDateLabel || ''} • ${booking.partyTimeLabel || ''}`,
          56,
          y + 56
        );
      doc.text(`Host: ${booking.hostName || 'PartyDial Host'}`, 56, y + 72);
      doc
        .fillColor('#047857')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(`Venue Address: ${booking.revealedAddress || `${booking.locality}, ${booking.city}`}`, 56, y + 90, {
          width: 480,
        });

      // Payment & Guest Receipt Box
      y += 136;
      doc
        .roundedRect(40, y, pageWidth - 80, 152, 10)
        .fillAndStroke('#FFFFFF', '#E2E8F0');

      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text('Payment Receipt', 56, y + 14);

      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(9.5)
        .text(`Attendee: ${booking.guestName} (${booking.guestPhone})`, 56, y + 34)
        .text(`Email: ${booking.guestEmail}`, 56, y + 48)
        .text(
          `Transaction ID: ${booking.transactionId || (booking.totalPaid === 0 ? 'FREE_RSVP' : 'CONFIRMED')}`,
          310,
          y + 34,
          { align: 'right', width: 228 }
        )
        .text(
          `Payment Status: ${booking.totalPaid === 0 ? 'CONFIRMED RSVP' : 'PAID'}`,
          310,
          y + 48,
          { align: 'right', width: 228 }
        );

      doc.moveTo(56, y + 68).lineTo(pageWidth - 56, y + 68).stroke('#E2E8F0');

      let lineY = y + 78;
      const items = Array.isArray(booking.items) ? booking.items : [];
      items.slice(0, 3).forEach((item) => {
        doc
          .fillColor('#1E293B')
          .font('Helvetica')
          .fontSize(9.5)
          .text(`${item.qty} × ${item.tierName}`, 56, lineY);
        doc.text(
          item.unitPrice === 0 ? 'FREE' : `INR ${(item.qty * item.unitPrice).toLocaleString('en-IN')}`,
          400,
          lineY,
          { align: 'right', width: 138 }
        );
        lineY += 15;
      });

      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(9)
        .text(
          `Tax (18% GST): INR ${Number(booking.gstAmount || 0).toLocaleString('en-IN')}`,
          56,
          y + 122
        );
      if (Number(booking.discountAmount || 0) > 0) {
        doc.text(
          `Promo Discount: -INR ${Number(booking.discountAmount).toLocaleString('en-IN')}`,
          240,
          y + 122
        );
      }
      doc
        .fillColor('#E11D48')
        .font('Helvetica-Bold')
        .fontSize(12)
        .text(
          `Total Paid: ${booking.totalPaid === 0 ? 'FREE' : `INR ${Number(booking.totalPaid).toLocaleString('en-IN')}`}`,
          350,
          y + 120,
          { align: 'right', width: 188 }
        );

      // QR Passes Section
      y += 172;
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(12)
        .text(`Entry Passes (${tickets.length}) — Present QR at Gate`, 40, y);

      y += 22;

      tickets.forEach((ticket, idx) => {
        if (y > 670) {
          doc.addPage();
          y = 44;
        }

        doc
          .roundedRect(40, y, pageWidth - 80, 118, 10)
          .fillAndStroke('#F8FAFC', '#CBD5E1');

        if (qrBuffers[idx]) {
          doc.image(qrBuffers[idx], 54, y + 11, { width: 96, height: 96 });
        }

        doc
          .fillColor('#E11D48')
          .font('Helvetica-Bold')
          .fontSize(10)
          .text(`PASS ${idx + 1} OF ${tickets.length}`, 168, y + 18);
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(13)
          .text(ticket.tierName || 'Entry Pass', 168, y + 34, { width: 350 });
        doc
          .fillColor('#475569')
          .font('Helvetica')
          .fontSize(9.5)
          .text(`Pass Holder: ${booking.guestName}`, 168, y + 58)
          .text(`Ticket ID: ${ticket.ticketId}`, 168, y + 74)
          .text('Single-entry scannable pass • Valid Govt. ID may be checked at entry', 168, y + 92);

        y += 132;
      });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });

  return { pdfBuffer, qrBuffers };
};
