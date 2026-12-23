import { PDFParse } from "pdf-parse";
import generateInterviewReport from "../services/ai.service.js";
import interviewReportModel from "../models/interviewReport.model.js";
export async function generateInterviewReportController(req, res) {
  const parser = new PDFParse({
    data: req.file.buffer,
  });

  const result = await parser.getText();

  const resumeContent = result.text;

  const { selfDescription, jobDescription } = req.body;

  const reportGeneratebyAI = await generateInterviewReport({
    resume: resumeContent,
    selfDescription,
    jobDescription,
  });

  const report = await interviewReportModel.create({
    user: req.user.id,
    resume: resumeContent,
    selfDescription,
    jobDescription,
    ...reportGeneratebyAI,
  });

  res.status(201).json({
    message: "report generated successfully!",
    report,
  });
}

export async function getInterviewReportbyIdController(req, res) {
  const { interviewId } = req.params;

  const interviewReport = await interviewReportModel.findOne({
    _id: interviewId,
    user: req.user.id,
  });
  if (!interviewReport) {
    return res.status(404).json({
      message: "Interview report not found!",
    });
  }
  return res.status(200).json({
    message: "Interview report fetched successfully!",
    interviewReport,
  });
}

export async function getAllInterviewReportController(req, res) {
  const reports = await interviewReportModel
    .find({ user: req.user.id })
    .sort({ createdAt: -1 })
    .select("_id title");
  return res.status(200).json({
    message: "all reports fetched successfully",
    reports,
  });
}
