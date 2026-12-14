import PDFDocument from "pdfkit";

const COMPANY = {
  name: process.env.COMPANY_NAME || "Jay Ganesh Auto Cars",
  tagline: process.env.COMPANY_TAGLINE || "Premium pre-owned & new cars",
  address: process.env.COMPANY_ADDRESS || "Opp. Hotel Krishna Park, Rajkot - 360003",
  phone: process.env.COMPANY_PHONE || "+91 78744 33410",
  email: process.env.COMPANY_EMAIL || "admin@jayganesh.com",
  gstin: process.env.COMPANY_GSTIN || "24ABCDE1234F1Z5",
};

const COLORS = {
  red: "#dc2626",
  ink: "#111827",
  body: "#374151",
  muted: "#6b7280",
  line: "#e5e7eb",
  soft: "#f8fafc",
  paid: "#15803d",
  unpaid: "#b91c1c",
  partial: "#b45309",
};

const KIND_LABELS = {
  car: "Vehicle",
  product: "Product",
  service: "Service",
  custom: "Item",
};

const MARGIN = 40;
const PAGE_BOTTOM = 760;

const money = (value) => {
  const number = Number(value) || 0;
  return `Rs. ${number.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
};

const formatDate = (value) => {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const statusText = (invoice) => {
  if (invoice.status === "cancelled") return "CANCELLED";
  return String(invoice.paymentStatus || "unpaid").toUpperCase();
};

const statusColor = (invoice) => {
  if (invoice.status === "cancelled") return COLORS.unpaid;
  if (invoice.paymentStatus === "paid") return COLORS.paid;
  if (invoice.paymentStatus === "partial") return COLORS.partial;
  return COLORS.unpaid;
};

/**
 * Render a customer-wise tax invoice as an A4 PDF and return the buffer.
 * Standard PDF fonts only cover WinAnsi, so amounts use "Rs." instead of the
 * rupee glyph to keep every character printable.
 */
export function buildInvoicePdf(invoice) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: MARGIN,
      bufferPages: true,
      info: {
        Title: `Invoice ${invoice.invoiceNumber}`,
        Author: COMPANY.name,
        Subject: `Tax invoice for ${invoice.customer?.name || "customer"}`,
      },
    });

    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    try {
      render(doc, invoice);
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

function render(doc, invoice) {
  const width = doc.page.width - MARGIN * 2;

  doc.font("Helvetica");

  // ---------- Header ----------
  const headerY = MARGIN;
  doc
    .fillColor(COLORS.red)
    .font("Helvetica-Bold")
    .fontSize(19)
    .text(COMPANY.name, MARGIN, headerY, { width: width - 190 });
  doc
    .fillColor(COLORS.body)
    .font("Helvetica")
    .fontSize(8.5)
    .text(COMPANY.tagline, MARGIN, headerY + 24, { width: width - 190 });
  doc.text(`${COMPANY.address}  |  Sales Helpline: ${COMPANY.phone}`, { width: width - 190 });
  doc.text(`Email: ${COMPANY.email}  |  GSTIN: ${COMPANY.gstin}`, { width: width - 190 });

  const metaX = MARGIN + width - 190;
  doc
    .fillColor(COLORS.red)
    .font("Helvetica-Bold")
    .fontSize(9)
    .text("TAX INVOICE", metaX, headerY, { width: 190, align: "right" });
  doc
    .fillColor(COLORS.ink)
    .fontSize(14)
    .text(invoice.invoiceNumber || "INVOICE", metaX, headerY + 13, { width: 190, align: "right" });
  doc
    .fillColor(COLORS.muted)
    .font("Helvetica")
    .fontSize(8)
    .text(`Date: ${formatDate(invoice.date)}`, metaX, headerY + 34, { width: 190, align: "right" })
    .text(`Salesperson: ${invoice.salesperson || "-"}`, { width: 190, align: "right" });

  const dividerY = headerY + 74;
  doc
    .moveTo(MARGIN, dividerY)
    .lineTo(MARGIN + width, dividerY)
    .lineWidth(2)
    .strokeColor(COLORS.red)
    .stroke();

  // ---------- Billed to / payment status ----------
  const partiesY = dividerY + 14;
  const leftWidth = width * 0.56;
  const rightX = MARGIN + width * 0.64;
  const rightWidth = width * 0.36;

  const label = (text, x, y, w) =>
    doc
      .fillColor(COLORS.muted)
      .font("Helvetica-Bold")
      .fontSize(7)
      .text(text.toUpperCase(), x, y, { width: w, characterSpacing: 0.6 });

  label("Billed to", MARGIN, partiesY, leftWidth);
  let leftY = partiesY + 11;
  doc
    .fillColor(COLORS.ink)
    .font("Helvetica-Bold")
    .fontSize(11)
    .text(invoice.customer?.name || "Customer", MARGIN, leftY, { width: leftWidth });
  leftY = doc.y + 2;

  const customerLines = [
    invoice.customer?.phone,
    invoice.customer?.email,
    invoice.customer?.address,
    invoice.customer?.gstin ? `GSTIN: ${invoice.customer.gstin}` : "",
  ].filter(Boolean);

  doc.fillColor(COLORS.body).font("Helvetica").fontSize(8.5);
  for (const line of customerLines) {
    doc.text(line, MARGIN, leftY, { width: leftWidth });
    leftY = doc.y + 1;
  }

  label("Payment status", rightX, partiesY, rightWidth);
  doc
    .fillColor(statusColor(invoice))
    .font("Helvetica-Bold")
    .fontSize(12)
    .text(statusText(invoice), rightX, partiesY + 12, { width: rightWidth });
  doc
    .fillColor(COLORS.body)
    .font("Helvetica")
    .fontSize(8.5)
    .text(`Paid: ${money(invoice.paidAmount)}`, rightX, partiesY + 30, { width: rightWidth })
    .text(`Balance: ${money(invoice.balance)}`, rightX, partiesY + 42, { width: rightWidth });

  const rightY = partiesY + 58;

  // ---------- Item table ----------
  const columns = [
    { key: "index", x: MARGIN, width: 20, align: "left" },
    { key: "desc", x: MARGIN + 20, width: 210, align: "left" },
    { key: "qty", x: MARGIN + 230, width: 38, align: "right" },
    { key: "rate", x: MARGIN + 268, width: 70, align: "right" },
    { key: "tax", x: MARGIN + 338, width: 42, align: "right" },
    { key: "discount", x: MARGIN + 380, width: 58, align: "right" },
    { key: "amount", x: MARGIN + 438, width: 77, align: "right" },
  ];

  let tableY = Math.max(leftY, rightY) + 18;
  tableY = drawTableHeader(doc, columns, tableY);

  const items = invoice.items || [];
  items.forEach((item, index) => {
    doc.font("Helvetica-Bold").fontSize(8.6);
    const nameHeight = Math.min(22, doc.heightOfString(item.name || "-", { width: 202 }));
    const subText = [KIND_LABELS[item.kind] || item.kind, item.description]
      .filter(Boolean)
      .join(" - ");
    doc.font("Helvetica").fontSize(7.2);
    const subHeight = subText ? Math.min(18, doc.heightOfString(subText, { width: 202 })) : 0;
    const rowHeight = Math.max(24, nameHeight + subHeight + 10);

    if (tableY + rowHeight > PAGE_BOTTOM) {
      doc.addPage();
      tableY = drawTableHeader(doc, columns, MARGIN);
    }

    const rowY = tableY;

    doc
      .fillColor(COLORS.muted)
      .font("Helvetica")
      .fontSize(8)
      .text(String(index + 1), columns[0].x + 4, rowY + 6, {
        width: columns[0].width - 8,
        align: "left",
      });

    doc
      .fillColor(COLORS.ink)
      .font("Helvetica-Bold")
      .fontSize(8.6)
      .text(item.name || "-", columns[1].x + 4, rowY + 5, {
        width: columns[1].width - 8,
        height: nameHeight + 1,
        ellipsis: true,
      });

    if (subText) {
      doc
        .fillColor(COLORS.muted)
        .font("Helvetica")
        .fontSize(7.2)
        .text(subText, columns[1].x + 4, rowY + 5 + nameHeight + 1, {
          width: columns[1].width - 8,
          height: subHeight + 1,
          ellipsis: true,
        });
    }

    const numericCells = [
      [1, String(item.quantity ?? 1)],
      [2, money(item.unitPrice)],
      [3, `${item.taxRate || 0}%`],
      [4, money(item.discount)],
      [5, money(item.lineTotal)],
    ];

    numericCells.forEach(([columnIndex, value], cellIndex) => {
      const column = columns[columnIndex + 1];
      doc
        .fillColor(cellIndex === numericCells.length - 1 ? COLORS.ink : COLORS.body)
        .font(cellIndex === numericCells.length - 1 ? "Helvetica-Bold" : "Helvetica")
        .fontSize(8.2)
        .text(value, column.x + 2, rowY + 6, {
          width: column.width - 4,
          align: "right",
        });
    });

    doc
      .moveTo(MARGIN, rowY + rowHeight)
      .lineTo(MARGIN + width, rowY + rowHeight)
      .lineWidth(0.5)
      .strokeColor(COLORS.line)
      .stroke();

    tableY += rowHeight;
  });

  // ---------- Totals ----------
  const totalsWidth = 228;
  const totalsX = MARGIN + width - totalsWidth;
  if (tableY + 130 > PAGE_BOTTOM) {
    doc.addPage();
    tableY = MARGIN;
  } else {
    tableY += 12;
  }

  const totalRows = [
    ["Subtotal", money(invoice.subtotal)],
    ["Discount", `- ${money(invoice.discountTotal)}`],
    ["GST", money(invoice.taxTotal)],
    ["Round off", money(invoice.roundOff)],
  ];

  const totalsHeight = totalRows.length * 16 + 30 + 34;
  doc
    .rect(totalsX, tableY, totalsWidth, totalsHeight)
    .lineWidth(0.7)
    .fillAndStroke(COLORS.soft, COLORS.line);

  let rowY = tableY + 9;
  doc.font("Helvetica").fontSize(8.4);
  totalRows.forEach(([labelText, value]) => {
    doc
      .fillColor(COLORS.muted)
      .text(labelText, totalsX + 10, rowY, { width: 100, align: "left" });
    doc
      .fillColor(COLORS.body)
      .text(value, totalsX + totalsWidth - 118, rowY, { width: 108, align: "right" });
    rowY += 16;
  });

  doc
    .moveTo(totalsX + 8, rowY + 2)
    .lineTo(totalsX + totalsWidth - 8, rowY + 2)
    .lineWidth(0.7)
    .strokeColor(COLORS.line)
    .stroke();

  rowY += 8;
  doc
    .fillColor(COLORS.ink)
    .font("Helvetica-Bold")
    .fontSize(10)
    .text("Total", totalsX + 10, rowY, { width: 100, align: "left" });
  doc
    .fillColor(COLORS.red)
    .fontSize(12)
    .text(money(invoice.total), totalsX + 110, rowY - 1, { width: 108, align: "right" });

  rowY += 20;
  doc.font("Helvetica").fontSize(8.2);
  doc
    .fillColor(COLORS.muted)
    .text("Paid", totalsX + 10, rowY, { width: 100, align: "left" });
  doc
    .fillColor(COLORS.paid)
    .text(money(invoice.paidAmount), totalsX + 110, rowY, { width: 108, align: "right" });

  rowY += 14;
  doc
    .fillColor(COLORS.muted)
    .text("Balance", totalsX + 10, rowY, { width: 100, align: "left" });
  doc
    .fillColor(invoice.balance > 0 ? COLORS.unpaid : COLORS.paid)
    .text(money(invoice.balance), totalsX + 110, rowY, { width: 108, align: "right" });

  const totalsBottom = tableY + totalsHeight;

  // ---------- Payment history ----------
  let cursorY = totalsBottom + 18;
  const payments = invoice.payments || [];

  if (payments.length > 0) {
    if (cursorY + 60 > PAGE_BOTTOM) {
      doc.addPage();
      cursorY = MARGIN;
    }

    doc
      .fillColor(COLORS.ink)
      .font("Helvetica-Bold")
      .fontSize(9)
      .text("Payments received", MARGIN, cursorY, { width: width });
    cursorY = doc.y + 6;

    const payColumns = [
      { x: MARGIN, width: 70, align: "left" },
      { x: MARGIN + 70, width: 90, align: "left" },
      { x: MARGIN + 160, width: 255, align: "left" },
      { x: MARGIN + 415, width: 100, align: "right" },
    ];

    doc
      .rect(MARGIN, cursorY, width, 18)
      .fillColor("#f1f5f9")
      .fill();
    doc.fillColor(COLORS.muted).font("Helvetica-Bold").fontSize(7.2);
    ["Date", "Method", "Reference", "Amount"].forEach((text, index) => {
      doc.text(text.toUpperCase(), payColumns[index].x + 5, cursorY + 5, {
        width: payColumns[index].width - 10,
        align: payColumns[index].align,
      });
    });
    cursorY += 18;

    doc.font("Helvetica").fontSize(8);
    payments.forEach((payment) => {
      if (cursorY + 18 > PAGE_BOTTOM) {
        doc.addPage();
        cursorY = MARGIN;
      }
      const values = [
        formatDate(payment.date),
        payment.method || "Cash",
        payment.reference || "-",
        money(payment.amount),
      ];
      values.forEach((value, index) => {
        doc
          .fillColor(index === values.length - 1 ? COLORS.ink : COLORS.body)
          .font(index === values.length - 1 ? "Helvetica-Bold" : "Helvetica")
          .text(value, payColumns[index].x + 5, cursorY + 5, {
            width: payColumns[index].width - 10,
            align: payColumns[index].align,
            ellipsis: true,
            height: 12,
          });
      });
      doc
        .moveTo(MARGIN, cursorY + 18)
        .lineTo(MARGIN + width, cursorY + 18)
        .lineWidth(0.4)
        .strokeColor(COLORS.line)
        .stroke();
      cursorY += 18;
    });
  }

  // ---------- Notes / terms / signature ----------
  let notesY = cursorY + 18;
  if (notesY + 100 > PAGE_BOTTOM) {
    doc.addPage();
    notesY = MARGIN;
  }

  if (invoice.notes) {
    doc
      .fillColor(COLORS.muted)
      .font("Helvetica-Bold")
      .fontSize(7)
      .text("NOTES", MARGIN, notesY, { width: 300 });
    doc
      .fillColor(COLORS.body)
      .font("Helvetica")
      .fontSize(8.2)
      .text(invoice.notes, MARGIN, notesY + 10, {
        width: 300,
        height: 48,
        ellipsis: true,
      });
    notesY = doc.y + 8;
  }

  doc
    .fillColor(COLORS.muted)
    .font("Helvetica")
    .fontSize(7.2)
    .text(
      "Goods once sold will not be taken back. Warranty as per manufacturer terms. This is a computer generated invoice.",
      MARGIN,
      notesY,
      { width: 320 }
    );

  const signY = Math.min(PAGE_BOTTOM - 16, Math.max(doc.y + 24, PAGE_BOTTOM - 42));
  doc
    .fillColor(COLORS.muted)
    .fontSize(7.5)
    .text("Customer signature", MARGIN, signY, { width: 150 })
    .text(`For ${COMPANY.name}`, MARGIN + width - 180, signY, {
      width: 180,
      align: "right",
    });
  doc
    .moveTo(MARGIN + width - 180, signY - 6)
    .lineTo(MARGIN + width, signY - 6)
    .lineWidth(0.5)
    .strokeColor(COLORS.line)
    .stroke();

  // ---------- Page footer ----------
  const range = doc.bufferedPageRange();
  for (let index = 0; index < range.count; index += 1) {
    doc.switchToPage(range.start + index);
    doc
      .fillColor("#9ca3af")
      .font("Helvetica")
      .fontSize(7)
      .text(
        `${COMPANY.name} - ${invoice.invoiceNumber} - Page ${index + 1} of ${range.count}`,
        MARGIN,
        doc.page.height - 52,
        { width, align: "center", lineBreak: false }
      );
  }
}

function drawTableHeader(doc, columns, startY) {
  const width = doc.page.width - MARGIN * 2;
  doc.rect(MARGIN, startY, width, 20).fillColor("#f1f5f9").fill();

  const headers = ["#", "Description", "Qty", "Rate", "Tax", "Disc.", "Amount"];
  doc.fillColor(COLORS.muted).font("Helvetica-Bold").fontSize(7);
  headers.forEach((text, index) => {
    doc.text(text.toUpperCase(), columns[index].x + 4, startY + 6, {
      width: columns[index].width - 8,
      align: columns[index].align,
    });
  });

  doc
    .moveTo(MARGIN, startY + 20)
    .lineTo(MARGIN + width, startY + 20)
    .lineWidth(0.7)
    .strokeColor(COLORS.line)
    .stroke();

  return startY + 20;
}

export default buildInvoicePdf;
