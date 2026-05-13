const express = require("express");
const router = express.Router();
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const Application = require("../models/Application");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: { folder: "djrentals-ids", allowed_formats: ["jpg","jpeg","png","pdf"] }
});

const upload = multer({ storage: storage });

router.get("/", async (req, res) => {
  try {
    const applications = await Application.find().sort({ submittedAt: -1 });
    const normalized = applications.map(app => {
      const doc = app.toObject();
      doc.status = (doc.status || 'pending').toString().toLowerCase();
      return doc;
    });
    res.json(normalized);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/submit", upload.fields([
  { name: "fileUploadFront", maxCount: 1 },
  { name: "fileUploadBack",  maxCount: 1 }
]), async (req, res) => {
  try {
    var appData = req.body;
    if (req.files && req.files["fileUploadFront"]) {
      appData.idFrontUrl = req.files["fileUploadFront"][0].path;
    }
    if (req.files && req.files["fileUploadBack"]) {
      appData.idBackUrl = req.files["fileUploadBack"][0].path;
    }
    const application = new Application(appData);
    await application.save();
    console.log(">>> Saved:", appData.fullName);
    res.json({ success: true });
  } catch (err) {
    console.error("Save error:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.patch("/:id/status", async (req, res) => {
  try {
    const status = (req.body.status || '').toString().toLowerCase();
    if (!['pending','approved','rejected'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status' });
    }
    await Application.findByIdAndUpdate(req.params.id, { status });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await Application.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false });
  }
});

module.exports = router;