/**
 * Script Writer MCP Server - Tool Implementations
 * Uses Google Gemini to generate engaging video scripts
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { VideoScript, VideoMetadata, ScriptSection, QuizQuestion } from '../../shared/types.js';
import { createLogger } from '../../shared/logger.js';
import { SCRIPT_TEMPLATES } from './templates.js';

const log = createLogger('ScriptWriter');

function getGemini() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not set in environment');
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
}

/**
 * Retry wrapper with exponential backoff for Gemini rate limits
 */
async function callGeminiWithRetry(
  model: ReturnType<typeof getGemini>,
  prompt: string,
  maxRetries = 3
): Promise<string> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (error: any) {
      const isRateLimit = error?.message?.includes('429') || error?.message?.includes('quota');
      if (isRateLimit && attempt < maxRetries) {
        const delay = Math.min(60 * (attempt + 1), 120); // 60s, 120s
        log.warn(`Rate limited. Waiting ${delay}s before retry ${attempt + 1}/${maxRetries}...`);
        await new Promise((resolve) => setTimeout(resolve, delay * 1000));
      } else {
        throw error;
      }
    }
  }
  throw new Error('Max retries exceeded');
}

/**
 * Generate a complete video script for a lesson
 */
export async function generateVideoScript(
  topicTitle: string,
  subtopicTitle: string,
  skills: string[],
  content?: string,
  topicNumber?: number,
  examWeight?: string
): Promise<VideoScript> {
  log.info(`Generating script for: ${subtopicTitle}`);

  const model = getGemini();
  const skillsList = skills.map((s, i) => `${i + 1}. ${s}`).join('\n');

  const prompt = `You are a world-class educational YouTube content creator for the "NeuralNoob" channel.
Create a complete video script for the Microsoft AI-103 certification exam.

TOPIC: ${topicTitle} (${examWeight || '~20%'} of the exam)
SUBTOPIC: ${subtopicTitle}
TOPIC NUMBER: ${topicNumber || 1}

SKILLS TO COVER:
${skillsList}

${content ? `REFERENCE CONTENT:\n${content}\n` : ''}

Create an engaging, interactive video script following this EXACT JSON structure. 
The script should be conversational, fun, and packed with practical Python code examples.
Target total duration: 8-12 minutes.

IMPORTANT RULES:
- Use a friendly, conversational tone (like explaining to a friend)
- Include at least ONE practical Python code example with Azure SDK
- Include at least ONE quiz question (exam-style, multiple choice)
- Start with a hook that grabs attention
- End with a clear call to action
- Reference specific Azure services and Microsoft Foundry
- Include "pip install" commands for any packages used

Respond with ONLY valid JSON matching this structure:
{
  "metadata": {
    "certification": "AI-103",
    "examId": "AI-103",
    "topicNumber": ${topicNumber || 1},
    "topicTitle": "${topicTitle}",
    "lessonTitle": "${subtopicTitle}",
    "videoTitle": "AI-103 | ${subtopicTitle} | Azure AI Certification | NeuralNoob",
    "description": "SEO-optimized description with timestamps...",
    "tags": ["AI-103", "Azure AI", "tag3", "tag4"],
    "targetDurationMinutes": 10,
    "thumbnailPrompt": "Describe the ideal thumbnail..."
  },
  "sections": [
    {
      "type": "hook",
      "title": "Hook",
      "narration": "Opening hook text...",
      "visualDescription": "What should be shown on screen",
      "durationSeconds": 15,
      "slideTemplate": "intro"
    },
    {
      "type": "intro",
      "title": "Introduction",
      "narration": "Welcome text...",
      "visualDescription": "Channel branding and topic title",
      "durationSeconds": 30,
      "slideTemplate": "intro"
    },
    {
      "type": "lesson",
      "title": "Core Lesson Section Title",
      "narration": "Detailed lesson narration covering all key concepts...",
      "visualDescription": "Bullet points and diagrams",
      "durationSeconds": 240,
      "slideTemplate": "lesson"
    },
    {
      "type": "code_demo",
      "title": "Practical Demo",
      "narration": "Let me show you how to do this in Python...",
      "visualDescription": "Code editor with syntax highlighting",
      "codeExample": {
        "language": "python",
        "code": "# Actual working Python code\\nimport os\\nfrom azure.ai.foundry import FoundryClient\\n...",
        "description": "What this code does"
      },
      "durationSeconds": 240,
      "slideTemplate": "code_demo"
    },
    {
      "type": "quiz",
      "title": "Quiz Time!",
      "narration": "Let's test your knowledge! Pause the video and think...",
      "visualDescription": "Quiz card with options",
      "quizQuestion": {
        "question": "Exam-style question?",
        "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
        "correctIndex": 2,
        "explanation": "C is correct because..."
      },
      "durationSeconds": 45,
      "slideTemplate": "quiz"
    },
    {
      "type": "recap",
      "title": "Recap",
      "narration": "Key takeaways from this video...",
      "visualDescription": "Summary bullets with checkmarks",
      "durationSeconds": 45,
      "slideTemplate": "lesson"
    },
    {
      "type": "cta",
      "title": "Subscribe & Next Up",
      "narration": "If you found this helpful, smash that subscribe button...",
      "visualDescription": "Subscribe animation and next video preview",
      "durationSeconds": 15,
      "slideTemplate": "intro"
    }
  ]
}`;

  try {
    const text = await callGeminiWithRetry(model, prompt);

    // Extract JSON from response (handle markdown code blocks)
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
    const jsonStr = jsonMatch[1]?.trim() || text.trim();
    const script = JSON.parse(jsonStr) as VideoScript;

    log.success(`Script generated: ${script.metadata.videoTitle}`);
    return script;
  } catch (error) {
    log.error(`Gemini script generation failed: ${error}`);
    // Return a fallback script structure
    return createFallbackScript(topicTitle, subtopicTitle, skills, topicNumber);
  }
}

