import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError.js';
import {
  generateSafeUploadFilename,
  normalizeMimeType,
} from '../middleware/upload.middleware.js';
import type { IFileRepository } from '../repositories/interfaces.js';

export class UploadController {
  constructor(private readonly fileRepo: IFileRepository) {}

  upload = async (req: Request, res: Response): Promise<void> => {
    if (!req.file) {
      throw AppError.badRequest('No file uploaded.');
    }

    const mimeType = normalizeMimeType(req.file.mimetype) || req.file.mimetype;
    const filename = generateSafeUploadFilename(req.file.originalname, mimeType);

    const saved = await this.fileRepo.save({
      filename,
      mimeType,
      sizeBytes: req.file.size,
      data: req.file.buffer,
    });

    res.status(201).json({
      file: {
        url: `/uploads/${saved.filename}`,
        fileName: req.file.originalname,
        mimeType: saved.mimeType,
        sizeBytes: saved.sizeBytes,
      },
    });
  };

  serve = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const filename = req.params.filename;
    if (!filename || filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      next();
      return;
    }

    const stored = await this.fileRepo.findByFilename(filename);
    if (!stored) {
      next();
      return;
    }

    const buffer = Buffer.from(stored.data);
    const total = buffer.byteLength;

    res.setHeader('Content-Type', stored.mimeType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

    const rangeHeader = req.headers.range;
    if (rangeHeader && rangeHeader.startsWith('bytes=')) {
      const [rawStart, rawEnd] = rangeHeader.replace('bytes=', '').split('-');
      const start = rawStart ? Number.parseInt(rawStart, 10) : 0;
      const end = rawEnd ? Number.parseInt(rawEnd, 10) : total - 1;

      if (
        Number.isNaN(start) ||
        Number.isNaN(end) ||
        start < 0 ||
        end >= total ||
        start > end
      ) {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }

      const chunk = buffer.subarray(start, end + 1);
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', chunk.byteLength);
      res.end(chunk);
      return;
    }

    res.status(200);
    res.setHeader('Content-Length', total);
    res.end(buffer);
  };
}
