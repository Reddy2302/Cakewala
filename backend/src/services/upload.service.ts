import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { env } from '../config/env.js';

const hasCloudinary =
  Boolean(env.cloudinaryCloudName) &&
  Boolean(env.cloudinaryApiKey) &&
  Boolean(env.cloudinaryApiSecret);

if (hasCloudinary) {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
  });
}

export async function uploadImageBuffer(
  buffer: Buffer,
  originalName: string,
  folder = 'maison-creme'
): Promise<string> {
  if (hasCloudinary) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder, resource_type: 'image' },
        (error, result) => {
          if (error || !result) return reject(error ?? new Error('Cloudinary upload failed'));
          resolve(result.secure_url);
        }
      );
      stream.end(buffer);
    });
  }

  // Validated local fallback
  const uploadRoot = path.resolve(process.cwd(), env.uploadsDir, folder);
  fs.mkdirSync(uploadRoot, { recursive: true });
  const ext = path.extname(originalName).toLowerCase() || '.jpg';
  const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(uploadRoot, safeName);
  fs.writeFileSync(fullPath, buffer);
  return `${env.publicApiUrl}/uploads/${folder}/${safeName}`;
}
