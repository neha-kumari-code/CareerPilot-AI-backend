import { GoogleGenAI } from "@google/genai";
import * as z from "zod";

const apiKey = process.env.GOOGLE_GENAI_API_KEY;

if (!apiKey) {
  throw new Error("Gemini API key is missing");
}

const interviewReportZodSchema = z.object({
  matchScore: z
    .number()
    .min(0)
    .max(100)
    .describe(
      "A numerical compatibility score between 0 and 100 representing how closely the candidate matches the target job description. Calculate the score by evaluating the candidate's demonstrated technical skills, relevant projects, educational qualifications, experience, and other stated requirements. Give greater importance to mandatory requirements than preferred qualifications. Base the score only on evidence available in the resume and self-description. Do not award points for skills or experience that the candidate has not demonstrated.",
    ),
  technicalQuestions: z
    .array(
      z.object({
        question: z
          .string()
          .describe(
            "A clear, specific technical interview question tailored to the candidate's resume, projects, technical skills, and the job description. Questions should test practical understanding rather than only definitions.",
          ),

        intention: z
          .string()
          .describe(
            "Explain what the interviewer wants to evaluate through this question, such as conceptual clarity, problem-solving ability, technical depth, practical experience, decision-making, or understanding of a technology required for the role.",
          ),

        answer: z
          .string()
          .describe(
            "Provide a detailed interview-ready answer or answer approach. Explain the concepts involved, important points to cover, relevant examples, and a logical way to structure the response. For coding questions, explain the approach and complexity where applicable. For project-related questions, connect the answer to the candidate's actual projects. Do not invent experience or knowledge.",
          ),
      }),
    )
    .describe(
      "Generate relevant technical interview questions based on the intersection of the candidate's demonstrated skills, projects, and the job requirements. Include fundamental, intermediate, and role-specific questions. Prioritize skills explicitly mentioned as required in the job description. Include questions that investigate the candidate's actual project implementation and technical decisions. Avoid generic or repetitive questions.",
    ),

  behavioralQuestions: z
    .array(
      z.object({
        question: z
          .string()
          .describe(
            "A realistic behavioral, situational, or HR interview question relevant to the candidate's background, academic experience, projects, teamwork, and the target internship role.",
          ),

        intention: z
          .string()
          .describe(
            "Explain the interviewer's objective, such as evaluating communication, teamwork, ownership, adaptability, leadership, conflict resolution, time management, learning ability, motivation, or problem-solving behavior.",
          ),

        answer: z
          .string()
          .describe(
            "Provide a structured sample answer or answer framework that the candidate can personalize. Use the STAR method (Situation, Task, Action, Result) wherever appropriate. Keep answers natural, honest, concise, and interview-ready. Never fabricate personal experiences, achievements, or results. If the available information is insufficient, clearly indicate what the candidate should fill in.",
          ),
      }),
    )
    .describe(
      "Generate behavioral and HR questions that assess the candidate's communication, attitude, teamwork, adaptability, ownership, motivation, and suitability for the internship. Include questions about self-introduction, project challenges, strengths, weaknesses, learning from failure, teamwork, and interest in the company or role. Avoid asking the same question in different wording.",
    ),

  skillGaps: z
    .array(
      z.object({
        skill: z
          .string()
          .describe(
            "The specific technical skill, concept, tool, technology, or competency required or preferred by the job description that is missing, insufficiently demonstrated, or not adequately supported by evidence in the resume and self-description.",
          ),

        severity: z
          .enum(["High", "Medium", "Low"])
          .describe(
            "High: An important required qualification is missing or the candidate has a substantial gap. Medium: The skill is required or preferred but the candidate has limited or unclear evidence of proficiency. Low: A preferred or supplementary skill is missing, or only minor improvement is needed. Do not mark a skill as missing merely because it is not mentioned in one document if it is demonstrated in another.",
          ),
      }),
    )
    .describe(
      "Identify genuine gaps by comparing the job description against both the resume and self-description. Focus on required qualifications first, followed by preferred qualifications. Do not treat a skill as a gap if the candidate has already demonstrated it. Do not assume that lack of mention proves lack of knowledge. Report only actionable gaps, not skills unrelated to the target position.",
    ),

  preparationPlan: z
    .array(
      z.object({
        day: z
          .number()
          .int()
          .min(1)
          .describe(
            "Sequential preparation day number, starting from 1. Days must be unique and ordered.",
          ),

        focus: z
          .string()
          .describe(
            "The main topic or competency to focus on that day, based on the candidate's skill gaps, interview requirements, and target job role.",
          ),

        tasks: z
          .array(z.string())
          .describe(
            "A list of specific, actionable preparation activities for that day. Include what to study, what concepts to revise, practical coding or implementation exercises, project explanations to practice, and interview questions to rehearse. Tasks should be achievable within a single day and directly improve interview readiness.",
          ),
      }),
    )
    .describe(
      "Create a realistic, sequential 7-day interview preparation plan tailored to the candidate. Prioritize high-severity skill gaps, essential technical fundamentals, job-specific technologies, project explanations, coding practice, and behavioral preparation. Distribute workload sensibly, include revision and mock interview practice, and avoid repeating the same tasks across days.",
    ),
});

const interviewReportJsonSchema = z.toJSONSchema(interviewReportZodSchema);
const interviewReportSchema = interviewReportZodSchema;

const ai = new GoogleGenAI({ apiKey });

export default async function generateInterviewReport({
  resume,
  selfDescription,
  jobDescription,
}) {
  const prompt = `
        Generate a interview report for a candidate with the following details:
        Resume: ${resume},
        Self Description: ${selfDescription},
        job description: ${jobDescription}
    `;

  const interaction = await ai.interactions.create({
    model: "gemini-3.1-flash-lite",
    input: prompt,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: interviewReportJsonSchema,
    },
  });
  if (!interaction.output_text) {
    throw new Error("Gemini returned an empty response");
  }

  const result = interviewReportSchema.parse(
    JSON.parse(interaction.output_text),
  );
  return result;
}

// export default async function invokeGeminiAI() {
//   const interaction = await ai.interactions.create({
//     model: "gemini-3.1-flash-lite",
//     input: "Explain how AI works in a few words",
//   });
//   console.log(interaction.output_text);
// }
