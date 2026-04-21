const multer = require('multer');
const path = require('path');
const fs = require('fs');


// Fieldname → folder mapping
const folderMap = {
  profile_pic: 'profile',
  product_images: 'products',
  shop_photo: 'shop_photos',
  selfi_pic: 'attendance_selfi',
  receipt_image_urls: 'expenses',
  emp_selfie_pic: 'shop_visits',
  MarketingCollateral: 'MarketingCollateral',
  issue_images: 'report_issues',
  payment_proof: 'payment_proofs',
  pod_image: 'delivery_pods',
};


const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const subFolder = folderMap[file.fieldname] || 'others';
    const folder = path.join('uploads', subFolder);

    fs.mkdirSync(folder, { recursive: true });
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}${path.extname(file.originalname)}`);
  }
});

const allowedTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']);

const fileFilter = (req, file, cb) => {
  cb(
    allowedTypes.has(file.mimetype) ? null : new Error('Only JPEG, JPG, PNG, WEBP, PDF files are allowed'),
    allowedTypes.has(file.mimetype)
  );
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB max image size
});





module.exports = upload;
