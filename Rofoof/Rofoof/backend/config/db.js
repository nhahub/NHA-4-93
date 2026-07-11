import mongoose from "mongoose";

export const connectDB = async () => {
  mongoose.connect("mongodb+srv://amrs07578_db_user:aigMwJZQe9CEMtvo@cluster0.slddp2m.mongodb.net/Rofoof")
  .then(()=>{
    console.log("Database connected successfully")
  })
};
