/**
 * A picture the visitor chose, made small and re-encoded to keep in this browser: a data URL. The browser
 * discards the file name and the camera's metadata. Nothing is ever picked from the workspace by itself.
 */
export async function uploadImage(file, side = 720) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 8000000) throw Error("Choose a JPEG, PNG or WebP under 8 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const ratio = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#f5e9d9";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.86);
  } finally { bitmap.close(); }
}
