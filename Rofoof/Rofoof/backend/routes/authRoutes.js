import { Router } from "express";
import { 
    registerUser, 
    verifyOTP, 
    completeProfile, 
    registerAdmin, 
    loginUser, 
    getProfile, 
    updateProfile, 
    getUsers 
} from "../controllers/authControllers.js";
import { authenticateToken, authorizeRole } from "../middleware/authMiddleware.js";
const authRouter = Router();

// Student Routes
authRouter.post("/register", registerUser);
authRouter.post("/verify-otp", verifyOTP);
authRouter.post("/complete-profile", completeProfile);
authRouter.post("/login", loginUser);
authRouter.get("/profile", authenticateToken, getProfile);
authRouter.put("/update-profile", authenticateToken, updateProfile);

// Admin Routes
authRouter.post("/register-admin", registerAdmin);
authRouter.get("/users", authenticateToken, authorizeRole("admin"), getUsers);

export default authRouter;