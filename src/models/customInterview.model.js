import mongoose from "mongoose";

const customInterviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    targetRole: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    skills: {
      type: [String],
      required: true,
      validate: {
        validator: (skills) => skills.length > 0,
        message: "At least one skill is required.",
      },
    },

    questionTypes: {
      type: [String],
      required: true,
      enum: ["technical", "dsa", "projects", "behavioral"],
      validate: {
        validator: (types) => types.length > 0,
        message: "At least one question type is required.",
      },
    },

    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      required: true,
    },

    duration: {
      type: Number,
      enum: [15, 30, 45, 60],
      required: true,
    },

    status: {
      type: String,
      enum: [
        "draft",
        "questions_generated",
        "in_progress",
        "completed",
        "abandoned",
      ],
      default: "draft",
    },

    questions: [
      {
        question: {
          type: String,
          trim: true,
        },
        type: {
          type: String,
          enum: ["technical", "dsa", "projects", "behavioral"],
        },
        difficulty: {
          type: String,
          enum: ["Easy", "Medium", "Hard"],
        },
        expectedAnswer: String,
      },
    ],

    transcript: [
      {
        role: {
          type: String,
          enum: ["assistant", "user"],
          required: true,
        },
        text: {
          type: String,
          required: true,
          trim: true,
        },
        timestamp: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    responses: [
      {
        questionIndex: {
          type: Number,
          required: true,
        },
        question: {
          type: String,
          required: true,
        },
        answer: {
          type: String,
          default: "",
        },
        followUps: [
          {
            question: String,
            answer: String,
          },
        ],
      },
    ],

    startedAt: Date,
    completedAt: Date,
  },
  {
    timestamps: true,
  },
);

export const customInterviewModel = mongoose.model(
  "customInterview",
  customInterviewSchema,
);
