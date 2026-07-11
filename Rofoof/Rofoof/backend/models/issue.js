import mongoose from "mongoose";

const issueSchema = new mongoose.Schema({
    source: {
        type: String,
        default: "manual",
    },
    bookCode: {
        type: String,
        required: true,
    },
    bookId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Book'
    },
    title: {
        type: String,
        required: true,
    },
    coverImage: {
        type: String,
        default: ""
    },
    userEmail: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
    },
    userName: {
        type: String,
        required: true,
    },
    issuedOn: {
        type: String,
        required: true,
    },
    dueDate: {
        type: String,
        required: true,
    },
    returnedOn: {
        type: String,
        default: null,
    },
    fineRate: {
        type: Number,
        default: 10,
    },
    fineInterval: {
        type: String,
        default: "day",
    },
    fineIntervalCount: {
        type: Number,
        default: 1,
    },
    manualFine: {
        type: Number,
        default: 0,
    },
    fineCleared: {
        type: Boolean,
        default: false,
    },
    clearedFineAmount: {
        type: Number,
        default: 0,
    },
    department: {
        type: String,
    },
    stream: {
        type: String,
    },
    year: {
        type: String,
    },
    semester: {
        type: String,
    },
    rollNumber: {
        type: String,
    },
    studentId: {
        type: String,
    },

}, { timestamp: true });

export default mongoose.model("Issue", issueSchema);