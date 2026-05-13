const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/skyrun";
mongoose.connect(mongoUri)
  .then(() => console.log("✅ Admin connected to MongoDB"))
  .catch((err) => console.log("❌ Admin DB error:", err.message));

const Application = require("./models/Application");
const applicationsRouter = require("./routes/applications");

app.use("/api/applications", applicationsRouter);

app.get("/api/stats", async (req, res) => {
  try {
    const total = await Application.countDocuments();
    const pending = await Application.countDocuments({ status: "pending" });
    const approved = await Application.countDocuments({ status: "approved" });
    const rejected = await Application.countDocuments({ status: "rejected" });
    res.json({ total, pending, approved, rejected });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin users from .env
const adminUsers = [
  { 
    username: process.env.ADMIN_USERNAME || "admin",
    password: process.env.ADMIN_PASSWORD || "skyrun2026", 
    role: "admin", 
    name: "Admin" 
  }
];

app.post("/admin/login", (req, res) => {
  const { username, password } = req.body;
  const user = adminUsers.find(u => 
    u.username === username && u.password === password
  );
  if (user) {
    res.json({ success: true, user: { username: user.username, name: user.name, role: user.role } });
  } else {
    res.status(401).json({ success: false });
  }
});

const PORT = process.env.ADMIN_PORT || 4000;

app.patch("/admin/status/:id", async (req, res) => {
  try {
    await Application.findByIdAndUpdate(req.params.id, { status: req.body.status });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Admin Panel API running on Port ${PORT}`);
});