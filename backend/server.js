import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import apiRoutes from "./routes/api.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Main API Routes
app.use("/api", apiRoutes);

app.get("/", (req, res) => {
  res.send("🚀 DevFusion Fullstack Backend Running");
});

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`✅ DevFusion Server running on http://localhost:${PORT}`);
});