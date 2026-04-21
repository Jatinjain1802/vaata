// invoice gneration forntend 
import React, { useRef } from 'react';
export default function VaataInvoice({ invoiceData: propInvoiceData, showActions = true, isModal = false }) {
  const invoiceRef = useRef();

  const defaultInvoiceData = {
    invoiceNumber: 'DT/25-26/122',
    invoiceDate: '04 Sep 2025',
    placeOfSupply: '33-TAMIL NADU',
    dueDate: '04 Sep 2025',
    modeOfPayment: 'Online',
    dispatchedThrough: 'By Hand Delivery',
    termsOfDelivery: 'Ex works',
    termsOfPayment: 'Deduction against salary',
    purchaseOrderNo: 'NA',
    salesPersonName: 'Direct',
    reference: 'Employee Sale',
    customerName: 'Mr. Thangasekar',
    customerPhone: '8489840621',
    customerEmail: 'thangasekar.r@vaata.com',
    customerAddress: '',
    customerGSTIN: '',
    customerState: '',
    items: [
      {
        id: 1,
        item: 'Sample Item',
        mrp: 1000,
        discountPercent: 0,
        hsnSac: '',
        tax: 18,
        quantity: 1,
        ratePerItem: 1000,
        per: 'PCS',
        amount: 1000
      }
    ],
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    branch: ''
  };

  const invoiceData = propInvoiceData || defaultInvoiceData;

  // Calculate totals
  const calculateTotals = () => {
    let taxableAmount = 0;
    invoiceData.items.forEach(item => {
      const itemTotal = item.ratePerItem * item.quantity;
      taxableAmount += itemTotal;
    });

    const cgstRate = 9.0;
    const sgstRate = 9.0;
    const cgstAmount = (taxableAmount * cgstRate) / 100;
    const sgstAmount = (taxableAmount * sgstRate) / 100;
    const totalTax = cgstAmount + sgstAmount;
    const total = taxableAmount + totalTax;

    return {
      taxableAmount,
      cgstRate,
      sgstRate,
      cgstAmount,
      sgstAmount,
      totalTax,
      total
    };
  };

  const totals = calculateTotals();

  // Group items by HSN/SAC for tax summary
  const getTaxSummary = () => {
    const taxMap = {};
    invoiceData.items.forEach(item => {
      const hsnSac = item.hsnSac || 'N/A';
      if (!taxMap[hsnSac]) {
        taxMap[hsnSac] = {
          hsnSac,
          taxableValue: 0,
          taxRate: item.tax || 18,
          centralTax: 0,
          stateTax: 0,
          totalTax: 0
        };
      }
      const itemTotal = item.ratePerItem * item.quantity;
      taxMap[hsnSac].taxableValue += itemTotal;
      const cgst = (itemTotal * (item.tax || 18) / 2) / 100;
      const sgst = (itemTotal * (item.tax || 18) / 2) / 100;
      taxMap[hsnSac].centralTax += cgst;
      taxMap[hsnSac].stateTax += sgst;
      taxMap[hsnSac].totalTax += cgst + sgst;
    });
    return Object.values(taxMap);
  };

  const taxSummary = getTaxSummary();

  const handleDownloadPDF = async () => {
    try {
      const html2canvas = (await import('html2canvas')).default;
      const jsPDF = (await import('jspdf')).default;
      const element = invoiceRef.current;

      // Wait a bit to ensure all styles and images are loaded
      await new Promise(resolve => setTimeout(resolve, 200));

      // Capture the invoice element
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        allowTaint: false,
        onclone: (clonedDoc) => {
          clonedDoc.body.style.margin = '0';
          clonedDoc.body.style.padding = '0';
          clonedDoc.documentElement.style.margin = '0';
          clonedDoc.documentElement.style.padding = '0';
        }
      });

      // Get image data
      const imgData = canvas.toDataURL('image/png', 1.0);
      
      // Create PDF with A4 dimensions
      const pdf = new jsPDF.jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Set margins (10mm on all sides)
      const marginLeft = 10;
      const marginRight = 10;
      const marginTop = 10;
      const marginBottom = 10;
      
      // A4 page dimensions
      const pageWidth = 210; // mm
      const pageHeight = 297; // mm
      
      // Calculate content area (page size minus margins)
      const contentWidth = pageWidth - marginLeft - marginRight; // 190mm
      const contentHeight = pageHeight - marginTop - marginBottom; // 277mm
      
      // Get canvas dimensions (captured at scale 2)
      const canvasWidthPx = canvas.width;
      const canvasHeightPx = canvas.height;
      
      // Convert canvas pixels to mm
      // Canvas was captured at scale 2, so actual size is canvas size / 2
      // 1 inch = 25.4mm, 96 pixels = 1 inch at 96 DPI
      const pixelsToMm = 25.4 / 96;
      const actualWidthMm = (canvasWidthPx / 2) * pixelsToMm;
      const actualHeightMm = (canvasHeightPx / 2) * pixelsToMm;
      
      // Calculate scale to fit within content area (respecting margins)
      const widthRatio = contentWidth / actualWidthMm;
      const heightRatio = contentHeight / actualHeightMm;
      const scale = Math.min(widthRatio, heightRatio, 1); // Don't scale up, only down
      
      // Final dimensions for PDF (will fit within margins)
      const pdfWidth = actualWidthMm * scale;
      const pdfHeight = actualHeightMm * scale;
      
      // Position: start from margins
      const xPos = marginLeft;
      const yPos = marginTop;
      
      // Add image to first page with margins
      pdf.addImage(imgData, 'PNG', xPos, yPos, pdfWidth, pdfHeight);
      
      // Handle multiple pages if content is taller than one page
      let heightLeft = pdfHeight - contentHeight;
      
      while (heightLeft > 0) {
        pdf.addPage();
        const yPosition = marginTop - (pdfHeight - heightLeft);
        pdf.addImage(imgData, 'PNG', xPos, yPosition, pdfWidth, pdfHeight);
        heightLeft -= contentHeight;
      }

      pdf.save(`Tax_Invoice_${invoiceData.invoiceNumber || 'INV'}_${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      // Fallback to print method
      const element = invoiceRef.current;
      const printWindow = window.open('', '', 'height=500,width=900');
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Invoice</title>
            <style>
              body { margin: 0; padding: 0; }
              @media print {
                body { margin: 0; }
              }
            </style>
          </head>
          <body>
            ${element.outerHTML}
          </body>
        </html>
      `);
      printWindow.document.close();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className={isModal ? '' : "page-wrapper"} style={{ backgroundColor: isModal ? 'transparent' : '#F7F8F9', minHeight: isModal ? 'auto' : '100vh', padding: isModal ? '0' : '2rem' }}>
      <div className="container-fluid" style={{ maxWidth: isModal ? '100%' : '1200px', margin: '0 auto' }}>
        {/* Main Invoice Container - Outer Border Box */}
        <div ref={invoiceRef} className="card  shadow-lg" style={{
          backgroundColor: '#fff',
          border: '2px solid #000',
          borderRadius: '0',
          fontFamily: 'Arial, sans-serif',
          fontSize: '14px',
          lineHeight: '1.5'
        }}>

          {/* Header Section */}
          <div
            className="d-flex justify-content-between align-items-center"
            style={{
              position: "relative",
              borderBottom: "2px solid #000"
            }}
          >
            {/* Center Heading */}
            <div className='p-2' style={{ flex: 1, textAlign: "center" }}>
              <h1
                className="mb-0"
                style={{
                  fontSize: "18px",
                  fontWeight: "700",
                  color: "#000",
                  letterSpacing: "5px",
                  fontFamily: "Arial, sans-serif",
                  textTransform: "uppercase",
                  margin: 0,
                }}
              >
                TAX INVOICE
              </h1>
            </div>

            {/* Right side vertically centered */}
            <div
              style={{
                position: "absolute",
                right: "10px",
                top: "50%",
                transform: "translateY(-50%)",
              }}
            >
              <p
                className="mb-0"
                style={{
                  fontSize: "12px",
                  color: "#000",
                  letterSpacing: "2px",
                  fontWeight: "500",
                  fontFamily: "Arial, sans-serif",
                  margin: 0,
                  whiteSpace: "nowrap",
                }}
              >
                ORIGINAL FOR RECIPIENT
              </p>
            </div>
          </div>


          {/* Seller Information and Invoice Details */}
          <div className="row " style={{ overflow: 'hidden', width: '100%', margin: 0 }}>
            {/* Seller Information - Left with Border */}
            <div className="col-md-6 p-0" style={{ maxWidth: '100%', overflow: 'hidden' }}>
              <div className="" style={{ maxWidth: '100%', overflow: 'hidden' }}>
              <div className='d-flex justify-content-between align-items-start p-2' style={{ maxWidth: '100%', flexWrap: 'wrap' }}>
                <div className="mb-2" style={{ flexShrink: 0 }}>
                  <img
                    src="/assets/img/Vaata-logo.png"
                    alt="Vaata Logo"
                    style={{
                      maxWidth: '120px',
                      maxHeight: '50px',
                      height: 'auto',
                      width: 'auto',
                      objectFit: 'contain',
                      marginBottom: '0.5rem'
                    }}
                  />
                </div>

                <div style={{ flex: '1', minWidth: 0, wordWrap: 'break-word', overflow: 'hidden' }}>
                  <p className="mb-1" style={{
                    fontSize: '16px',
                    fontWeight: '700',
                    color: '#000',
                    fontFamily: 'Arial, sans-serif',
                    wordWrap: 'break-word',
                    overflowWrap: 'break-word'
                  }}>
                    VAATA SMART PRIVATE LIMITED
                  </p>
                  <p className="mb-1" style={{ fontSize: '14px', color: '#000', fontFamily: 'Arial, sans-serif', wordWrap: 'break-word', overflowWrap: 'break-word' }}>
                    GSTIN: 33AADCC3678E1ZU
                  </p>
                  <p className="mb-1" style={{ fontSize: '14px', color: '#000', fontFamily: 'Arial, sans-serif', wordWrap: 'break-word', overflowWrap: 'break-word' }}>
                    PAN: AADCC3678E
                  </p>
                  <p className="mb-1" style={{ fontSize: '14px', color: '#000', fontFamily: 'Arial, sans-serif', wordWrap: 'break-word', overflowWrap: 'break-word' }}>
                    Wescare Towers, 4th Floor, 16, Cenotaph Road, Teynampet, Chennai, TAMIL NADU, 600018
                  </p>
                  <p className="mb-1" style={{ fontSize: '14px', color: '#000', fontFamily: 'Arial, sans-serif', wordWrap: 'break-word', overflowWrap: 'break-word' }}>
                    Mobile: +91 7358773277
                  </p>
                  <p className="mb-1" style={{ fontSize: '14px', color: '#000', fontFamily: 'Arial, sans-serif', wordWrap: 'break-word', overflowWrap: 'break-word' }}>
                    Email: sales@vaata.com
                  </p>
                  <p className="mb-0" style={{ fontSize: '14px', color: '#000', fontFamily: 'Arial, sans-serif', wordWrap: 'break-word', overflowWrap: 'break-word' }}>
                    Website: www.vaata.com
                  </p>
                </div>
              </div>

<hr className='new-hr-invoice'/>


              <div className='p-1 pt-0' style={{ maxWidth: '100%', overflow: 'hidden' }}>
              <div className="" style={{ maxWidth: '100%', overflow: 'hidden' }}>
            <p className="" style={{
              fontSize: '14px',
              fontWeight: '700',
              color: '#000',
              fontFamily: 'Arial, sans-serif',
              wordWrap: 'break-word',
              overflowWrap: 'break-word',
              marginBottom: '0.5rem'
            }}>
              Customer Details:
            </p>
            <div>
              {invoiceData.customerName && (
                <p className="mb-1" style={{ margin: 0, fontFamily: 'Arial, sans-serif', fontSize: '14px', fontWeight: '700' }}>
                  {invoiceData.customerName}
                </p>
              )}
              {invoiceData.customerPhone && (
                <p className="mb-1" style={{ margin: 0, fontFamily: 'Arial, sans-serif', fontSize: '14px' }}>
                  Ph: {invoiceData.customerPhone}
                </p>
              )}
              {invoiceData.customerEmail && (
                <p className="mb-0" style={{ margin: 0, fontFamily: 'Arial, sans-serif', fontSize: '14px' }}>
                  Email: {invoiceData.customerEmail}
                </p>
              )}
            </div>
          </div>

              </div>
            </div>      </div>

            <div className="col-md-6 p-0" style={{ maxWidth: '100%', overflow: 'hidden' }}>
              <div style={{
                fontSize: '14px',
                maxWidth: '100%',
                overflow: 'hidden',
                border: '1px solid #000',
                borderRight: 'none',
                borderBottom: 'none',
                borderTop: 'none',
                padding: 0
              }}>
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: '1fr 1fr', 
                  maxWidth: '100%', 
                  overflow: 'hidden',
                  color: '#000',
                }}>
                  {/* Row 1 - Left: Invoice #, Right: Invoice Date */}
                  <div style={{ 
                    border: '1px solid #000',
                    borderTop: 'none',
                    padding: '8px', 
                    wordWrap: 'break-word', 
                    overflowWrap: 'break-word',
                    fontFamily: 'Arial, sans-serif',
                    color: '#000',
                  }}>
                    <div><strong>Invoice #:</strong></div>
                    <div style={{ paddingBottom: '2px', minHeight: '20px' }}>{invoiceData.invoiceNumber || ''}</div>
                  </div>
                  <div style={{ 
                    border: '1px solid #000',
                    borderTop: 'none',
                    padding: '8px', 
                    wordWrap: 'break-word', 
                    overflowWrap: 'break-word',
                    fontFamily: 'Arial, sans-serif'
                  }}>
                    <div><strong>Invoice Date:</strong></div>
                    <div style={{ paddingBottom: '2px', minHeight: '20px' }}>{invoiceData.invoiceDate || ''}</div>
                  </div>
                  
                  {/* Row 2 - Left: Place of Supply, Right: Due Date */}
                  <div style={{ 
                    border: '1px solid #000', 
                    padding: '8px', 
                    wordWrap: 'break-word', 
                    overflowWrap: 'break-word',
                    fontFamily: 'Arial, sans-serif'
                  }}>
                    <div><strong>Place of Supply:</strong></div>
                    <div style={{  paddingBottom: '2px', minHeight: '20px' }}>{invoiceData.placeOfSupply || ''}</div>
                  </div>
                  <div style={{ 
                    border: '1px solid #000', 
                    padding: '8px', 
                    wordWrap: 'break-word', 
                    overflowWrap: 'break-word',
                    fontFamily: 'Arial, sans-serif'
                  }}>
                    <div><strong>Due Date:</strong></div>





































































































































                    
                    <div style={{  paddingBottom: '2px', minHeight: '20px' }}>{invoiceData.dueDate || ''}</div>
                  </div>
                  
                  {/* Row 3 - Left: Mode of Payment, Right: Dispatched Through */}
                  <div style={{ 
                    border: '1px solid #000', 
                    padding: '8px', 
                    wordWrap: 'break-word', 
                    overflowWrap: 'break-word',
                    fontFamily: 'Arial, sans-serif'
                  }}>
                    <div><strong>Mode of Payment:</strong></div>
                    <div style={{  paddingBottom: '2px', minHeight: '20px' }}>{invoiceData.modeOfPayment || ''}</div>
                  </div>
                  <div style={{ 
                    border: '1px solid #000', 
                    padding: '8px', 
                    wordWrap: 'break-word', 
                    overflowWrap: 'break-word',
                    fontFamily: 'Arial, sans-serif'
                  }}>
                    <div><strong>Dispatched Through:</strong></div>
                    <div style={{  paddingBottom: '2px', minHeight: '20px' }}>{invoiceData.dispatchedThrough || ''}</div>
                  </div>
                  
                  {/* Row 4 - Left: Terms of Delivery, Right: Terms of Payment */}
                  <div style={{ 
                    border: '1px solid #000', 
                    padding: '8px', 
                    wordWrap: 'break-word', 
                    overflowWrap: 'break-word',
                    fontFamily: 'Arial, sans-serif'
                  }}>
                    <div><strong>Terms of Delivery:</strong></div>
                    <div style={{  paddingBottom: '2px', minHeight: '20px' }}>{invoiceData.termsOfDelivery || ''}</div>
                  </div>
                  <div style={{ 
                    border: '1px solid #000', 
                    padding: '8px', 
                    wordWrap: 'break-word', 
                    overflowWrap: 'break-word',
                    fontFamily: 'Arial, sans-serif'
                  }}>
                    <div><strong>Terms of Payment:</strong></div>
                    <div style={{  paddingBottom: '2px', minHeight: '20px' }}>{invoiceData.termsOfPayment || ''}</div>
                  </div>
                  
                  {/* Row 5 - Left: Purchase Order No, Right: Sales Person Name */}
                  <div style={{ 
                    border: '1px solid #000', 
                    padding: '8px', 
                    wordWrap: 'break-word', 
                    overflowWrap: 'break-word',
                    fontFamily: 'Arial, sans-serif'
                  }}>
                    <div><strong>Purchase Order No:</strong></div>
                    <div style={{  paddingBottom: '2px', minHeight: '20px' }}>{invoiceData.purchaseOrderNo || ''}</div>
                  </div>
                  <div style={{ 
                    border: '1px solid #000', 
                    padding: '8px', 
                    wordWrap: 'break-word', 
                    overflowWrap: 'break-word',
                    fontFamily: 'Arial, sans-serif'
                  }}>
                    <div><strong>Sales Person Name:</strong></div>
                    <div style={{ paddingBottom: '2px', minHeight: '20px' }}>{invoiceData.salesPersonName || ''}</div>
                  </div>
                
                </div>
                <div style={{ 
                    border: '1px solid #000', 
                    padding: '8px', 
                    wordWrap: 'break-word', 
                    borderBottom: 'none',
                    overflowWrap: 'break-word',
                    fontFamily: 'Arial, sans-serif'
                  }}>
                    <div className='text-black'><strong>Refrence</strong></div>
                    <div style={{ paddingBottom: '2px', minHeight: '30px' }}>{invoiceData.salesPersonName || ''}</div>
                  </div>
              </div>
              
              {/* Reference Section */}
          
            </div>
          </div>


         

          {/* Items Table */}
          <div className="mb-3" style={{ paddingBottom: '1rem' }}>
            <table className="table mb-0 " style={{
              borderTop: '2px solid #000',
              borderBottom: '2px solid #000',
              borderRight:'none',
              borderLeft:'none',
              width: '100%',
              borderCollapse: 'collapse',
              fontFamily: 'Arial, sans-serif',
              fontSize: '12px'
            }}>
              <thead>
                <tr >
                  <th style={{ borderTop: '1px solid #000', fontSize:'14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>#</th>
                  <th style={{ borderTop: '1px solid #000', fontSize:'14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'left', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>Item</th>
                  <th style={{ borderTop: '1px solid #000', fontSize:'14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>MRP</th>
                  <th style={{ borderTop: '1px solid #000', fontSize:'14px',  borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>Discount in %</th>
                  <th style={{ borderTop: '1px solid #000', fontSize:'14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>HSN/SAC</th>
                  <th style={{ borderTop: '1px solid #000', fontSize:'14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>Tax</th>
                  <th style={{ borderTop: '1px solid #000', fontSize:'14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>Qty</th>
                  <th style={{ borderTop: '1px solid #000', fontSize:'14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>Rate / Item</th>
                  <th style={{ borderTop: '1px solid #000', fontSize:'14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>Per</th>
                  <th style={{ borderTop: '1px solid #000', fontSize:'14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoiceData.items.map((item, index) => (
                  <tr key={item.id || index} >
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{index + 1}</td>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'left', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{item.item || item.name || ''}</td>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{item.mrp ? item.mrp.toFixed(2) : ''}</td>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{item.discountPercent || 0}%</td>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{item.hsnSac || ''}</td>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{item.tax || 18}%</td>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{item.quantity || 0}</td>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{item.ratePerItem ? item.ratePerItem.toFixed(2) : ''}</td>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{item.per || 'PCS'}</td>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{item.amount ? item.amount.toFixed(2) : (item.ratePerItem * item.quantity).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr >
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'left', fontStyle: 'italic', fontWeight: '700', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>
                    Taxable Amount
                  </td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontWeight: '700', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>
                    {totals.taxableAmount.toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'left', fontStyle: 'italic', fontWeight: '700', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>
                    CGST {totals.cgstRate}%
                  </td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontWeight: '700', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>
                    {totals.cgstAmount.toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'left', fontStyle: 'italic', fontWeight: '700', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>
                    SGST {totals.sgstRate}%
                  </td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontWeight: '700', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>
                    {totals.sgstAmount.toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'left', fontStyle: 'italic', fontWeight: '700', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>
                    Total
                  </td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontWeight: '700', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>
                    {totals.total.toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Tax Summary Table */}
          <div  style={{ borderBottom: '2px solid #000', paddingBottom: '1rem' }}>
            <table className="table mb-0" style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontFamily: 'Arial, sans-serif',
              fontSize: '12px'
            }}>
              <thead>
                <tr style={{ border: '1px solid #000' }}>
                  <th style={{ borderTop: '1px solid #000', fontSize: '14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>HSN/SAC</th>
                  <th style={{ borderTop: '1px solid #000', fontSize: '14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>Taxable Value</th>
                  <th colSpan="2" style={{ borderTop: '1px solid #000', fontSize: '14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>Central Tax</th>
                  <th colSpan="2" style={{ borderTop: '1px solid #000', fontSize: '14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>State/UT Tax</th>
                  <th style={{ borderTop: '1px solid #000', fontSize: '14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>Total Tax Amount</th>
                </tr>
                <tr style={{ border: '1px solid #000' }}>
                  <th style={{ borderTop: '1px solid #000', fontSize: '14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></th>
                  <th style={{ borderTop: '1px solid #000', fontSize: '14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></th>
                  <th style={{ borderTop: '1px solid #000', fontSize: '14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>Rate</th>
                  <th style={{ borderTop: '1px solid #000', fontSize: '14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>Amount</th>
                  <th style={{ borderTop: '1px solid #000', fontSize: '14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>Rate</th>
                  <th style={{ borderTop: '1px solid #000', fontSize: '14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>Amount</th>
                  <th style={{ borderTop: '1px solid #000', fontSize: '14px', borderLeft: '1px solid #000', textTransform: 'capitalize', borderRight: '1px solid #000', padding: '12px', fontWeight: '500', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></th>
                </tr>
              </thead>
              <tbody>
                {taxSummary.map((tax, index) => (
                  <tr key={index} style={{ border: '1px solid #000' }}>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{tax.hsnSac}</td>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{tax.taxableValue.toFixed(2)}</td>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{tax.taxRate / 2}%</td>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{tax.centralTax.toFixed(2)}</td>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'center', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{tax.taxRate / 2}%</td>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{tax.stateTax.toFixed(2)}</td>
                    <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>{tax.totalTax.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ border: '1px solid #000' }}>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontWeight: '700', fontFamily: 'Arial, sans-serif', minHeight: '40px' }} colSpan="2">
                    TOTAL
                  </td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontWeight: '700', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>
                    {totals.cgstAmount.toFixed(2)}
                  </td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}></td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontWeight: '700', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>
                    {totals.sgstAmount.toFixed(2)}
                  </td>
                  <td style={{ borderTop: '1px solid #000', borderLeft: '1px solid #000', borderRight: '1px solid #000', padding: '12px', textAlign: 'right', fontWeight: '700', fontFamily: 'Arial, sans-serif', minHeight: '40px' }}>
                    {totals.totalTax.toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          {/* Bank Details and Signature */}
          <div className="row" style={{ overflow: 'hidden', width: '100%', margin: 0 }}>
            <div className="col-md-8 p-0" style={{ maxWidth: '100%', overflow: 'hidden' }}>
              <div style={{
                // border: '1px solid #000',
                borderRight: '1px solid #000',
                borderBottom: 'none',
                padding: '12px',
                fontSize: '14px',
                fontFamily: 'Arial, sans-serif',
                color: '#000'
              }}>
                <p className="mb-2" style={{
                  fontSize: '14px',
                  fontWeight: '700',
                  color: '#000',
                  fontFamily: 'Arial, sans-serif',
                  marginBottom: '0.5rem'
                }}>
                  Bank Details:
                </p>
                <div style={{
                 
                  fontSize: '14px',
                  fontFamily: 'Arial, sans-serif'
                }}>
                  <p className="mb-1" style={{ margin: 0, fontFamily: 'Arial, sans-serif', fontSize: '14px' }}>
                    <strong>Bank:</strong> {invoiceData.bankName || ''}
                  </p>
                  <p className="mb-1" style={{ margin: 0, fontFamily: 'Arial, sans-serif', fontSize: '14px' }}>
                    <strong>Account #:</strong> {invoiceData.accountNumber || ''}
                  </p>
                  <p className="mb-1" style={{ margin: 0, fontFamily: 'Arial, sans-serif', fontSize: '14px' }}>
                    <strong>IFSC Code:</strong> {invoiceData.ifscCode || ''}
                  </p>
                  <p className="mb-0" style={{ margin: 0, fontFamily: 'Arial, sans-serif', fontSize: '14px' }}>
                    <strong>Branch:</strong> {invoiceData.branch || ''}
                  </p>
                </div>
              </div>
            </div>
            <div className="col-md-4 p-0" style={{ maxWidth: '100%', overflow: 'hidden' }}>
              <div style={{
                // border: '1px solid #000',
                borderBottom: 'none',
                padding: '12px',
                minHeight: '100px',
                position: 'relative',
                fontSize: '14px',
                fontFamily: 'Arial, sans-serif',
                color: '#000'
              }}>
                <p className="mb-0" style={{
                  position: 'absolute',
                  top: '12px',
                  right: '12px',
                  fontSize: '14px',
                  fontWeight: '700',
                  fontFamily: 'Arial, sans-serif',
                  margin: 0
                }}>
                  For VAATA SMART PRIVATE LIMITED
                </p>
                <p className="mb-0" style={{
                  position: 'absolute',
                  bottom: '12px',
                  right: '12px',
                  fontSize: '14px',
                  fontWeight: '700',
                  fontFamily: 'Arial, sans-serif',
                  margin: 0
                }}>
                  Authorized Signatory
                </p>
              </div>
            </div>
          </div>

          {/* Notes and Terms */}
          <div className="row mb-0" style={{ overflow: 'hidden', width: '100%', margin: 0 }}>
            <div className="col-md-6 p-0" style={{ maxWidth: '100%', overflow: 'hidden' }}>
              <div style={{
                border: '1px solid #000',
                borderRight: 'none',
                borderBottom: 'none',
                padding: '12px',
                fontSize: '14px',
                fontFamily: 'Arial, sans-serif',
                color: '#000'
              }}>
                <p className="mb-2" style={{
                  fontSize: '14px',
                  fontWeight: '700',
                  color: '#000',
                  fontFamily: 'Arial, sans-serif',
                  marginBottom: '0.5rem'
                }}>
                  Notes:
                </p>
                <div style={{
               
                  padding: '8px',
                  fontSize: '14px',
                  fontFamily: 'Arial, sans-serif'
                }}>
                  <p className="mb-0" style={{
                    fontSize: '14px',
                    color: '#000',
                    fontFamily: 'Arial, sans-serif',
                    margin: 0
                  }}>
                    Thanks for your Business!
                  </p>
                </div>
              </div>
            </div>
            <div className="col-md-6 p-0" style={{ maxWidth: '100%', overflow: 'hidden' }}>
              <div style={{
                border: '1px solid #000',
                borderBottom: 'none',
                padding: '12px',
                fontSize: '14px',
                fontFamily: 'Arial, sans-serif',
                color: '#000'
              }}>
                <p className="mb-2" style={{
                  fontSize: '14px',
                  fontWeight: '700',
                  color: '#000',
                  fontFamily: 'Arial, sans-serif',
                  marginBottom: '0.5rem'
                }}>
                  Terms and Conditions:
                </p>
                <div style={{
                 
                  padding: '8px',
                  fontSize: '14px',
                  fontFamily: 'Arial, sans-serif',
                  marginBottom: '1rem'
                }}>
                  <ol style={{
                    fontSize: '14px',
                    color: '#000',
                    fontFamily: 'Arial, sans-serif',
                    paddingLeft: '20px',
                    marginBottom: 0
                  }}>
                    <li>Goods once sold cannot be taken back or exchanged.</li>
                    <li>All prices are inclusive of 18% GST.</li>
                    <li>Subject to local jurisdiction.</li>
                  </ol>
                </div>
                <p className="mb-2" style={{
                  fontSize: '14px',
                  fontWeight: '700',
                  color: '#000',
                  fontFamily: 'Arial, sans-serif',
                  marginBottom: '0.5rem'
                }}>
                  Declaration:
                </p>
                <div style={{
                  // border: '1px solid #000',
                  padding: '8px',
                  fontSize: '14px',
                  fontFamily: 'Arial, sans-serif'
                }}>
                  <p className="mb-0" style={{
                    fontSize: '14px',
                    color: '#000',
                    fontFamily: 'Arial, sans-serif',
                    fontStyle: 'italic',
                    margin: 0
                  }}>
                    We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.
                  </p>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Action Buttons */}
        {showActions && (
          <div className="d-flex gap-3 justify-content-center mt-4 flex-wrap">
            <button
              onClick={handleDownloadPDF}
              className="btn d-flex align-items-center gap-2"
              style={{
                backgroundColor: '#2e3b48',
                color: '#fff',
                border: '1px solid #2e3b48',
                padding: '0.75rem 2rem',
                borderRadius: '6px',
                fontWeight: '600',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#182634';
                e.currentTarget.style.borderColor = '#182634';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#2e3b48';
                e.currentTarget.style.borderColor = '#2e3b48';
              }}
            >
              <i className="isax isax-document-download" style={{ fontSize: '18px' }}></i>
              Download PDF
            </button>
            <button
              className="btn d-flex align-items-center gap-2"
              style={{
                backgroundColor: '#fff',
                color: '#2e3b48',
                border: '1px solid #E2E4E6',
                padding: '0.75rem 2rem',
                borderRadius: '6px',
                fontWeight: '600',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#F7F8F9';
                e.currentTarget.style.borderColor = '#C6CACE';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#fff';
                e.currentTarget.style.borderColor = '#E2E4E6';
              }}
            >
              <i className="isax isax-sms" style={{ fontSize: '18px' }}></i>
              Send Email
            </button>
            <button
              onClick={handlePrint}
              className="btn d-flex align-items-center gap-2"
              style={{
                backgroundColor: '#fff',
                color: '#2e3b48',
                border: '1px solid #E2E4E6',
                padding: '0.75rem 2rem',
                borderRadius: '6px',
                fontWeight: '600',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#F7F8F9';
                e.currentTarget.style.borderColor = '#C6CACE';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#fff';
                e.currentTarget.style.borderColor = '#E2E4E6';
              }}
            >
              <i className="isax isax-printer" style={{ fontSize: '18px' }}></i>
              Print
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
