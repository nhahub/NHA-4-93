import User from "../models/User.js";
import { generate } from "otp-generator";
import sendOTP from "../utils/sendOTP.js";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import jwt from "jsonwebtoken";

// registration of a student step1: register user and send otp 
export async function registerUser(req, res) {
    try {
        const { name, email, phone, password } = req.body;
        if (!email) return res.status(400).json({ message: "enter your email" });
        
        const cleanPhone = phone ? phone.toString().replace(/\D/g, "") : "";
        if (cleanPhone.length !== 11) {
            return res.status(400).json({ message: "invalid phone number" });
        }
        
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            if (existingUser.isVerified) return res.status(400).json({ message: "User Already exists" }); 
            await User.deleteOne({ email });
        }
        
        const otp = generate(6, { upperCaseAlphabets: false, lowerCaseAlphabets: false, specialCharacters: false });
        
        try {
            await sendOTP(email, otp);
        } catch (EmailError) {
            console.error("Email sending OTP error", EmailError);
            return res.status(500).json({ message: "Error in sending OTP, please try again" });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        const otpExpiry = new Date(Date.now() + 5 * 60 * 1000);
        const studentId = `ST-${uuidv4().slice(0, 8).toUpperCase()}`;
        
        const user = await User.create({
            name, email, phone: cleanPhone, 
            password: hashedPassword, otp, otpExpiry, studentId
        });
        
        res.status(201).json({ message: "OTP sent successfully", user });
    } catch (error) {
        console.error("Error registering user :", error);
        res.status(500).json({ message: "Error registering user", error: error.message });
    }
}

// step 2: verify otp
export async function verifyOTP(req, res) {
    try {
        const { email, otp } = req.body;
        if (!email) return res.status(400).json({ message: "Email is required" });
        
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: "User not found" });
        
        if (user.otp !== otp || new Date() > new Date(user.otpExpiry)) {
            return res.status(400).json({ message: "Invalid or expired otp" });
        }
        
        Object.assign(user, { isVerified: true, otp: null, otpExpiry: null });
        await user.save();
        res.status(200).json({ message: "User verified successfully" });
    } catch (error) {
        console.error("Error verifying OTP", error);
        res.status(500).json({ message: "Error verifying OTP", error: error.message });
    }
}

// step 3: complete profile 
export async function completeProfile(req, res) {
    try {
        const { email, department, stream, semester, year, rollNo } = req.body;
        if (!email) return res.status(400).json({ message: "Email is required" });

        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: "User not found" });
        if (!user.isVerified) return res.status(400).json({ message: "User not verified" });
        Object.assign(user, { department, stream, semester, year, rollno: rollNo, isProfileCompleted: true });
        await user.save();
        res.status(200).json({ message: "Profile completed successfully" });
    } catch (error) {
        console.error("Error Completing profile", error);
        res.status(500).json({ message: "Error Completing profile", error: error.message });
    }
}

// login as a student
export async function loginUser(req, res) {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and Password are required"
            });
        }
        
        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ success: false, message: "User not found" });
        
        if (!user.isVerified) {
            return res.status(403).json({
                success: false,
                message: "Please verify your email before logging in"
            });
        }
        
        if (!(await bcrypt.compare(password, user.password))) {
            return res.status(400).json({
                success: false,
                message: "Invalid credentials"
            });
        }
        
        const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" });
        const { password: _, ...userResponse } = user.toObject();

        res.status(200).json({
            success: true,
            token,
            user: userResponse
        });
    } catch (error) {
        console.error("Error logging in :", error);
        return res.status(500).json({ success: false, message: error.message });
    }
}

// get current user profile 
export async function getProfile(req, res) {
    try {
        const user = await User.findById(req.user.id).select("-password");
        if (!user) return res.status(404).json({ message: "user not found" });

        res.status(200).json({ success: true, user });
    } catch (error) {
        console.error("Error Fetching user profile :", error);
        return res.status(500).json({ message: "Error Fetching user profile", error: error.message });
    }
}

// update user profile
export async function updateProfile(req, res) {
    try {
        const { name, email, phone, department, stream, semester, academicYear, rollNumber } = req.body;
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        if (email) {
            const normalizedEmail = email.trim().toLowerCase();
            if (normalizedEmail !== user.email.toLowerCase()) {
                if (user.role === "user") {
                    return res.status(400).json({ message: "Students are not allowed to change their email address" });
                }
                if (await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } })) {
                    return res.status(400).json({ message: "Email already in use" });
                }
                user.email = normalizedEmail;
            }
        }
        if (phone) {
            const cleanPhone = phone.toString().replace(/\D/g, "");
            if (cleanPhone.length !== 11) {
                return res.status(400).json({ message: "Mobile number must be exactly 11 digits" });
            }
            user.phone = cleanPhone;
        }

        if (name) user.name = name;
        if (department) user.department = department;
        if (stream) user.stream = stream;
        if (semester) user.semester = semester;
        if (academicYear) user.year = academicYear;
        if (rollNumber) user.rollno = rollNumber;

        await user.save();
        res.status(200).json({ success: true, message: "Profile updated successfully", user });
    } catch (error) {
        console.error("Error updating profile:", error);
        res.status(500).json({ message: "Error updating profile", error: error.message });
    }
}

// get all Students accounts (admin)
export async function getUsers(req, res) {
    try {
        const users = await User.find({ role: "user", isVerified: true, isProfileCompleted: true }).select("-password");
        res.status(200).json({ success: true, users });
    } catch (error) {
        console.error("Error fetching students :", error);
        res.status(500).json({ message: "Error fetching students", error: error.message });
    }
}

// for admin registration (only)
export async function registerAdmin(req, res) {
    try {
        const { name, email, password, phone } = req.body;
        if (!name || !email || !password || !phone) {
            return res.status(400).json({ message: "Please enter all required fields" });
        }
        if (await User.findOne({ email })) {
            return res.status(400).json({ message: "User already exists with this email" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            name,
            email: email.trim().toLowerCase(),
            phone,
            password: hashedPassword,
            role: "admin",
            isVerified: true,
        });
        const { password: _, ...userResponse } = user.toObject();
        res.status(201).json({
            success: true,
            message: "Admin registered successfully",
            user: userResponse
        });
    } catch (error) {
        console.error("Error registering admin :", error);
        res.status(500).json({ message: "Error registering admin", error: error.message });
    }
}