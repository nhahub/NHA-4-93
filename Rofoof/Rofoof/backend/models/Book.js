import mongoose from "mongoose";

const bookSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    author: {
        type: String,
        required: true
    },
    bookCode: {
        type: String,
        required: true,
        unique: true
    },
    stream: {
        type: String
    },
    department: {
        type: String
    },
    coverImage: {
        type: String,
        default: ""
    },
    totalCopies: {
        type: Number,
        default: 1
    },
    availableCopies: {
        type: Number,
        default: 1
    },
    status: {
        type: String,
        enum: ["Available", "Out of Stock"],
        default: "Available"
    }
}, { timestamps: true });

export default mongoose.model("Book", bookSchema);
