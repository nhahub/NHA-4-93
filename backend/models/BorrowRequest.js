import mongoose from "mongoose";

const borrowRequestSchema = new mongoose.Schema({
    userEmail: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
    },
    bookId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Book',
        required: true
    },
    status: {
        type: String,
        enum: ["Pending", "Approved", "Rejected"],
        default: "Pending"
    },
    requestedDuration: {
        type: Number,
        default: 14 // days
    }
}, { timestamps: true });

export default mongoose.model("BorrowRequest", borrowRequestSchema);
