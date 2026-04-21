const { generateInvoicePDF } = require('./server/utils/invoiceGenerator');
const path = require('path');
const fs = require('fs');

// Mock Order Data resembling a Brand New Customer (data fetched via new join)
const mockOrder = {
    id: 99999,
    order_uid: 'ORDTEST123456789',
    invoice_number: 'VAATATEST001',
    created_at: new Date(),
    customer_name: 'Test BN Customer', // Simulating successful Coalesce fetch
    customer_phone: '9876543210',     // Simulating successful Coalesce fetch
    shipping_address: '123 New Street, Verified City, State',
    shipping_city: 'Verified City',
    shipping_state: 'State',
    shipping_pincode: '600001',
    payment_method: 'COD',
    subtotal: 1000,
    discount: 100,
    total: 900,
    items: [
        {
            product_name: 'Test Product 1',
            quantity: 2,
            unit_price: 250,
            line_total: 500,
            meta_json: JSON.stringify({ mrp: 300 })
        },
        {
            product_name: 'Test Product 2',
            quantity: 1,
            unit_price: 500,
            line_total: 500,
            meta_json: JSON.stringify({ mrp: 600 })
        }
    ]
};

const outputDir = path.join(__dirname, 'test_output');
if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir);
}

const outputPath = path.join(outputDir, 'test_bn_invoice.pdf');

console.log('Generating test invoice...');
generateInvoicePDF(mockOrder, outputPath)
    .then(() => {
        console.log(`✅ Invoice generated successfully at: ${outputPath}`);
        console.log('Please check the PDF to verify "Test BN Customer" and "Phone: 9876543210" are visible.');
    })
    .catch(err => {
        console.error('❌ Error generating invoice:', err);
    });
