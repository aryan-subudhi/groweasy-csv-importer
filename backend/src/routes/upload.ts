import { Router } from 'express';
import multer from 'multer';
import { handleUpload } from '../controllers/uploadController.js';

const router = Router();

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

// We only need the POST route for SSE since fetch() + ReadableStream supports POST
router.post('/', upload.single('file'), handleUpload);

export default router;
