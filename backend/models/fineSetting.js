import mongoose from "mongoose";

const fineSettingSchema = new mongoose.Schema({
    amount: {
        type: Number,
        default: 10
    },
    interval: {
        type: String,
        default: "day"
    },
    intervalCount: {
        type: Number,
        default: 1
    },
}, {
    timestamps: true
});

export default mongoose.model("FineSetting", fineSettingSchema);

