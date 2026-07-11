import Issue from "../models/issue.js";
import User from "../models/User.js";
import fineSetting from "../models/fineSetting.js";
import Book from "../models/Book.js";



// Helper function

const getLocalIsoDate = (value = new Date()) => {
    const d = new Date(value);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}; //get the date in local date format

const getStartOfDay = (value) => new Date(new Date(value).setHours(0, 0, 0, 0)); // start of the day at 00:00

const getDiffInDays = (targetDateString) =>
    Math.round((getStartOfDay(targetDateString) - getStartOfDay(new Date())) / 86400000);

const getOverdueUnits = (overdueDays, interval, intervalCount = 1) => {
    if (overdueDays <= 0) return 0;
    const divisor = { week: 7, month: 30, year: 365 }[interval] || 1;
    return Math.ceil(overdueDays / (divisor * intervalCount));
};

const calculateFine = (issue, fineRate = 10, fineInterval = "day", fineIntervalCount = 1) => {
    if (!issue || issue.fineCleared || issue.returnedOn) return 0;
    const overdueDays = Math.max(0, -getDiffInDays(issue.dueDate));
    return getOverdueUnits(overdueDays, fineInterval, fineIntervalCount) * fineRate + (Number(issue.manualFine) || 0);
};

// 1- Issue manual books to a student

export async function issueManualBook(req, res) {
    try {
        const { studentDetails, books, userEmail } = req.body;
        if (!Array.isArray(books) || books.length === 0) {
            return res.status(400).json({
                message: "No Book were entered"
            })
        }
        const student = await User.findOne({ email: userEmail });
        if (!student) return res.status(404).json({
            success: false,
            message: "Student not found"
        });

        const todayIso = getLocalIsoDate();
        const validBooks = books.filter(b => b.title && b.bookCode && b.dueDate);
        if (validBooks.length === 0) {
            return res.status(400).json({
                message: "Please add at least one valid manual book entry with book code and a due date. "
            });
        }
        const currentSettings = await fineSetting.findOne({}) || { amount: 10, interval: "day" };

        const createdIssues = await Promise.all(validBooks.map(book => Issue.create({
            source: "manual",
            bookCode: book.bookCode.trim(),
            title: book.title.trim(),
            coverImage: book.coverImage?.trim() || "",
            userEmail: student.email,
            userName: student.name,
            issuedOn: todayIso,
            dueDate: book.dueDate,
            returnedOn: null,
            fineRate: Number(book.fineRate ?? req.body.fineRate ?? currentSettings.amount),
            fineInterval: book.fineInterval ?? req.body.fineInterval ?? currentSettings.interval,
            fineIntervalCount: Number(book.fineIntervalCount ?? req.body.fineIntervalCount ?? currentSettings.intervalCount),
            manualFine: 0,
            fineCleared: false,
            clearedFineAmount: 0,
            department: studentDetails.department?.trim() || student.department || "General",
            stream: studentDetails.stream?.trim() || student.stream || "General",
            year: studentDetails.academicYear?.trim() || student.year || "1st Year",
            semester: studentDetails.semester?.trim() || student.semester || "Semester 1",
            rollNumber: studentDetails.rollNumber?.trim() || student.rollno || "Not assigned",
            studentId: student.rollno || `ST-${student._id.toString().slice(-4)}`
        })));

        res.status(201).json({
            success: true,
            message: `${createdIssues.length} manual Books Issued Successfully!`,
            count: createdIssues.length,
            issues: createdIssues
        });
    }
    catch (error) {
        console.log("Error issuing manual books:", error);
        res.status(500).json({
            message: "Error issuing manual books", error: error.message
        });
    }
}
// Get all manual issues (admin)

export async function getIssues(req, res) {
    try {
        const issues = await Issue.find({}).sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            issues
        });
    }
    catch (error) {
        console.log("Error fetching issues:", error);
        res.status(500).json({
            message: "Error fetching issues", error: error.message
        });
    }
}

// Get Manual issues for logged-in student

