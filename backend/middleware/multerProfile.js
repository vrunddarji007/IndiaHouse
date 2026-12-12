const multer = require('multer');
const path = require('path');

const storage = multer.memoryStorage();

function checkFileType(file, cb) {
  const allowedExts = new Set(['.jpg', '.jpeg', '.png']);
  const allowedMimes = new Set(['image/jpeg', 'image/png']);
  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedExts.has(ext) && allowedMimes.has(file.mimetype)) {
    return cb(null, true);
  }
  cb(new Error('Only JPG, JPEG, and PNG images are allowed'));
}

const profileUpload = multer({
  storage,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB
  },
  fileFilter(req, file, cb) {
    checkFileType(file, cb);
  },
});

module.exports = profileUpload;
