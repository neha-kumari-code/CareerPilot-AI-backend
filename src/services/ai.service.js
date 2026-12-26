import { GoogleGenAI } from "@google/genai";
import * as z from "zod";
import puppeteer from "puppeteer";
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
  title: z
    .string()
    .describe(
      "the title of the job for which the interview report is generated.",
    ),
});

const interviewReportJsonSchema = z.toJSONSchema(interviewReportZodSchema);
const interviewReportSchema = interviewReportZodSchema;

const ai = new GoogleGenAI({ apiKey });

export async function generateInterviewReport({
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

// Custom Interview Question Schema
const customInterviewQuestionSchema = z.object({
  questions: z.array(
    z.object({
      question: z.string().min(10),
      type: z.enum(["technical", "dsa", "projects", "behavioral"]),
      difficulty: z.enum(["Easy", "Medium", "Hard"]),
      expectedAnswer: z.string().min(20),
    }),
  ),
});

const customInterviewQuestionJsonSchema = z.toJSONSchema(
  customInterviewQuestionSchema,
);

// Generate personalized questions for a custom interview
export async function generateCustomInterviewQuestions({
  title,
  targetRole,
  skills,
  questionTypes,
  difficulty,
  duration,
}) {
  const questionCountByDuration = {
    15: 5,
    30: 8,
    45: 12,
    60: 15,
  };

  const questionCount = questionCountByDuration[duration];

  if (!questionCount) {
    throw new Error("Invalid interview duration");
  }

  const prompt = `
You are an experienced technical interviewer conducting a realistic
${targetRole} interview.

Generate exactly ${questionCount} personalized interview questions.

INTERVIEW CONFIGURATION:

Interview Title: ${title}
Target Role: ${targetRole}
Skills: ${skills.join(", ")}
Question Types: ${questionTypes.join(", ")}
Difficulty: ${difficulty}
Duration: ${duration} minutes

STRICT REQUIREMENTS:

1. Generate exactly ${questionCount} questions.
2. Every question must belong to one of the selected question types:
   ${questionTypes.join(", ")}.
3. Use only these question types:
   technical, dsa, projects, behavioral.
4. Every question must match the selected difficulty: ${difficulty}.
5. Questions must be relevant to the selected skills and target role.
6. Avoid duplicate, repetitive, vague, or overly generic questions.
7. Make the questions realistic for an actual interview.
8. Gradually organize questions from fundamental concepts to deeper
   understanding where appropriate.
9. Include practical and scenario-based questions where relevant.
10. For DSA questions, clearly describe the problem and expected input/output
    where useful. Do not provide the solution in the question itself.
11. For project questions, ask about implementation, architecture,
    technical decisions, challenges, and trade-offs. Do not assume the
    candidate has completed any particular project.
12. For behavioral questions, focus on realistic workplace and academic
    situations.

EXPECTED ANSWERS:

1. Provide a detailed but concise reference answer for every question.
2. For technical questions, explain the core concept and important points.
3. For DSA questions, explain the expected approach, algorithm,
   edge cases, and time and space complexity where applicable.
4. For project questions, provide the key points a strong answer should
   cover without inventing the candidate's project experience.
5. For behavioral questions, provide a structured answer framework,
   such as STAR, rather than fabricating personal experiences.
6. Expected answers are for internal evaluation and post-interview review.
   They must NOT be revealed to the candidate during the interview.

OUTPUT REQUIREMENTS:

Return only valid JSON matching the provided schema.
Do not include Markdown, explanations, or additional fields.
`;

  const interaction = await ai.interactions.create({
    model: "gemini-3.1-flash-lite",
    input: prompt,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: customInterviewQuestionJsonSchema,
    },
  });

  if (!interaction.output_text) {
    throw new Error("Gemini returned an empty response");
  }

  const parsedResult = customInterviewQuestionSchema.parse(
    JSON.parse(interaction.output_text),
  );

  if (parsedResult.questions.length !== questionCount) {
    throw new Error(
      `Gemini generated ${parsedResult.questions.length} questions instead of ${questionCount}`,
    );
  }

  // Ensure Gemini has not generated unselected question types.
  const invalidQuestion = parsedResult.questions.some(
    (question) => !questionTypes.includes(question.type),
  );

  if (invalidQuestion) {
    throw new Error("Gemini generated an unselected question type");
  }

  const invalidDifficulty = parsedResult.questions.some(
    (question) => question.difficulty !== difficulty,
  );

  if (invalidDifficulty) {
    throw new Error("Gemini generated a question with an incorrect difficulty");
  }

  return parsedResult.questions;
}

async function generatePdfFromHtml(htmlContent) {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  await page.setContent(htmlContent, { waitUntil: "networkidle0" });

  const pdfBuffer = await page.pdf({ format: "A4" });

  await browser.close();

  return pdfBuffer;
}

export async function generateResumePdf({
  resume,
  selfDescription,
  jobDescription,
}) {
  const resumePdfSchema = z.object({
    html: z.string().describe(
      `A complete, well-structured, professional HTML document representing an ATS-friendly resume tailored to the target job description.

      Requirements:
      1. Return valid HTML markup that can be rendered directly in a browser and converted into a PDF.
      2. Include all necessary HTML structure: <!DOCTYPE html>, html, head, meta charset, title, style, and body.
      3. Use a clean, professional, single-column resume layout with consistent spacing, typography, and clear section headings.
      4. Organize the resume into relevant sections such as Contact Information, Professional Summary, Education, Technical Skills, Work Experience, Projects, Certifications, and Achievements, wherever applicable.
      5. Prioritize skills, projects, qualifications, and experiences relevant to the provided job description.
      6. Use strong action verbs and concise, impactful bullet points. Improve wording and grammar without changing the original meaning.
      7. Naturally incorporate relevant keywords from the job description to improve ATS compatibility. Do not keyword-stuff.
      8. Preserve factual accuracy. Never invent work experience, projects, technical skills, certifications, achievements, dates, contact details, or measurable results.
      9. If important information is missing, omit that detail or use a clear placeholder only when necessary.
      10. Use standard HTML elements and simple CSS. Avoid JavaScript, external stylesheets, external fonts, images, tables for layout, and complex graphical elements.
      11. Use print-friendly CSS with appropriate margins, readable font sizes, and A4 page dimensions. Ensure the content does not overflow horizontally.
      12. Keep the resume concise, ideally one page for an entry-level or internship candidate, while preserving important information.

      Return only the HTML document as a string in the JSON field. Do not include Markdown code fences or explanations.`,
    ),
  });

  const prompt = `
  Generate a professional, ATS-friendly resume tailored to the given job description.

  Candidate Resume:
  ${resume}

  Candidate Self Description:
  ${selfDescription}

  Target Job Description:
  ${jobDescription}

  Create an improved resume using only the information provided.
  Prioritize the candidate's most relevant skills, projects, education,
  and achievements according to the target role.

  Improve grammar, clarity, formatting, and impact without fabricating
  any information.

  Return a JSON object containing exactly one field named "html".
  The html field must contain the complete HTML document.
  `;

  const interaction = await ai.interactions.create({
    model: "gemini-3.1-flash-lite",
    input: prompt,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          html: {
            type: "string",
            description: "Complete ATS-friendly HTML resume document",
          },
        },
        required: ["html"],
      },
    },
  });

  if (!interaction.output_text) {
    throw new Error("Gemini returned an empty response");
  }

  const jsonContent = resumePdfSchema.parse(
    JSON.parse(interaction.output_text),
  );
  const pdfBuffer = await generatePdfFromHtml(jsonContent.html);

  return pdfBuffer;
}
