import express from "express";
import {authenticateToken , authorizeRole} from "../middleware/authMiddleware.js"
import { searchStudentsByRoll } from "../controllers/studentController.js";


const studentRouter = express.Router();

studentRouter.get("/search-by-roll" , authenticateToken , authorizeRole("admin") , searchStudentsByRoll);

export default studentRouter;