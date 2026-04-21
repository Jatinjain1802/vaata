const { generateInvoicePDF } = require('./server/utils/invoiceGenerator');
const path = require('path');
const fs = require('fs');

const mockOrder = {
    id: 99999,
    order_uid: 'ORDTEST_LAYOUT',
    invoice_number: 'VAATATEST_L',
    created_at: new Date(),
    customer_name: 'SideBySide User',
    customer_phone: '9988776655',
    shipping_address: 'Layout Test Lane',
    shipping_city: 'Test City',
    shipping_state: 'State',
    shipping_pincode: '000000',
    payment_method: 'COD',
    subtotal: 500,
    total: 500,
    items: [{ product_name: 'Item', quantity: 1, unit_price: 500, line_total: 500 }]
};

const outputDir = path.join(__dirname, 'test_output');
if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir);
}
const outputPath = path.join(outputDir, 'test_layout_invoice.pdf');

generateInvoicePDF(mockOrder, outputPath)
    .then(() => console.log('✅ Generated. Check for "SideBySide User (9988776655)"'))
    .catch(console.error);
