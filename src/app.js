import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";

const app = express();
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());
// get all routers here
import authRouter from "./routes/auth.routes.js";
import { interviewRouter } from "./routes/interview.route.js";
import customInterviewRouter from "./routes/customInterview.routes.js";
// using all routers
app.use("/api/auth", authRouter);
app.use("/api/interview", interviewRouter);
app.use("/api/custom-interviews", customInterviewRouter);

export default app;
