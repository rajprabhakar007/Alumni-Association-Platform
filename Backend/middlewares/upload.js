import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "../config/cloudinary.js";

const createStorage = (allowedFormats) => new CloudinaryStorage({
    cloudinary,
    params: {
        folder: "AlmaConnect",
        allowed_formats: allowedFormats,
    },
});

const createUpload = (allowedFormats) => multer({
    storage: createStorage(allowedFormats),
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
    },
});

const upload = createUpload(["jpg", "jpeg", "png", "webp", "pdf"]);

export const imageUpload = createUpload(["jpg", "jpeg", "png", "webp"]);

export default upload;
