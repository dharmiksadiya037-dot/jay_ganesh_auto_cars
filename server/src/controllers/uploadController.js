import fs from "fs/promises";
import path from "path";
import cloudinary, { isCloudinaryConfigured } from "../config/cloudinary.js";
import asyncHandler from "../utils/asyncHandler.js";

/** @route POST /api/upload @access Admin */
export const uploadImages = asyncHandler(async (req, res) => {
  if (!req.files?.length) {
    res.status(400);
    throw new Error("No images uploaded");
  }

  const urls = [];

  for (const file of req.files) {
    if (isCloudinaryConfigured) {
      try {
        const result = await cloudinary.uploader.upload(file.path, {
          folder: "jay-ganesh-auto-cars",
        });
        urls.push(result.secure_url);
        await fs.unlink(file.path).catch(() => {});
      } catch (err) {
        console.error("Cloudinary upload failed:", err.message);
        res.status(502);
        throw new Error("Image upload failed. Please try again.");
      }
    } else {
      // No cloud credentials — serve locally from /uploads/<name>
      urls.push(`/uploads/${path.basename(file.path)}`);
    }
  }

  res.status(201).json({ urls });
});
