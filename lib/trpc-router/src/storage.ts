/**
 * WealthCare 360 — Local File Storage
 * Documents are stored on the local filesystem under /tmp/wc360-uploads/.
 * Swap this implementation for S3 or Replit Object Storage in production.
 */
import { createHash } from "crypto";
import { mkdir, writeFile, readFile } from "fs/promises";
import path from "path";

const UPLOAD_DIR = "/tmp/wc360-uploads";

async function ensureDir() {
  await mkdir(UPLOAD_DIR, { recursive: true });
}

export async function storagePut(
  fileName: string,
  fileBuffer: Buffer,
  _mimeType: string
): Promise<{ fileKey: string; fileUrl: string }> {
  await ensureDir();
  const hash = createHash("sha256")
    .update(fileName + Date.now())
    .digest("hex")
    .slice(0, 16);
  const ext = fileName.split(".").pop() ?? "bin";
  const fileKey = `uploads/${hash}.${ext}`;
  const filePath = path.join(UPLOAD_DIR, `${hash}.${ext}`);
  await writeFile(filePath, fileBuffer);
  const fileUrl = `/api/documents/file/${hash}.${ext}`;
  return { fileKey, fileUrl };
}

export async function storageGetSignedUrl(fileKey: string): Promise<string> {
  const name = fileKey.replace("uploads/", "");
  return `/api/documents/file/${name}`;
}

export async function storageGetBuffer(fileKey: string): Promise<Buffer> {
  await ensureDir();
  const name = fileKey.replace("uploads/", "");
  const filePath = path.join(UPLOAD_DIR, name);
  return readFile(filePath);
}
