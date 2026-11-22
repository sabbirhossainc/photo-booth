const cloudinary = require("cloudinary").v2;
const config = require("./env");

/**
 * Media storage on Cloudinary.
 *
 * Browsers upload images straight to Cloudinary using a short-lived signature
 * from this API, then send the resulting URL and public id back. The API only
 * stores URLs; image bytes never pass through it.
 */

const { cloudName, apiKey, apiSecret, folderRoot } = config.cloudinary;

const KINDS = ["post", "avatar"];
const ALLOWED_FORMATS = "jpg,jpeg,png,webp,gif";

const isConfigured = () => Boolean(cloudName && apiKey && apiSecret);

if (isConfigured()) {
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
}

/** Folder that uploads of one kind go to, e.g. photobooth/prod/posts */
const folderFor = (kind) => `${folderRoot}/${kind}s`;

/**
 * Create signed upload parameters for one image.
 * @param {String} kind - "post" or "avatar"
 * @returns {Object} Everything the browser needs to upload to Cloudinary
 */
const signUpload = (kind) => {
  const timestamp = Math.round(Date.now() / 1000);
  const folder = folderFor(kind);
  const paramsToSign = { timestamp, folder, allowed_formats: ALLOWED_FORMATS };
  const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    allowedFormats: ALLOWED_FORMATS,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
  };
};

/**
 * Check that an image URL and public id came from this app's Cloudinary
 * folder for the given kind. Rejects images hosted anywhere else.
 */
const isOwnImage = (url, publicId, kind) => {
  if (typeof url !== "string" || typeof publicId !== "string" || !cloudName) return false;
  const prefix = `https://res.cloudinary.com/${cloudName}/image/upload/`;
  return url.startsWith(prefix) && publicId.startsWith(`${folderFor(kind)}/`) && url.includes(`/${publicId}.`);
};

/**
 * Delete an image from Cloudinary. Best effort: failures are logged and never
 * thrown, so they can't fail the user's action.
 * @param {String} publicId - Cloudinary public id (may be empty)
 */
const removeImage = async (publicId) => {
  if (!publicId || !isConfigured()) return;
  try {
    const result = await cloudinary.uploader.destroy(publicId, { invalidate: true });
    if (result.result !== "ok" && result.result !== "not found") {
      console.error(`Cloudinary delete of ${publicId} returned`, result.result);
    }
  } catch (error) {
    console.error(`Cloudinary delete of ${publicId} failed:`, error.message || error);
  }
};

module.exports = { KINDS, isConfigured, signUpload, isOwnImage, removeImage, folderFor };