export async function getStudentIssues(req, res) {
    try {
        const issues = await Issue.find({
            userEmail: req.user.email.toLowerCase().trim()
        }).sort({
            createdAt: -1
        });

        res.status(200).json({ success: true, issues });
    }

    catch (error) {
        console.log("Error fetching student issues:", error);
        res.status(500).json({
            message: "Error fetching student issues", error: error.message
        });
    }
}

//  Return issued manual book

export async function returnBook(req, res) {
    try {
        const issue = await Issue.findById(req.params.id);
        if (!issue) return res.status(404).json({ message: "Issue record not found" });

        if (issue.returnedOn) return res.status(400).json({ message: "Book Already returned" });
        
        issue.returnedOn = getLocalIsoDate();
        await issue.save();

        // If this issue was from a catalog book, restore the available copies
        if (issue.source === "catalog" && issue.bookId) {
            const book = await Book.findById(issue.bookId);
            if (book) {
                book.availableCopies += 1;
                if (book.availableCopies > 0) book.status = "Available";
                await book.save();
            }
        }

        res.status(200).json({
            success: true,
            message: "Book returned successfully",
            issue
        });
    }

    catch (error) {
        console.log("Error returning manual book:", error);
        res.status(500).json({
            message: "Error returning manual book", error: error.message
        });
    }
}

// Apply manual fine

export async function applyFine(req, res) {
    try {

        const fineAmount = Number(req.body.amount);
        if (Number.isNaN(fineAmount)) return res.status(400).json({
            message: "Invalid fine amount"
        });

        const issue = await Issue.findById(req.params.id);
        if (!issue) return res.status(404).json({ messags: "Issue record not found" });

        issue.manualFine = fineAmount;
        if(fineAmount>0) issue.fineCleared =false;
        await issue.save();
        res.status(200).json({
            success: true,
            message: "Manual fine applied successfully",
            issue
        });
    }

        catch (error) {
        console.log("Error applying manual fine", error);
        res.status(500).json({
            message: "Error applying manual fine", error: error.message
        });
    }

}

// Clear manual fine

export async function clearFine(req,res){
    try {
        
        const issue = await Issue.findById(req.params.id);
        if (!issue) return res.status(404).json({ messags: "Issue record not found" });

        Object.assign(issue ,{
            manualFine:0,
            fineCleared:true,
            clearedFineAmount : calculateFine(issue , issue.fineRate , issue.fineInterval, issue.fineIntervalCount)
        });
        await issue.save();
        res.status(200).json({
            success: true,
            message: " fine cleared successfully",
            issue
        });
    } 
    catch (error) {
        console.log("Error clearing fine", error);
        res.status(500).json({
            message: "Error clearing fine", error: error.message
        });
    }
}

//  Get active fine settings

export async function getFineSettings(req,res){
    try{
       const settings= (await fineSetting.findOne({}) || (await fineSetting.create({
        amount :10 , interval :"day", intervalCount: 1
       })));
       res.status(200).json({
        success:true,
        settings
       })
    }
     catch (error) {
        console.log("Error Fetching fine settings:", error);
        res.status(500).json({
            message: "Error Fetching fine settings", error: error.message
        });
    }
}

// Update fine setting 

export async function updateFineSettings(req,res){
    try{
        const {amount , interval, intervalCount}=req.body;
        let settings= await fineSetting.findOne({})
        if(settings){
            if(amount !== undefined) settings.amount = Number(amount);
            if(interval !== undefined) settings.interval = interval;
            if(intervalCount !== undefined) settings.intervalCount = Number(intervalCount);
            await settings.save();
        } else{
            settings = await fineSetting.create({
                amount : Number(amount) || 10,
                interval : interval || "day",
                intervalCount : Number(intervalCount) || 1
            });
        }

        // Apply new fine settings to all active (unreturned) issues
        await Issue.updateMany(
            { returnedOn: null },
            { 
                $set: { 
                    fineRate: settings.amount,
                    fineInterval: settings.interval,
                    fineIntervalCount: settings.intervalCount
                }
            }
        );
        res.status(200).json({
            success:true,
            message:"Fine settings updated successfully",
            settings
        });
    }
     catch (error) {
        console.log("Error updating fine settings:", error);
        res.status(500).json({
            message: "Error updating fine settings", error: error.message
        });
    }
}
