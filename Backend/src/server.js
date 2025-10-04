import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
dotenv.config({
  path : "./.env"
})
import { connectDB } from "./db/db.js";

const app = express();
const PORT = process.env.PORT;


app.use(cors({
  origin : process.env.CORS_ORIGIN,
  credentials : true
}))
app.use(express.json({  extended : true ,limit : "50mb"}))
app.use(express.urlencoded({ extended : true, limit : "50mb"}))
app.use(express.static("public"))
app.use(cookieParser())



app.listen(PORT, () => {
  console.log(`http://localhost:${PORT}/`);
})
connectDB();


// import routes

import userRouter from "./routes/user.routes.js"

app.use("/api/v1/users", userRouter);