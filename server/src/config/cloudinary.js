import { v2 as cloudinary } from "cloudinary";

const hasExplicitConfig = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);

export const isCloudinaryConfigured = Boolean(process.env.CLOUDINARY_URL || hasExplicitConfig);

// CLOUDINARY_URL is picked up automatically by the SDK. Explicit vars need config().
if (hasExplicitConfig) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export default cloudinary;
