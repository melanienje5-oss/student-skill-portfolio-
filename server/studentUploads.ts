import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { ENV } from "./_core/env";
import { storagePut } from "./storage";

export type UploadPurpose = "profile" | "project" | "certificate";
const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};
const IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const IMAGE_LIMIT = 3 * 1024 * 1024;
const DOCUMENT_LIMIT = 5 * 1024 * 1024;

function matchesFileSignature(mimeType: string, bytes: Buffer) {
  if (mimeType === "image/png") return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mimeType === "image/webp") return bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if (mimeType === "application/pdf") return bytes.subarray(0, 5).toString("ascii") === "%PDF-";
  return false;
}

export async function saveStudentUpload(userId: number, purpose: UploadPurpose, mimeType: string, base64: string): Promise<string> {
  const extension = MIME_EXTENSIONS[mimeType];
  if (!extension) throw new Error("Allowed file types are JPG, PNG, WebP and PDF.");
  if (purpose !== "certificate" && !IMAGE_MIMES.has(mimeType)) throw new Error("Profile and project images must be JPG, PNG or WebP.");
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64)) throw new Error("The uploaded file encoding is invalid.");

  const bytes = Buffer.from(base64, "base64");
  const limit = mimeType === "application/pdf" ? DOCUMENT_LIMIT : IMAGE_LIMIT;
  if (bytes.length < 1 || bytes.length > limit) throw new Error(`File size must be below ${mimeType === "application/pdf" ? "5 MB" : "3 MB"}.`);
  if (!matchesFileSignature(mimeType, bytes)) throw new Error("The file contents do not match the selected file type.");

  const key = `students/${userId}/${purpose}/${randomUUID()}.${extension}`;
  if (ENV.forgeApiUrl && ENV.forgeApiKey) {
    const stored = await storagePut(key, bytes, mimeType);
    return stored.url;
  }

  // Local-only demonstration fallback: files persist on disk in ./uploads and are served
  // by the Express app. Preview/production use the platform's durable managed object store.
  const root = path.resolve(process.cwd(), "uploads");
  const localPath = path.resolve(root, key);
  if (!localPath.startsWith(`${root}${path.sep}`)) throw new Error("Invalid upload path.");
  await mkdir(path.dirname(localPath), { recursive: true });
  await writeFile(localPath, bytes, { flag: "wx", mode: 0o640 });
  return `/uploads/${key}`;
}
