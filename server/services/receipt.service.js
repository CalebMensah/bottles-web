import PDFDocument from 'pdfkit';

const CURRENCY = 'GHS';
const PAGE_MARGIN = 40;

export const generateReceiptPdf = (order) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A5', margin: PAGE_MARGIN });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const contentWidth = doc.page.width - PAGE_MARGIN * 2;

    // Header
    doc.fontSize(18).font('Helvetica-Bold').text('Your Bottle Shop', PAGE_MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });
    doc.fontSize(9).font('Helvetica').text('Accra, Ghana', PAGE_MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });
    doc.moveDown(1);
    doc.fontSize(12).font('Helvetica-Bold').text('RECEIPT', PAGE_MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });
    doc.moveDown(0.5);

    // Order meta
    doc.x = PAGE_MARGIN;
    doc.fontSize(9).font('Helvetica');
    doc.text(`Receipt No: ${order.order_number}`, PAGE_MARGIN, doc.y, { width: contentWidth });
    doc.text(`Date: ${new Date(order.created_at).toLocaleString('en-GB')}`, PAGE_MARGIN, doc.y, { width: contentWidth });
    doc.text(`Channel: ${order.channel === 'online' ? 'Online Order' : 'In-Store Purchase'}`, PAGE_MARGIN, doc.y, { width: contentWidth });
    doc.text(`Payment Method: ${formatPaymentMethod(order.payment_method)}`, PAGE_MARGIN, doc.y, { width: contentWidth });
    if (order.customer_name) doc.text(`Customer: ${order.customer_name}`, PAGE_MARGIN, doc.y, { width: contentWidth });
    if (order.served_by_name) doc.text(`Served By: ${order.served_by_name}`, PAGE_MARGIN, doc.y, { width: contentWidth });
    doc.moveDown(0.8);
    drawLine(doc);

    // Line items table header
    const colX = { item: PAGE_MARGIN, qty: 240, price: 290, total: 350 };
    let headerY = doc.y + 6;
    doc.font('Helvetica-Bold').fontSize(9);
    doc.text('Item', colX.item, headerY, { width: colX.qty - colX.item - 8 });
    doc.text('Qty', colX.qty, headerY, { width: colX.price - colX.qty - 4 });
    doc.text('Price', colX.price, headerY, { width: colX.total - colX.price - 4 });
    doc.text('Total', colX.total, headerY, { width: doc.page.width - PAGE_MARGIN - colX.total, align: 'right' });
    doc.y = headerY + 14;
    drawLine(doc);

    // Line items
    doc.font('Helvetica').fontSize(9);
    order.order_items.forEach((item) => {
      const rowY = doc.y + 5;
      const itemLabel = `${item.product_name} (${item.size_label})`;
      doc.text(itemLabel, colX.item, rowY, { width: colX.qty - colX.item - 8 });
      const rowHeight = doc.heightOfString(itemLabel, { width: colX.qty - colX.item - 8 });

      doc.text(String(item.quantity), colX.qty, rowY, { width: colX.price - colX.qty - 4 });
      doc.text(formatMoney(item.unit_price), colX.price, rowY, { width: colX.total - colX.price - 4 });
      doc.text(formatMoney(item.line_total), colX.total, rowY, {
        width: doc.page.width - PAGE_MARGIN - colX.total,
        align: 'right',
      });

      doc.y = rowY + Math.max(rowHeight, 12) + 4;
    });

    drawLine(doc);
    doc.moveDown(0.5);

    // Totals
    doc.font('Helvetica').fontSize(9);
    doc.text(`Subtotal: ${formatMoney(order.subtotal)}`, PAGE_MARGIN, doc.y, {
      width: contentWidth,
      align: 'right',
    });

    doc.font('Helvetica-Bold').fontSize(11);
    doc.text(`TOTAL: ${formatMoney(order.total)}`, PAGE_MARGIN, doc.y + 4, {
      width: contentWidth,
      align: 'right',
    });

    doc.moveDown(1.5);
    doc.font('Helvetica').fontSize(8);
    doc.text('Thank you for your purchase!', PAGE_MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });
    doc.text(`Status: ${order.status.toUpperCase()}`, PAGE_MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });

    doc.end();
  });
};

const drawLine = (doc) => {
  doc
    .moveTo(PAGE_MARGIN, doc.y)
    .lineTo(doc.page.width - PAGE_MARGIN, doc.y)
    .strokeColor('#cccccc')
    .stroke();
  doc.moveDown(0.4);
};

const formatMoney = (amount) => `${CURRENCY} ${Number(amount).toFixed(2)}`;

const formatPaymentMethod = (method) => {
  const labels = {
    paystack: 'Online Payment',
    cash: 'Cash',
    card: 'Card',
    card_terminal: 'Card (terminal)',
    mobile_money: 'Mobile Money',
  };
  return labels[method] || method;
};