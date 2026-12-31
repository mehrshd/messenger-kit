
import path from "node:path";
import { mkdir } from "node:fs/promises";

export const uploadDir = path.resolve(process.cwd(), "uploads");

export async function ensureUploadDirectory(): Promise<void> {
    await mkdir(uploadDir, { recursive: true });
}
