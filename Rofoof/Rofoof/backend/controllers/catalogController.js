import Book from "../models/Book.js";
import BorrowRequest from "../models/BorrowRequest.js";
import User from "../models/User.js";
import Issue from "../models/issue.js";
import fineSetting from "../models/fineSetting.js";

const getLocalIsoDate = (value = new Date()) => {
    const d = new Date(value);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const addBook = async (req, res) => {
    try {
        const { title, author, bookCode, stream, department, totalCopies, coverImage } = req.body;
        
        if (!title || !author || !bookCode) {
            return res.status(400).json({ message: "Title, author, and bookCode are required." });
        }

        const existingBook = await Book.findOne({ bookCode });
        if (existingBook) {
            return res.status(400).json({ message: "Book with this code already exists." });
        }

        const copies = Number(totalCopies) || 1;
        const book = await Book.create({
            title,
            author,
            bookCode,
            stream,
            department,
            coverImage: coverImage || "",
            totalCopies: copies,
            availableCopies: copies,
            status: copies > 0 ? "Available" : "Out of Stock"
        });

        res.status(201).json({ success: true, book });
    } catch (error) {
        console.error("Error adding book:", error);
        res.status(500).json({ message: "Error adding book", error: error.message });
    }
};

export const getBooks = async (req, res) => {
    try {
        const books = await Book.find({}).sort({ createdAt: -1 });
        res.status(200).json({ success: true, books });
    } catch (error) {
        console.error("Error fetching books:", error);
        res.status(500).json({ message: "Error fetching books", error: error.message });
    }
};

export const updateBook = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, author, bookCode, stream, department, totalCopies, coverImage } = req.body;
        
        const book = await Book.findById(id);
        if (!book) return res.status(404).json({ message: "Book not found." });

        if (bookCode && bookCode !== book.bookCode) {
            const existingBook = await Book.findOne({ bookCode });
            if (existingBook) {
                return res.status(400).json({ message: "Book with this code already exists." });
            }
        }

        const copies = Number(totalCopies);
        const difference = !isNaN(copies) ? copies - book.totalCopies : 0;

        if (title) book.title = title;
        if (author) book.author = author;
        if (bookCode) book.bookCode = bookCode;
        if (stream !== undefined) book.stream = stream;
        if (department !== undefined) book.department = department;
        if (coverImage !== undefined) book.coverImage = coverImage;
        
        if (!isNaN(copies)) {
            book.totalCopies = copies;
            book.availableCopies = Math.max(0, book.availableCopies + difference);
            book.status = book.availableCopies > 0 ? "Available" : "Out of Stock";
        }

        await book.save();
        res.status(200).json({ success: true, book });
    } catch (error) {
        console.error("Error updating book:", error);
        res.status(500).json({ message: "Error updating book", error: error.message });
    }
};

export const deleteBook = async (req, res) => {
    try {
        const { id } = req.params;
        const book = await Book.findById(id);
        if (!book) return res.status(404).json({ message: "Book not found." });

        await Book.findByIdAndDelete(id);
        res.status(200).json({ success: true, message: "Book deleted successfully." });
    } catch (error) {
        console.error("Error deleting book:", error);
        res.status(500).json({ message: "Error deleting book", error: error.message });
    }
};

export const requestBorrow = async (req, res) => {
    try {
        const { bookId } = req.body;
        const userEmail = req.user.email;

        const book = await Book.findById(bookId);
        if (!book) {
            return res.status(404).json({ message: "Book not found." });
        }

        if (book.availableCopies <= 0) {
            return res.status(400).json({ message: "Book is out of stock." });
        }

        const existingRequest = await BorrowRequest.findOne({ userEmail, bookId, status: "Pending" });
        if (existingRequest) {
            return res.status(400).json({ message: "You already have a pending request for this book." });
        }

        // Optional: check if already borrowed and not returned
        const existingIssue = await Issue.findOne({ userEmail, bookCode: book.bookCode, returnedOn: null });
        if (existingIssue) {
            return res.status(400).json({ message: "You have already borrowed this book." });
        }

        const request = await BorrowRequest.create({
            userEmail,
            bookId,
            requestedDuration: Number(req.body.requestedDuration) || 14
        });

        res.status(201).json({ success: true, request });
    } catch (error) {
        console.error("Error creating borrow request:", error);
        res.status(500).json({ message: "Error creating borrow request", error: error.message });
    }
};

