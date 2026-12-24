import express from "express";
import { authUser } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/file.middleware.js";
import { generateInterviewReportController } from "../controllers/interview.controller.js";
import { getInterviewReportbyIdController } from "../controllers/interview.controller.js";
import { getAllInterviewReportController } from "../controllers/interview.controller.js";
import { generateResumePdfController } from "../controllers/interview.controller.js";

export const interviewRouter = express.Router();

interviewRouter.post(
  "/",
  authUser,
  upload.single("resume"),
  generateInterviewReportController,
);

interviewRouter.get(
  "/report/:interviewId",
  authUser,
  getInterviewReportbyIdController,
);

interviewRouter.get("/all-reports", authUser, getAllInterviewReportController);

interviewRouter.post(
  "/resume/pdf/:interviewReportId",
  authUser,
  generateResumePdfController,
);
