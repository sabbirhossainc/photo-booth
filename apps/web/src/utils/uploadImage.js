import { UPLOAD_SIGNATURE_ENDPOINT } from "../consts";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Check a picked file before uploading.
 * @param {File} file
 * @returns {string|null} An error message, or null when the file is fine
 */
export const validateImage = (file) => {
  if (!file) return "Please choose an image";
  if (!file.type?.startsWith("image/")) return "Please choose an image file";
  if (file.size > MAX_IMAGE_BYTES) return "Image must be 5 MB or smaller";
  return null;
};

/**
 * Upload one image straight from the browser to Cloudinary.
 *
 * 1. Ask our API for a short-lived upload signature.
 * 2. Send the file directly to Cloudinary with that signature.
 *
 * The image bytes never pass through our API.
 *
 * @param {import("axios").AxiosInstance} api - Authenticated API client
 * @param {File} file - Image picked by the user
 * @param {"post"|"avatar"} kind - What the image is for
 * @returns {Promise<{url: string, publicId: string, width?: number, height?: number}>}
 */
export const uploadImage = async (api, file, kind) => {
  const problem = validateImage(file);
  if (problem) throw new Error(problem);

  const { data: sig } = await api.post(UPLOAD_SIGNATURE_ENDPOINT, { kind });

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", sig.apiKey);
  form.append("timestamp", sig.timestamp);
  form.append("signature", sig.signature);
  form.append("folder", sig.folder);
  form.append("allowed_formats", sig.allowedFormats);

  // Plain fetch: Cloudinary must not receive our API's Authorization header.
  const response = await fetch(sig.uploadUrl, { method: "POST", body: form });
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result?.error?.message || "Image upload failed");
  }

  // Cloudinary reports the size; sending it lets the feed reserve the right space before the image loads
  return { url: result.secure_url, publicId: result.public_id, width: result.width, height: result.height };
};
