import type { Request, Response } from 'express';
import { AppError } from '../errors/AppError.js';

export class UploadController {
  upload = async (req: Request, res: Response): Promise<void> => {
    if (!req.file) {
      throw AppError.badRequest('No file uploaded.');
    }

    res.status(201).json({
      file: {
        url: `/uploads/${req.file.filename}`,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
      },
    });
  };
}
