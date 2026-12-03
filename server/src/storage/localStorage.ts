import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const DEFAULT_UPLOAD_ROOT =
  process.env.VERCEL === "1"
    ? path.join(os.tmpdir(), "propsaathi-uploads")
    : path.resolve(process.cwd(), process.env.UPLOAD_DIR || "./uploads");

export interface StoredFileResult {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
  size: number;
}

export class LocalStorageProvider {
  constructor(private readonly rootDir: string = DEFAULT_UPLOAD_ROOT) {}

  getPropertyDir(propertyId: string): string {
    const safePropId = propertyId.replace(/[^a-zA-Z0-9_-]/g, "");
    const dir = path.join(this.rootDir, "properties", safePropId);
    fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  saveBuffer(
    propertyId: string,
    originalName: string,
    mimeType: string,
    buffer: Buffer,
  ): StoredFileResult {
    const id = crypto.randomUUID();
    const ext = path.extname(originalName).toLowerCase() || ".jpg";
    const safeExt = [".jpg", ".jpeg", ".png", ".webp", ".avif"].includes(ext)
      ? ext
      : ".jpg";
    const filename = `${id}${safeExt}`;
    const targetDir = this.getPropertyDir(propertyId);
    const fullPath = path.join(targetDir, filename);
    fs.writeFileSync(fullPath, buffer);
    return {
      id,
      filename,
      url: `/api/media/${encodeURIComponent(propertyId)}/${encodeURIComponent(filename)}`,
      mimeType,
      size: buffer.length,
    };
  }

  resolveFilePath(propertyId: string, filename: string): string | null {
    const safePropId = propertyId.replace(/[^a-zA-Z0-9_-]/g, "");
    const safeFile = path.basename(filename);
    const fullPath = path.join(this.rootDir, "properties", safePropId, safeFile);
    if (!fs.existsSync(fullPath)) {
      return null;
    }
    return fullPath;
  }
}

export const storageProvider = new LocalStorageProvider();
