import express from "express";
import { authenticateToken, authorizeRole } from "../middleware/authMiddleware.js";
import { addBook, getBooks, requestBorrow, getPendingRequests, updateRequestStatus, updateBook, deleteBook } from "../controllers/catalogController.js";

const catalogRouter = express.Router();

// Public/Student routes
catalogRouter.get("/books", authenticateToken, getBooks);
catalogRouter.post("/requests", authenticateToken, authorizeRole("user", "admin"), requestBorrow);

// Admin routes
catalogRouter.post("/books", authenticateToken, authorizeRole("admin"), addBook);
catalogRouter.put("/books/:id", authenticateToken, authorizeRole("admin"), updateBook);
catalogRouter.delete("/books/:id", authenticateToken, authorizeRole("admin"), deleteBook);
catalogRouter.get("/requests", authenticateToken, authorizeRole("admin"), getPendingRequests);
catalogRouter.patch("/requests/:id", authenticateToken, authorizeRole("admin"), updateRequestStatus);

export default catalogRouter;