export const getPendingRequests = async (req, res) => {
    try {
        const requests = await BorrowRequest.find({ status: "Pending" }).populate('bookId').sort({ createdAt: -1 }).lean();
        
        // Fetch user details to attach to the requests
        const emails = requests.map(r => r.userEmail);
        const users = await User.find({ email: { $in: emails } }).lean();
        
        const requestsWithUserData = requests.map(request => {
            const user = users.find(u => u.email === request.userEmail);
            return {
                ...request,
                studentDetails: user ? {
                    name: user.name,
                    rollno: user.rollno || user.rollNo,
                    department: user.department,
                    stream: user.stream,
                    year: user.year,
                    phone: user.phone
                } : null
            };
        });

        res.status(200).json({ success: true, requests: requestsWithUserData });
    } catch (error) {
        console.error("Error fetching requests:", error);
        res.status(500).json({ message: "Error fetching requests", error: error.message });
    }
};

export const updateRequestStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body; // Approved or Rejected

        if (!["Approved", "Rejected"].includes(status)) {
            return res.status(400).json({ message: "Invalid status." });
        }

        const request = await BorrowRequest.findById(id).populate('bookId');
        if (!request) {
            return res.status(404).json({ message: "Request not found." });
        }

        if (request.status !== "Pending") {
            return res.status(400).json({ message: "Request is already processed." });
        }

        if (status === "Approved") {
            const book = request.bookId;
            if (book.availableCopies <= 0) {
                request.status = "Rejected";
                await request.save();
                return res.status(400).json({ message: "Cannot approve, book out of stock. Request rejected automatically." });
            }

            const student = await User.findOne({ email: request.userEmail });
            if (!student) {
                return res.status(404).json({ message: "Student not found." });
            }

            // Decrement copies
            book.availableCopies -= 1;
            if (book.availableCopies === 0) {
                book.status = "Out of Stock";
            }
            await book.save();

            // Create Issue — use the student's requested duration or default to 14 days
            const todayIso = getLocalIsoDate();
            const duration = Number(request.requestedDuration) || 14;
            const dueDateObj = new Date();
            dueDateObj.setDate(dueDateObj.getDate() + duration);
            const dueDate = getLocalIsoDate(dueDateObj);

            // Fetch current fine settings
            const currentSettings = await fineSetting.findOne({}) || { amount: 10, interval: "day" };

            await Issue.create({
                source: "catalog",
                bookId: book._id, // we can store bookId
                bookCode: book.bookCode,
                title: book.title,
                coverImage: book.coverImage || "",
                userEmail: student.email,
                userName: student.name,
                issuedOn: todayIso,
                dueDate: dueDate,
                returnedOn: null,
                fineRate: currentSettings.amount,
                fineInterval: currentSettings.interval,
                manualFine: 0,
                fineCleared: false,
                clearedFineAmount: 0,
                department: student.department || "General",
                stream: student.stream || "General",
                year: student.year || "1st Year",
                semester: student.semester || "Semester 1",
                rollNumber: student.rollno || "Not assigned",
                studentId: student.rollno || `ST-${student._id.toString().slice(-4)}`
            });
        }

        request.status = status;
        await request.save();

        res.status(200).json({ success: true, request });
    } catch (error) {
        console.error("Error updating request status:", error);
        res.status(500).json({ message: "Error updating request status", error: error.message });
    }
};
