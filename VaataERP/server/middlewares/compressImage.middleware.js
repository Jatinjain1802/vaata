// src/middlewares/compressMiddleware.js
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

sharp.cache(false);

const compressImagesMiddleware = async (req, res, next) => {
  try {
    // Handle both req.file (single) and req.files (object with arrays from upload.fields)
    let files = [];

    if (req.file) {
      // Single file upload
      files = [req.file];
    } else if (req.files) {
      // Multiple files from upload.fields() - flatten the nested arrays
      if (Array.isArray(req.files)) {
        files = req.files;
      } else {
        // req.files is an object like { fieldname: [file1, file2, ...] }
        files = Object.values(req.files).flat();
      }
    }

    if (!files.length) return next();

    const compressPromises = files.map(async (file) => {
      const ext = path.extname(file.originalname).toLowerCase();

      // Skip PDFs or non-image files
      if (ext === '.pdf') return;

      const inputPath = file.path;

      // Compress to temporary file
      await sharp(inputPath)
        .resize({ width: 1024, withoutEnlargement: true })  // optional resize
        .jpeg({ quality: 70 })    // compress jpeg
        .toFile(inputPath + '_tmp');

      // Delete original file then rename temp file to original
      try {
        if (fs.existsSync(inputPath)) {
          fs.unlinkSync(inputPath);
        }
        fs.renameSync(inputPath + '_tmp', inputPath);
      } catch (e) {
        console.error("Error renaming compressed file:", e);
        // clean up temp file if rename fails
        if (fs.existsSync(inputPath + '_tmp')) {
          fs.unlinkSync(inputPath + '_tmp');
        }
      }
    });

    await Promise.all(compressPromises);

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = compressImagesMiddleware;
