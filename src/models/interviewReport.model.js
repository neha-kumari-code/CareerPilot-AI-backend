import mongoose from "mongoose";

/**
 * job description
 * resume text
 * self description
 *
 * matchScore-Number
 *
 * technical questions : [
 *          {
 *              questions : "",
 *              intention : "",
 *              answer : ""
 *          }
 *         ]
 * behavioral questions : [
 *              {
 *              questions : "",
 *              intention : "",
 *              answer : ""
 *          }]
 * skills gap : [{
 *              skill: "",
 *              severity: {
 *                  type: String,
 *                  enum: ["low", "medium", "high"]
 *              }
 *              }]
 * preparation plan : [{
 *                 day : "",
 *                  focus : "",
 *                  tasks:[string]
 *          }]
 */

const technicalQuestionSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: [true, "Technical question is required"],
    },
    intention: {
      type: String,
      required: [true, "Intention is required"],
    },
    answer: {
      type: String,
      required: [true, "Answer is required"],
    },
  },
  { _id: false },
);

const behavioralQuestionSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: [true, "Technical question is required"],
    },
    intention: {
      type: String,
      required: [true, "Intention is required"],
    },
    answer: {
      type: String,
      required: [true, "Answer is required"],
    },
  },
  { _id: false },
);

const skillGapSchema = new mongoose.Schema(
  {
    skill: {
      type: String,
      required: [true, "skill is required"],
    },
    severity: {
      type: String,
      enum: ["Low", "Medium", "High"],
      required: [true, "severity is required"],
    },
  },
  { _id: false },
);

const preparationPlanSchema = new mongoose.Schema({
  day: {
    type: Number,
    required: [true, "Day is required"],
  },
  focus: {
    type: String,
    required: [true, "Focus is required"],
  },
  tasks: [
    {
      type: String,
      required: [true, "Task is required"],
    },
  ],
});

const interviewReportSchema = new mongoose.Schema(
  {
    jobDescription: {
      type: String,
      required: [true, "job description is required"],
    },
    resume: String,
    selfDescription: String,
    matchScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    technicalQuestions: [technicalQuestionSchema],
    behavioralQuestions: [behavioralQuestionSchema],
    skillGaps: [skillGapSchema],
    preparationPlan: [preparationPlanSchema],
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
    },
    title: {
      type: String,
      required: [true, "job title is required"],
    },
  },
  { timestamps: true },
);

const interviewReportModel = mongoose.model("Reports", interviewReportSchema);
export default interviewReportModel;
