import mongoose from "mongoose";
import { DB_URI } from "../config";

const connectDB = async () => {
  try {
    await mongoose.connect(DB_URI, { serverSelectionTimeoutMS: 30000 });
    console.log("DB Connected Successfully⌛");
  } catch (error) {
    console.log(`Fail To connect DB ${error}`);
  }
};

export default connectDB;
