const { generateInvoicePDF } = require('./utils/invoiceGenerator');
const path = require('path');
const fs = require('fs');

const runTest = async () => {
    const items = [];

    // Add items with varying lengths
    items.push({
        product_name: "Short Item",
        quantity: 1, unit_price: 100, line_total: 100
    });

    items.push({
        product_name: "Medium Length Item Name Description for testing wrap",
        quantity: 1, unit_price: 100, line_total: 100
    });

    items.push({
        product_name: "Very Long Item Name Description that should definitely wrap to multiple lines to test the dynamic row height calculation and ensuring that the text does not overflow into other columns or get cut off. This is a stress test for the invoice layout.",
        quantity: 1, unit_price: 100, line_total: 100
    });

    // Add many items to also check pagination with variable heights
    for (let i = 1; i <= 4; i++) {
        items.push({
            product_name: `Item ${i} - ` + "Repeat ".repeat(Math.floor(Math.random() * 10)),
            quantity: 2,
            unit_price: 50.00,
            line_total: 100.00
        });
    }

    const order = {
        id: 88888,
        invoice_number: 'TEST-LONG-NAMES',
        created_at: new Date(),
        customer_name: 'Test Customer Long Names',
        shipping_address: '123 Test St',
        total: 5000.00,
        items: items
    };

    const filePath = path.join(__dirname, 'test_long_names.pdf');
    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
    }

    console.log('Generating PDF with long item names...');
    try {
        await generateInvoicePDF(order, filePath);
        console.log(`PDF generated successfully at: ${filePath}`);
    } catch (error) {
        console.error('Error generating PDF:', error);
    }
};

runTest();