/**
 * Generate practical Python code examples
 */
export async function generatePracticalExamples(
  topic: string,
  skills: string[]
): Promise<unknown[]> {
  log.info(`Generating practical examples for: ${topic}`);

  const model = getGemini();
  const prompt = `Generate 2-3 practical Python code examples for the Microsoft AI-103 exam topic: "${topic}"

Skills to demonstrate:
${skills.map((s) => `- ${s}`).join('\n')}

For each example, provide:
1. A complete, runnable Python script using Azure SDK
2. Include pip install commands
3. Show expected output
4. Explain what each section does

Respond with ONLY valid JSON array:
[
  {
    "language": "python",
    "title": "Example Title",
    "code": "# Complete Python code...",
    "description": "What this demonstrates",
    "expectedOutput": "What the user should see",
    "pipInstall": "pip install azure-ai-foundry"
  }
]`;

  try {
    const text = await callGeminiWithRetry(model, prompt);
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
    const jsonStr = jsonMatch[1]?.trim() || text.trim();
    return JSON.parse(jsonStr);
  } catch (error) {
    log.error(`Example generation failed: ${error}`);
    return [
      {
        language: 'python',
        title: `${topic} - Basic Example`,
        code: `# Example for: ${topic}\nfrom azure.ai.foundry import FoundryClient\n\n# Initialize client\nclient = FoundryClient()\nprint("Connected to Azure AI Foundry!")`,
        description: `Basic setup for ${topic}`,
      },
    ];
  }
}

/**
 * Generate exam-style quiz questions
 */
export async function generateQuizQuestions(
  topic: string,
  skills: string[],
  count = 2
): Promise<QuizQuestion[]> {
  log.info(`Generating ${count} quiz questions for: ${topic}`);

  const model = getGemini();
  const prompt = `Generate ${count} Microsoft AI-103 exam-style multiple choice questions about: "${topic}"

${skills.length > 0 ? `Skills to test:\n${skills.map((s) => `- ${s}`).join('\n')}` : ''}

Requirements:
- Questions should be realistic exam-style (scenario-based when possible)
- 4 options each (A, B, C, D)
- Include a clear explanation for the correct answer
- Test practical knowledge, not just memorization

Respond with ONLY valid JSON array:
[
  {
    "question": "The question text?",
    "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
    "correctIndex": 0,
    "explanation": "A is correct because..."
  }
]`;

  try {
    const text = await callGeminiWithRetry(model, prompt);
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
    const jsonStr = jsonMatch[1]?.trim() || text.trim();
    return JSON.parse(jsonStr);
  } catch (error) {
    log.error(`Quiz generation failed: ${error}`);
    return [
      {
        question: `Which Azure service is most relevant for ${topic}?`,
        options: [
          'A) Azure AI Foundry',
          'B) Azure Blob Storage',
          'C) Azure App Service',
          'D) Azure DevOps',
        ],
        correctIndex: 0,
        explanation: 'Azure AI Foundry (formerly Azure AI Studio) is the primary platform for building AI solutions on Azure.',
      },
    ];
  }
}

/**
 * Create a fallback script when Gemini fails
 */
