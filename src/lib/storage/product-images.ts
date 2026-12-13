import { createBrowserSupabase } from "@/lib/supabase/browser";
import { createAdminClient } from "@/lib/supabase/admin";

export const PRODUCT_IMAGE_BUCKET = "product-images";
export const KAY_PRODUCT_IMAGE_FOLDER = "kay";
export const MAX_PRODUCT_IMAGES = 3;
export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const EXT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

export function contentTypeForImageName(name: string): string | null {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return EXT_TYPES[ext] ?? null;
}

export function validateProductImageFile(file: File): string | null {
  if (!ALLOWED_TYPES.has(file.type)) {
    return "Use JPG, PNG, WebP, or GIF.";
  }
  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    return "Each image must be under 5 MB.";
  }
  return null;
}

/** Longest side, in pixels, that product photos are stored at. */
const MAX_IMAGE_EDGE = 1600;
/** Photos above this size are re-encoded even if they're small enough in pixels. */
const REENCODE_ABOVE_BYTES = 700 * 1024;

/**
 * Scale big phone photos down before uploading, so the shop serves light files
 * (images are not resized by the server). GIFs are left alone to keep animation.
 * If anything goes wrong, the original file is used.
 */
export async function shrinkImageFile(file: File): Promise<File> {
  if (file.type === "image/gif" || typeof createImageBitmap !== "function") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= REENCODE_ABOVE_BYTES) {
      bitmap.close();
      return file;
    }
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const toBlob = (type: string, quality: number) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
    // WebP keeps transparency; browsers that can't write it fall back to JPEG.
    let blob = await toBlob("image/webp", 0.85);
    let ext = "webp";
    if (!blob || blob.type !== "image/webp") {
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      blob = await toBlob("image/jpeg", 0.85);
      ext = "jpg";
    }
    if (!blob || blob.size >= file.size) return file;
    const base = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${base}.${ext}`, { type: blob.type });
  } catch {
    return file;
  }
}

export async function uploadProductImage(
  vendorId: string,
  original: File,
): Promise<string> {
  if (!ALLOWED_TYPES.has(original.type)) throw new Error("Use JPG, PNG, WebP, or GIF.");
  // Phone photos are often over 5 MB; shrink first, then check the size.
  const file = await shrinkImageFile(original);
  const validationError = validateProductImageFile(file);
  if (validationError) throw new Error(validationError);

  const supabase = createBrowserSupabase();
  if (!supabase) throw new Error("Storage is not configured.");

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const safeExt = ["jpg", "jpeg", "png", "webp", "gif"].includes(ext)
    ? ext.replace("jpeg", "jpg")
    : "jpg";
  const path = `${vendorId}/${crypto.randomUUID()}.${safeExt}`;

  const { error } = await supabase.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });

  if (error) throw new Error(error.message);

  const { data } = supabase.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .getPublicUrl(path);

  return data.publicUrl;
}

export async function uploadProductImageAdmin(
  vendorId: string,
  bytes: Uint8Array,
  fileName: string,
): Promise<string> {
  const admin = createAdminClient();
  if (!admin) throw new Error("File storage is not configured.");

  const contentType = contentTypeForImageName(fileName);
  if (!contentType) throw new Error(`${fileName} must be JPG, PNG, WebP, or GIF.`);
  if (bytes.byteLength > MAX_PRODUCT_IMAGE_BYTES) {
    throw new Error(`${fileName} exceeds the 5MB limit.`);
  }

  const ext = fileName.split(".").pop()?.toLowerCase() || "jpg";
  const safeExt = ["jpg", "jpeg", "png", "webp", "gif"].includes(ext)
    ? ext.replace("jpeg", "jpg")
    : "jpg";
  const path = `${vendorId}/${crypto.randomUUID()}.${safeExt}`;

  const { error } = await admin.storage.from(PRODUCT_IMAGE_BUCKET).upload(path, bytes, {
    cacheControl: "3600",
    upsert: false,
    contentType,
  });

  if (error) throw new Error(`Could not upload ${fileName}.`);

  const { data } = admin.storage.from(PRODUCT_IMAGE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

