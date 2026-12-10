import crypto from 'node:crypto';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024; // 5MB

export function validateScreenshotDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    return { valid: false, error: 'Invalid image format.' };
  }
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    return { valid: false, error: 'Malformed base64 image.' };
  }
  const mime = match[1].toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    return { valid: false, error: 'Only JPG, JPEG, PNG, and WebP images are allowed.' };
  }
  const byteLength = Buffer.byteLength(match[2], 'base64');
  if (byteLength > MAX_BYTES) {
    return { valid: false, error: 'Screenshot must be 5MB or smaller.' };
  }
  return { valid: true, mime, byteLength };
}

export async function uploadImageToCloudinary(dataUrl, folder = 'chhabikatha_products') {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('Cloudinary credentials are not configured on the server.');
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signaturePayload = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(signaturePayload).digest('hex');

  const body = new URLSearchParams({
    file: dataUrl,
    api_key: apiKey,
    timestamp: String(timestamp),
    folder,
    signature
  });

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || 'Cloudinary upload failed.');
  }
  return { url: data.secure_url, publicId: data.public_id };
}

export async function uploadScreenshotToCloudinary(dataUrl) {
  const { url } = await uploadImageToCloudinary(dataUrl, 'chhabikatha_upi_screenshots');
  return url;
}
