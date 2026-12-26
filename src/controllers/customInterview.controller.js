import { customInterviewModel } from "../models/customInterview.model.js";
import { generateCustomInterviewQuestions } from "../services/ai.service.js";

const getPublicInterview = (interview) => {
  const data = interview.toObject ? interview.toObject() : interview;

  return {
    ...data,
    questions: (data.questions || []).map(({ question, type, difficulty }) => ({
      question,
      type,
      difficulty,
    })),
  };
};
// Create custom interview
export const createCustomInterview = async (req, res) => {
  try {
    const { title, targetRole, skills, questionTypes, difficulty, duration } =
      req.body;

    // Basic validation
    if (!title?.trim() || !targetRole?.trim()) {
      return res.status(400).json({
        message: "Interview title and target role are required.",
      });
    }

    if (!Array.isArray(skills) || skills.length === 0) {
      return res.status(400).json({
        message: "Select at least one skill.",
      });
    }

    const allowedTypes = ["technical", "dsa", "projects", "behavioral"];

    if (
      !Array.isArray(questionTypes) ||
      questionTypes.length === 0 ||
      questionTypes.some((type) => !allowedTypes.includes(type))
    ) {
      return res.status(400).json({
        message: "Select valid question types.",
      });
    }

    if (!["Easy", "Medium", "Hard"].includes(difficulty)) {
      return res.status(400).json({
        message: "Invalid difficulty level.",
      });
    }

    if (![15, 30, 45, 60].includes(Number(duration))) {
      return res.status(400).json({
        message: "Invalid interview duration.",
      });
    }

    const customInterview = await customInterviewModel.create({
      user: req.user.id,
      title: title.trim(),
      targetRole: targetRole.trim(),
      skills: [
        ...new Set(
          skills
            .filter((skill) => typeof skill === "string")
            .map((skill) => skill.trim())
            .filter(Boolean),
        ),
      ],
      questionTypes: [...new Set(questionTypes)],
      difficulty,
      duration: Number(duration),
    });

    return res.status(201).json({
      message: "Custom interview created successfully.",
      customInterview,
    });
  } catch (error) {
    console.error("Create Custom Interview Error:", error);

    return res.status(500).json({
      message: "Failed to create custom interview.",
    });
  }
};

// Get all custom interviews of logged-in user
export const getAllCustomInterviews = async (req, res) => {
  try {
    const customInterviews = await customInterviewModel
      .find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .select("-questions");

    return res.status(200).json({
      message: "Custom interviews fetched successfully.",
      customInterviews,
    });
  } catch (error) {
    console.error("Get Custom Interviews Error:", error);

    return res.status(500).json({
      message: "Failed to fetch custom interviews.",
    });
  }
};

// Get one custom interview
export const getCustomInterviewById = async (req, res) => {
  try {
    const { interviewId } = req.params;

    const customInterview = await customInterviewModel.findOne({
      _id: interviewId,
      user: req.user.id,
    });

    if (!customInterview) {
      return res.status(404).json({
        message: "Custom interview not found.",
      });
    }

    res.status(200).json({
      customInterview: getPublicInterview(customInterview),
    });
  } catch (error) {
    console.error("Get Custom Interview Error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid interview ID.",
      });
    }

    return res.status(500).json({
      message: "Failed to fetch custom interview.",
    });
  }
};

export const generateCustomInterviewQuestionsController = async (req, res) => {
  try {
    const { interviewId } = req.params;

    // Find the interview and verify ownership
    const customInterview = await customInterviewModel.findOne({
      _id: interviewId,
      user: req.user.id,
    });

    if (!customInterview) {
      return res.status(404).json({
        message: "Custom interview not found.",
      });
    }

    // Prevent unnecessary regeneration
    if (
      customInterview.status !== "draft" &&
      customInterview.questions.length > 0
    ) {
      return res.status(400).json({
        message: "Questions have already been generated for this interview.",
      });
    }

    // Generate questions using Gemini
    const questions = await generateCustomInterviewQuestions({
      title: customInterview.title,
      targetRole: customInterview.targetRole,
      skills: customInterview.skills,
      questionTypes: customInterview.questionTypes,
      difficulty: customInterview.difficulty,
      duration: customInterview.duration,
    });

    // Save questions in the same document
    customInterview.questions = questions;
    customInterview.status = "questions_generated";

    await customInterview.save();

    res.status(200).json({
      message: "Questions generated successfully",
      interview: getPublicInterview(customInterview),
    });
  } catch (error) {
    console.error("Generate custom interview questions:", error);

    return res.status(500).json({
      message: "Failed to generate interview questions. Please try again.",
    });
  }
};

// Save completed interview transcript
export const saveCustomInterviewTranscript = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const { transcript } = req.body;

    // Validate transcript
    if (!Array.isArray(transcript) || transcript.length === 0) {
      return res.status(400).json({
        message: "A valid interview transcript is required.",
      });
    }

    if (transcript.length > 500) {
      return res.status(400).json({
        message: "Transcript contains too many messages.",
      });
    }

    const isValidTranscript = transcript.every(
      (message) =>
        ["assistant", "user"].includes(message.role) &&
        typeof message.text === "string" &&
        message.text.trim().length > 0 &&
        message.text.length <= 5000,
    );

    if (!isValidTranscript) {
      return res.status(400).json({
        message: "Invalid transcript message format.",
      });
    }

    const customInterview = await customInterviewModel.findOne({
      _id: interviewId,
      user: req.user.id,
    });

    if (!customInterview) {
      return res.status(404).json({
        message: "Custom interview not found.",
      });
    }

    if (
      !["questions_generated", "in_progress"].includes(customInterview.status)
    ) {
      return res.status(400).json({
        message: "This interview cannot accept a transcript.",
      });
    }

    customInterview.transcript = transcript.map((message) => ({
      role: message.role,
      text: message.text.trim(),
    }));

    customInterview.status = "completed";
    customInterview.completedAt = new Date();

    await customInterview.save();

    return res.status(200).json({
      message: "Interview transcript saved successfully.",
      interviewId: customInterview._id,
      status: customInterview.status,
      completedAt: customInterview.completedAt,
    });
  } catch (error) {
    console.error("Save Custom Interview Transcript Error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid interview ID.",
      });
    }

    return res.status(500).json({
      message: "Failed to save interview transcript.",
    });
  }
};