function createFallbackScript(
  topicTitle: string,
  subtopicTitle: string,
  skills: string[],
  topicNumber?: number
): VideoScript {
  const metadata: VideoMetadata = {
    certification: 'AI-103',
    examId: 'AI-103',
    topicNumber: topicNumber || 1,
    topicTitle,
    lessonTitle: subtopicTitle,
    videoTitle: `AI-103 | ${subtopicTitle} | Azure AI Certification | NeuralNoob`,
    description: `Learn about ${subtopicTitle} for the Microsoft AI-103 certification exam. Part of the NeuralNoob AI-103 prep series.`,
    tags: ['AI-103', 'Azure AI', 'Microsoft Foundry', 'NeuralNoob', 'certification'],
    targetDurationMinutes: 10,
    thumbnailPrompt: `YouTube thumbnail for "${subtopicTitle}" Azure AI tutorial, dark theme, neon accents`,
  };

  const sections: ScriptSection[] = [
    {
      type: 'hook',
      title: 'Hook',
      narration: `Ever wondered how Azure AI handles ${subtopicTitle.toLowerCase()}? In the next 10 minutes, you're going to master it!`,
      visualDescription: 'Eye-catching title card with animated AI graphics',
      durationSeconds: 15,
      slideTemplate: 'intro',
    },
    {
      type: 'intro',
      title: 'Introduction',
      narration: `Welcome to NeuralNoob! I'm your guide to passing the AI-103 exam. Today we're diving into ${subtopicTitle}, which falls under ${topicTitle}. This topic is super important for your exam, so let's get into it!`,
      visualDescription: 'NeuralNoob branding with topic title',
      durationSeconds: 30,
      slideTemplate: 'intro',
    },
    {
      type: 'lesson',
      title: subtopicTitle,
      narration: `Let's break down the key skills you need to know. ${skills.map((s, i) => `Skill ${i + 1}: ${s}.`).join(' ')} Each of these skills maps directly to exam questions, so pay attention!`,
      visualDescription: 'Bullet points with skill items, animated entry',
      durationSeconds: 240,
      slideTemplate: 'lesson',
    },
    {
      type: 'code_demo',
      title: 'Hands-On Demo',
      narration: `Now let's see this in action with real Python code. First, install the Azure AI Foundry SDK. Then we'll connect and run a basic example.`,
      visualDescription: 'VS Code-style code editor with syntax highlighting',
      codeExample: {
        language: 'python',
        code: `# pip install azure-ai-foundry azure-identity\n\nfrom azure.identity import DefaultAzureCredential\nfrom azure.ai.foundry import FoundryClient\n\n# Connect to your Foundry project\ncredential = DefaultAzureCredential()\nclient = FoundryClient(\n    endpoint="https://your-project.api.azureml.ms",\n    credential=credential\n)\n\nprint("✅ Connected to Azure AI Foundry!")\nprint(f"Available models: {client.models.list()}")`,
        description: 'Basic Azure AI Foundry connection setup',
      },
      durationSeconds: 240,
      slideTemplate: 'code_demo',
    },
    {
      type: 'quiz',
      title: 'Quiz Time! 🧠',
      narration: `Alright, quiz time! Pause the video and think about this one before I reveal the answer.`,
      visualDescription: 'Quiz card with 4 options',
      quizQuestion: {
        question: `Which Azure service is the primary platform for building and deploying AI apps and agents?`,
        options: [
          'A) Azure Machine Learning',
          'B) Microsoft Foundry',
          'C) Azure Cognitive Services',
          'D) Azure Bot Service',
        ],
        correctIndex: 1,
        explanation: 'Microsoft Foundry (formerly Azure AI Studio) is the unified platform for building AI applications and agents on Azure, which is central to the AI-103 exam.',
      },
      durationSeconds: 45,
      slideTemplate: 'quiz',
    },
    {
      type: 'recap',
      title: 'Key Takeaways',
      narration: `Let's recap what we learned today. ${skills.slice(0, 3).map((s, i) => `Number ${i + 1}: ${s}.`).join(' ')} Remember these for your exam!`,
      visualDescription: 'Summary slide with checkmarks',
      durationSeconds: 45,
      slideTemplate: 'lesson',
    },
    {
      type: 'cta',
      title: 'Subscribe for More!',
      narration: `If this helped you, smash that subscribe button and hit the bell! Drop a comment telling me which AI-103 topic you want next. See you in the next one!`,
      visualDescription: 'Subscribe button animation with next video preview',
      durationSeconds: 15,
      slideTemplate: 'intro',
    },
  ];

  return { metadata, sections };
}
