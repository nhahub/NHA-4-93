import express from "express";
import cors from "cors";
import "dotenv/config";
import { connectDB } from "./config/db.js";
import authRouter from "./routes/authRoutes.js";
import studentRouter from "./routes/studentRoutes.js";
import bookRouter from "./routes/bookRoutes.js";
import catalogRouter from "./routes/catalogRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import path from "path";

const port = 5000;
const app = express();

// middleware
app.use(cors());
app.use(express.json());

// Datebase
connectDB()

// Routes
app.use("/api/auth",authRouter);
app.use("/api/students", studentRouter);
app.use("/api/books" , bookRouter);
app.use("/api/catalog", catalogRouter);
app.use("/api/upload", uploadRoutes);

const __dirname = path.resolve();
app.use("/uploads", express.static(path.join(__dirname, "/uploads")));


app.get("/", (req, res) => {
  res.send("Api is working");
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
