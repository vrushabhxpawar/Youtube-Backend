import mongoose from "mongoose";
import {DB_Name} from "../constants.js";

export const connectDB = async () => {
  try {
    const response = await mongoose
      .connect(process.env.MONGO_URI+DB_Name)
      .then(console.log("DB Connected"))
  } catch (error) {
    console.log("Error in connecting the MongoDb", error);
    process.exit(-1);
  }
}
