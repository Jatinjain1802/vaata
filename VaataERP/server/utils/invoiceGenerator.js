const fs = require('fs');
const PDFDocument = require('pdfkit');
const path = require('path');
const { formatCurrency } = require('./format');

const generateInvoicePDF = async (order, filePath) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ size: 'A4', margin: 30, bufferPages: true }); // bufferPages for total page count if needed
            const stream = fs.createWriteStream(filePath);

            doc.pipe(stream);

            // --- ASSETS & HELPERS ---
            const logoPath = path.join(__dirname, '..', 'public', 'Vaata-logo.png');
            const fontRegular = 'Helvetica';
            const fontBold = 'Helvetica-Bold';
            const PAGE_HEIGHT = 841.89; // A4 height in points
            const MARGIN = 30;
            const FOOTER_HEIGHT = 300; // Approx height needed for footer (Tax, Bank, Terms)
            const MAX_Y = PAGE_HEIGHT - MARGIN;

            // Colors & Styles
            const black = '#000000';

            // Helper to draw cell text
            const drawCell = (text, x, y, width, align = 'left', font = fontRegular, size = 9) => {
                doc.font(font).fontSize(size).text(text, x + 2, y + 2, { // +2 for padding
                    width: width - 4,
                    align: align,
                    lineBreak: false,
                    ellipsis: true
                });
            };

            // --- HEADER FUNCTION ---
            const drawHeader = (yOffset = 30) => {
                let y = yOffset;

                // Title Box
                doc.lineWidth(2).rect(30, y, 535, 30).stroke();
                doc.lineWidth(1);
                doc.font(fontBold).fontSize(12).text('TAX INVOICE', 30, y + 10, {
                    align: 'center', width: 535, letterSpacing: 1
                });
                doc.font('Helvetica').fontSize(8).text('ORIGINAL FOR RECIPIENT', 400, y + 12, {
                    align: 'right', width: 160
                });
                y += 30;

                // Company & Invoice Details
                const row2Height = 110;
                doc.rect(30, y, 267.5, row2Height).stroke(); // Left

                // Logo
                if (fs.existsSync(logoPath)) {
                    doc.image(logoPath, 40, y + 35, { width: 50 });
                } else {
                    doc.font(fontBold).fontSize(14).text('VAATA', 40, y + 45);
                }

                const textX = 105;
                const textWidth = 185;
                let textY = y + 12;

                doc.font(fontBold).fontSize(10).text('VAATA SMART PRIVATE LIMITED', textX, textY, { width: textWidth });
                textY += 15;
                doc.font(fontRegular).fontSize(9).text('GSTIN: 33AADCC3678E1ZU', textX, textY, { width: textWidth });
                textY += 12;
                doc.font(fontBold).fontSize(9).text('PAN: AADCC3678E', textX, textY, { width: textWidth });
                textY += 12;
                doc.font(fontRegular).fontSize(8)
                    .text('Wescare Towers, 4th Floor, 16 Cenotaph Road, Teynampet, Chennai, TAMIL NADU, 600018', textX, textY, { width: textWidth });
                textY += 25;
                doc.text('Mobile: +91 7358773277', textX, textY, { width: textWidth });
                textY += 10;
                doc.text('Email: sales@vaata.com', textX, textY, { width: textWidth });
                textY += 10;
                doc.text('Website: www.vaata.com', textX, textY, { width: textWidth });

                // Right Box: Meta
                const rightX = 30 + 267.5;
                const metaCol1W = 133.75;
                const metaCol2W = 133.75;
                const metaRowH = 22;

                const drawMetaCell = (label, value, r, c) => {
                    const itemX = rightX + (c * metaCol1W);
                    const itemY = y + (r * metaRowH);
                    doc.rect(itemX, itemY, c === 0 ? metaCol1W : metaCol2W, metaRowH).stroke();
                    doc.font(fontBold).fontSize(8).text(label, itemX + 4, itemY + 4);
                    doc.font(fontRegular).fontSize(8).text(value || '', itemX + 4, itemY + 14);
                };

                const dateObj = order.created_at ? new Date(order.created_at) : new Date();
                const invDate = dateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

                drawMetaCell('Invoice #', order.invoice_number || order.id || '', 0, 0);
                drawMetaCell('Invoice Date', invDate, 0, 1);
                drawMetaCell('Place of Supply', order.shipping_city || 'TAMIL NADU', 1, 0);
                drawMetaCell('Due Date', invDate, 1, 1);
                drawMetaCell('Mode of Payment', order.payment_method, 2, 0);
                drawMetaCell('Dispatched Through', 'Courier', 2, 1);
                drawMetaCell('Terms of Delivery', 'Immediate', 3, 0);
                drawMetaCell('Terms of Payment', 'Online', 3, 1);
                drawMetaCell('Purchase Order No', order.order_uid, 4, 0);
                drawMetaCell('Sales Person', `${order.referred_by || 'Direct'}${order.employee_name ? ` - ${order.employee_name}` : ''}`, 4, 1);

                y += row2Height;

                // Customer Details
                const custRowH = 50;
                doc.rect(30, y, 267.5, custRowH).stroke();
                doc.rect(30 + 267.5, y, 267.5, custRowH).stroke();

                doc.font(fontBold).fontSize(9).text('Customer Details:', 35, y + 5);
                const customerInfo = `${order.customer_name || 'N/A'} ${order.customer_phone ? `(${order.customer_phone})` : ''}`;
                doc.font(fontBold).fontSize(9).text(customerInfo, 35, y + 18);

                let custAddr = '';
                if (order.shipping_address) custAddr += order.shipping_address;
                if (order.shipping_city) custAddr += ', ' + order.shipping_city;
                if (order.shipping_state) custAddr += ', ' + order.shipping_state;
                if (order.shipping_pincode) custAddr += ' - ' + order.shipping_pincode;

                doc.font(fontRegular).fontSize(8).text(custAddr, 35, y + 30, { width: 250, height: 20, ellipsis: true });

                y += custRowH;
                return y;
            };

            // --- TABLE HEADER FUNCTION ---
            // Adjusted widths to give even MORE space to Item (Col 1)
            // # (0), Item (1), MRP (2), Disc% (3), HSN (4), Tax (5), Qty (6), Rate (7), Per (8), Amount (9)
            // Old: [20, 195, 38, 35, 45, 35, 27, 50, 35, 55] = 535
            // New: [18, 220, 35, 30, 40, 30, 25, 47, 30, 60] = 535
            // Shifts: # -2, Item +25, MRP -3, Disc -5, HSN -5, Tax -5, Qty -2, Rate -3, Per -5, Amt +5
            const colWidths = [18, 220, 35, 30, 40, 30, 25, 47, 30, 60];
            const headers = ['#', 'Item', 'MRP', 'Disc%', 'HSN/SAC', 'Tax', 'Qty', 'Rate', 'Per', 'Amount'];
            const aligns = ['center', 'center', 'center', 'center', 'center', 'center', 'center', 'center', 'center', 'center']; // Align Item to left for better wrapping
            const tableX = 30;

            const drawTableHeader = (y) => {
                const headerH = 25;
                doc.lineWidth(2).moveTo(tableX, y).lineTo(tableX + 535, y).stroke();
                doc.lineWidth(1);

                let currentX = tableX;
                colWidths.forEach((w, i) => {
                    doc.rect(currentX, y, w, headerH).stroke();
                    doc.font(fontBold).fontSize(8).text(headers[i], currentX, y + 8, { width: w, align: aligns[i] });
                    currentX += w;
                });

                return y + headerH;
            };

            // --- INITIAL PAGE ---
            let currentY = drawHeader();
            currentY = drawTableHeader(currentY);

            // --- ITEMS LOOP ---
            let items = order.items || [];
            if (items.length === 0 && order.total) {
                items = [{ product_name: 'Order Item', quantity: 1, unit_price: order.total, line_total: order.total }];
            }

            items.forEach((item, i) => {
                // Data prep
                const unitPrice = parseFloat(item.unit_price || item.unitPrice || item.price || 0);
                const qty = parseInt(item.quantity || item.qty || 0);
                const lineTotal = parseFloat(item.line_total || item.lineTotal || (unitPrice * qty));

                let meta = {};
                if (item.meta_json) {
                    try {
                        meta = typeof item.meta_json === 'string' ? JSON.parse(item.meta_json) : item.meta_json;
                    } catch (e) { /* ignore */ }
                }

                const mrp = parseFloat(meta.mrp || unitPrice);
                const discountPercent = mrp > unitPrice ? Math.round(((mrp - unitPrice) / mrp) * 100) : 0;
                const productName = item.product_name || item.name || 'Item';

                // Calculate Dynamic Row Height
                const nameWidth = colWidths[1] - 4; // Padding
                const nameHeight = doc.font(fontRegular).fontSize(9).heightOfString(productName, { width: nameWidth });
                const minRowH = 25;
                const padding = 10; // 5 top, 5 bottom approx
                const rowH = Math.max(minRowH, nameHeight + padding);

                // CHECK FOR PAGE BREAK
                if (currentY + rowH > MAX_Y) {
                    doc.addPage();
                    currentY = MARGIN; // Reset Y
                    currentY = drawTableHeader(currentY); // Draw table header
                }

                let cX = tableX;

                const rowData = [
                    (i + 1).toString(),
                    productName,
                    mrp.toFixed(2),
                    discountPercent > 0 ? `${discountPercent}%` : '0',
                    '8517',
                    '18%',
                    qty.toString(),
                    unitPrice.toFixed(2),
                    'Nos',
                    lineTotal.toFixed(2)
                ];

                colWidths.forEach((w, idx) => {
                    doc.rect(cX, currentY, w, rowH).stroke();

                    // Special handling for Item Name (Idx 1) to allow wrapping
                    if (idx === 1) {
                        doc.font(fontRegular).fontSize(9).text(rowData[idx], cX + 2, currentY + 5, {
                            width: w - 4,
                            align: aligns[idx],
                            lineBreak: true, // Allow wrapping
                            ellipsis: false
                        });
                    } else {
                        // Standard cell, top-aligned with 5px padding
                        doc.font(fontRegular).fontSize(9).text(rowData[idx], cX + 2, currentY + 5, {
                            width: w - 4,
                            align: aligns[idx],
                            lineBreak: false,
                            ellipsis: true
                        });
                    }
                    cX += w;
                });

                currentY += rowH;
            });

            // FILLER ROWS Check (Only if space allows, or skip?)
            // If we have very few items, filler adds aesthetic. If many, ignore.
            // Let's simplify: if we are on page 1 and have space, add filler? 
            // Better to only add filler if it fits. 
            // Actually, with pagination, filler is less critical/tricky. Let's skip filler for multipage robustness or just check space.
            if (items.length < 5 && currentY + 25 < MAX_Y) {
                const remainingRows = 5 - items.length;
                const fillerH = 25 * remainingRows;
                if (currentY + fillerH < MAX_Y) {
                    let cX = tableX;
                    colWidths.forEach((w, idx) => {
                        doc.rect(cX, currentY, w, fillerH).stroke();
                        cX += w;
                    });
                    currentY += fillerH;
                }
            }


            // --- FOOTER SECTION CHECK ---
            // We need about FOOTER_HEIGHT space for totals, tax, bank, terms
            if (currentY + FOOTER_HEIGHT > MAX_Y) {
                doc.addPage();
                currentY = MARGIN;
            }

            // --- TOTALS ---
            const drawFooterRow = (label, value, isTotal = false) => {
                const rowH = 25;
                let cX = tableX;

                doc.rect(cX, currentY, colWidths[0], rowH).stroke(); // Empty Col 0
                cX += colWidths[0];

                doc.font(isTotal ? fontBold : fontBold).fontSize(isTotal ? 9 : 8).text(label, cX + 4, currentY + 8, { width: colWidths[1], align: 'left' });
                doc.rect(cX, currentY, colWidths[1], rowH).stroke();
                cX += colWidths[1];

                for (let i = 2; i < 9; i++) {
                    doc.rect(cX, currentY, colWidths[i], rowH).stroke();
                    cX += colWidths[i];
                }

                doc.font(isTotal ? fontBold : fontBold).fontSize(isTotal ? 9 : 8).text(value, cX - 2, currentY + 8, { width: colWidths[9], align: 'right' });
                doc.rect(cX, currentY, colWidths[9], rowH).stroke();

                currentY += rowH;
            };

            const total = parseFloat(order.total || 0);
            const discount = parseFloat(order.discount || order.coupon_discount || 0);
            const subtotal = parseFloat(order.subtotal || (total + discount));

            if (discount > 0) {
                drawFooterRow('Subtotal', subtotal.toFixed(2));
                drawFooterRow('Discount', `-${discount.toFixed(2)}`);
            }

            const taxableVal = total / 1.18;
            const cgstAmt = taxableVal * 0.09;
            const sgstAmt = taxableVal * 0.09;

            drawFooterRow('Taxable Amount', taxableVal.toFixed(2));
            drawFooterRow('CGST 9.0%', cgstAmt.toFixed(2));
            drawFooterRow('SGST 9.0%', sgstAmt.toFixed(2));
            drawFooterRow('Total', total.toFixed(2), true);

            currentY += 10;

            // --- 5. TAX SUMMARY TABLE ---
            const tsX = tableX;
            // Widths: HSN(60), Taxable(95), Central(Rate40, Amt70), State(Rate40, Amt70), Total(160) = 535
            // Let's keep these roughly consistent or just ensure they sum to 535.
            const tsW = [60, 95, 40, 70, 40, 70, 160];
            doc.lineWidth(2).rect(tsX, currentY, 535, 40).stroke();
            doc.lineWidth(1);

            // Vertical lines for tax header
            doc.moveTo(tsX + 60, currentY).lineTo(tsX + 60, currentY + 40).stroke();
            doc.moveTo(tsX + 155, currentY).lineTo(tsX + 155, currentY + 40).stroke();
            doc.moveTo(tsX + 265, currentY).lineTo(tsX + 265, currentY + 40).stroke();
            doc.moveTo(tsX + 375, currentY).lineTo(tsX + 375, currentY + 40).stroke();

            // Subheader horizontal
            doc.moveTo(tsX + 155, currentY + 20).lineTo(tsX + 375, currentY + 20).stroke();
            // Subheader verticals
            doc.moveTo(tsX + 195, currentY + 20).lineTo(tsX + 195, currentY + 40).stroke();
            doc.moveTo(tsX + 305, currentY + 20).lineTo(tsX + 305, currentY + 40).stroke();

            doc.font(fontBold).fontSize(8);
            doc.text('HSN/SAC', tsX, currentY + 15, { width: 60, align: 'center' });
            doc.text('Taxable Value', tsX + 60, currentY + 15, { width: 95, align: 'center' });
            doc.text('Central Tax', tsX + 155, currentY + 6, { width: 110, align: 'center' });
            doc.text('State/UT Tax', tsX + 265, currentY + 6, { width: 110, align: 'center' });
            doc.text('Total Tax Amount', tsX + 375, currentY + 15, { width: 160, align: 'center' });

            doc.text('Rate', tsX + 155, currentY + 26, { width: 40, align: 'center' });
            doc.text('Amount', tsX + 195, currentY + 26, { width: 70, align: 'center' });
            doc.text('Rate', tsX + 265, currentY + 26, { width: 40, align: 'center' });
            doc.text('Amount', tsX + 305, currentY + 26, { width: 70, align: 'center' });

            currentY += 40;

            // Tax Data Row
            doc.rect(tsX, currentY, 535, 25).stroke();
            [60, 155, 195, 265, 305, 375].forEach(xOff => {
                doc.moveTo(tsX + xOff, currentY).lineTo(tsX + xOff, currentY + 25).stroke();
            });

            doc.font(fontRegular).fontSize(8);
            drawCell('8517', tsX, currentY + 6, 60, 'center');
            drawCell(taxableVal.toFixed(2), tsX + 60, currentY + 6, 95, 'right');
            drawCell('9%', tsX + 155, currentY + 6, 40, 'center');
            drawCell(cgstAmt.toFixed(2), tsX + 195, currentY + 6, 70, 'right');
            drawCell('9%', tsX + 265, currentY + 6, 40, 'center');
            drawCell(sgstAmt.toFixed(2), tsX + 305, currentY + 6, 70, 'right');
            drawCell((cgstAmt + sgstAmt).toFixed(2), tsX + 375, currentY + 6, 160, 'right');

            currentY += 25;

            // Tax Total Row
            doc.rect(tsX, currentY, 535, 25).stroke();
            [60, 155, 195, 265, 305, 375].forEach(xOff => {
                doc.moveTo(tsX + xOff, currentY).lineTo(tsX + xOff, currentY + 25).stroke();
            });
            doc.font(fontBold).fontSize(8);
            drawCell('Total:', tsX + 60, currentY + 6, 95, 'right');
            drawCell(cgstAmt.toFixed(2), tsX + 195, currentY + 6, 70, 'right');
            drawCell(sgstAmt.toFixed(2), tsX + 305, currentY + 6, 70, 'right');
            drawCell((cgstAmt + sgstAmt).toFixed(2), tsX + 375, currentY + 6, 160, 'right');

            currentY += 35;

            // --- BANK & FOOTER ---
            const bankH = 80;
            doc.rect(30, currentY, 267.5, bankH).stroke();
            doc.rect(30 + 267.5, currentY, 267.5, bankH).stroke();

            doc.font(fontBold).fontSize(9).text('Bank Details:', 35, currentY + 5);
            doc.font(fontRegular).fontSize(8).text('Bank: HDFC Bank', 35, currentY + 20);
            doc.text('A/c No: 0123456789', 35, currentY + 32);
            doc.text('IFSC: HDFC0000123', 35, currentY + 44);
            doc.text('Branch: ', 35, currentY + 56);

            doc.font(fontBold).fontSize(9).text('For VAATA SMART PRIVATE LIMITED', 30 + 267.5 + 5, currentY + 10, { width: 257.5, align: 'right' });
            doc.text('Authorized Signatory', 30 + 267.5 + 5, currentY + 65, { width: 257.5, align: 'right' });

            currentY += bankH;

            // --- TERMS & DECLARATION ---
            const notesW = 535 * 0.30;
            const termsW = 535 * 0.70;
            const bottomH = 80;

            doc.rect(30, currentY, notesW, bottomH).stroke();
            doc.rect(30 + notesW, currentY, termsW, bottomH).stroke();

            doc.font(fontBold).text('Notes:', 35, currentY + 5);
            doc.font(fontRegular).text('Thanks for your Business!', 35, currentY + 18);

            const termsX = 30 + notesW + 5;
            doc.font(fontBold).text('Terms and Conditions:', termsX, currentY + 5);
            doc.font(fontRegular).fontSize(8)
                .text('1. Goods once sold cannot be taken back or exchanged.', termsX, currentY + 18)
                .text('2. All prices are inclusive of 18% GST.', termsX, currentY + 28)
                .text('3. Subject to local jurisdiction.', termsX, currentY + 38);

            doc.font(fontBold).text('Declaration:', termsX, currentY + 50);
            doc.font(fontRegular).text('We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.', termsX, currentY + 60, { width: termsW - 10 });

            currentY += bottomH + 11;
            doc.font(fontRegular).fontSize(8).text('This is a computer generated document and requires no signature.', 30, currentY, { align: 'center', width: 535 });

            doc.end();

            stream.on('finish', () => resolve(true));
            stream.on('error', (err) => reject(err));

        } catch (error) {
            reject(error);
        }
    });
};

module.exports = { generateInvoicePDF };
