import { v2 as cloudinary } from "cloudinary";
import { Router } from "express";
import multer from "multer";
import { auth } from "../../middleware/auth.js";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";

const DOCS = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 12 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype) || DOCS.includes(file.mimetype))
      return cb(null, true);
    cb(new AppError(400, "Only images, PDF and Word files are allowed"));
  },
});

const save = (file: Express.Multer.File, folder: string) =>
  new Promise<{ url: string; publicId: string; name: string }>((resolve, reject) => {
    const raw = DOCS.includes(file.mimetype);
    const options = raw
      ? {
        folder,
        resource_type: "raw" as const,
        public_id: `${Date.now()}-${file.originalname.replace(/[^\w.-]/g, "_")}`,
      }
      : { folder, resource_type: "image" as const };
    cloudinary.uploader
      .upload_ZappMart(options, (error, result) =>
        error || !result
          ? reject(new AppError(502, "Upload failed"))
          : resolve({
            url: result.secure_url,
            publicId: result.public_id,
            name: file.originalname,
          }),
      )
      .end(file.buffer);
  });

const router = Router();
router.post(
  "/",
  auth(),
  upload.array("files", 12),
  catchAsync(async (req, res) => {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME ?? "",
      api_key: process.env.CLOUDINARY_API_KEY ?? "",
      api_secret: process.env.CLOUDINARY_API_SECRET ?? "",
    });
    const files = req.files as Express.Multer.File[] | undefined;
    if (!files?.length) throw new AppError(400, "Choose a file to upload");
    const folder = String(req.query.folder ?? "").replace(/[^a-z-]/g, "") || "general";
    res
      .status(201)
      .json({
        success: true,
        data: await Promise.all(files.map((f) => save(f, `marketplace/${folder}`))),
      });
  }),
);

export const UploadRoutes = router;
