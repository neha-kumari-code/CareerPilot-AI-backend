import express from "express";
import { authUser } from "../middlewares/auth.middleware.js";

import {
  createCustomInterview,
  getAllCustomInterviews,
  getCustomInterviewById,
  generateCustomInterviewQuestionsController,
  saveCustomInterviewTranscript,
} from "../controllers/customInterview.controller.js";

const customInterviewRouter = express.Router();

customInterviewRouter.post("/", authUser, createCustomInterview);

customInterviewRouter.get("/", authUser, getAllCustomInterviews);

customInterviewRouter.post(
  "/:interviewId/generate-questions",
  authUser,
  generateCustomInterviewQuestionsController,
);

customInterviewRouter.get("/:interviewId", authUser, getCustomInterviewById);

customInterviewRouter.patch(
  "/:interviewId/transcript",
  authUser,
  saveCustomInterviewTranscript,
);

export default customInterviewRouter;
