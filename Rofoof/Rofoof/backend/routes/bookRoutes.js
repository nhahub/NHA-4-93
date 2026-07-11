import express from "express";
import { applyFine, clearFine, getFineSettings, getIssues, getStudentIssues, issueManualBook, returnBook, updateFineSettings } from "../controllers/bookControllers.js";
import { authenticateToken, authorizeRole } from "../middleware/authMiddleware.js";

const bookRouter = express.Router();

bookRouter.get('/fine-settings' , authenticateToken , getFineSettings);
bookRouter.get('/issues/student' , authenticateToken , authorizeRole("user") , getStudentIssues );

// admin
bookRouter.get("/issues" , authenticateToken , authorizeRole("admin") , getIssues);
bookRouter.post("/issue-manual" , authenticateToken , authorizeRole("admin") , issueManualBook);
bookRouter.put("/issues/:id/return" , authenticateToken , authorizeRole("admin") , returnBook);
bookRouter.put("/issues/:id/fine" , authenticateToken , authorizeRole("admin") , applyFine);
bookRouter.put("/issue/:id/clear-fine" , authenticateToken , authorizeRole("admin") , clearFine );
bookRouter.put("/fine-settings" , authenticateToken , authorizeRole("admin") , updateFineSettings);


export default bookRouter;