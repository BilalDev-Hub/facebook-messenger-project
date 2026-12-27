import type { PrismaClient } from '@prisma/client';
import type { IFileRepository, StoredFileRecord } from './interfaces.js';

export class PrismaFileRepository implements IFileRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async save(data: {
    filename: string;
    mimeType: string;
    sizeBytes: number;
    data: Uint8Array;
  }): Promise<{ filename: string; mimeType: string; sizeBytes: number }> {
    const bytes = new Uint8Array(new ArrayBuffer(data.data.byteLength));
    bytes.set(data.data);

    const saved = await this.prisma.storedFile.create({
      data: {
        filename: data.filename,
        mimeType: data.mimeType,
        sizeBytes: data.sizeBytes,
        data: bytes,
      },
      select: {
        filename: true,
        mimeType: true,
        sizeBytes: true,
      },
    });
    return saved;
  }

  async findByFilename(filename: string): Promise<StoredFileRecord | null> {
    const row = await this.prisma.storedFile.findUnique({ where: { filename } });
    if (!row) return null;
    return {
      id: row.id,
      filename: row.filename,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      data: row.data,
      createdAt: row.createdAt,
    };
  }
}
