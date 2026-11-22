"use client";

// Client-side avatar processing: square center-crop + downscale to JPEG
// data URL small enough for the API payload.

const OUTPUT_SIZE = 320;
const JPEG_QUALITY = 0.85;
const BANNER_MAX_WIDTH = 1600;
const BANNER_MAX_HEIGHT = 900;

export async function fileToAvatarDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Выбери файл изображения (PNG или JPEG)");
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error("Файл слишком большой (до 12 МБ)");
  }

  const bitmap = await createImageBitmap(file);
  try {
    const crop = Math.min(bitmap.width, bitmap.height);
    const out = Math.min(OUTPUT_SIZE, crop);

    const canvas = document.createElement("canvas");
    canvas.width = out;
    canvas.height = out;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Не удалось обработать изображение");
    }
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      bitmap,
      (bitmap.width - crop) / 2,
      (bitmap.height - crop) / 2,
      crop,
      crop,
      0,
      0,
      out,
      out
    );
    return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  } finally {
    bitmap.close();
  }
}

export async function fileToBannerDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Выбери файл изображения");
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error("Файл слишком большой (до 12 МБ)");
  }

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(
      1,
      BANNER_MAX_WIDTH / bitmap.width,
      BANNER_MAX_HEIGHT / bitmap.height,
    );
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Не удалось обработать изображение");
    }
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.88);
  } finally {
    bitmap.close();
  }
}
