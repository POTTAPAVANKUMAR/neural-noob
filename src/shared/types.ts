/**
 * Agentis - Shared Type Definitions
 * Core types used across all MCP servers and pipeline
 */

// ============================================
// Microsoft Learn Content Types
// ============================================

export interface Certification {
  uid: string;
  title: string;
  examId: string;
  url: string;
  topics: ExamTopic[];
}

export interface ExamTopic {
  id: string;
  title: string;
  weight: string;
  subtopics: ExamSubtopic[];
}

export interface ExamSubtopic {
  id: string;
  title: string;
  skills: string[];
  modules: LearningModule[];
}

export interface LearningModule {
  uid: string;
  title: string;
  url: string;
  duration: number; // in minutes
  units: LearningUnit[];
}

export interface LearningUnit {
  uid: string;
  title: string;
  url: string;
  content?: string;
  codeExamples?: CodeExample[];
}

export interface CodeExample {
  language: string;
  code: string;
  description: string;
}

// ============================================
// Video Script Types
// ============================================

export interface VideoScript {
  metadata: VideoMetadata;
  sections: ScriptSection[];
}

export interface VideoMetadata {
  certification: string;
  examId: string;
  topicNumber: number;
  topicTitle: string;
  lessonTitle: string;
  videoTitle: string;
  description: string;
  tags: string[];
  targetDurationMinutes: number;
  thumbnailPrompt: string;
}

export type SectionType = 'hook' | 'intro' | 'lesson' | 'code_demo' | 'quiz' | 'recap' | 'cta';

export interface ScriptSection {
  type: SectionType;
  title: string;
  narration: string;
  visualDescription: string;
  codeExample?: CodeExample;
  quizQuestion?: QuizQuestion;
  durationSeconds: number;
  slideTemplate: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

// ============================================
// Video Production Types
// ============================================

export interface SlideData {
  template: string;
  title: string;
  content: string;
  codeExample?: CodeExample;
  quizQuestion?: QuizQuestion;
  slideNumber: number;
  totalSlides: number;
  branding: BrandingConfig;
}

export interface BrandingConfig {
  channelName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontFamily: string;
  logoUrl?: string;
}

export interface ProducedVideo {
  videoPath: string;
  thumbnailPath: string;
  audioPath: string;
  slidePaths: string[];
  duration: number;
  script: VideoScript;
}

// ============================================
// YouTube Types
// ============================================

export interface YouTubeUploadConfig {
  videoPath: string;
  title: string;
  description: string;
  tags: string[];
  categoryId: string; // "27" = Education
  privacyStatus: 'private' | 'unlisted' | 'public';
  playlistId?: string;
  thumbnailPath?: string;
}

export interface YouTubeVideoResult {
  videoId: string;
  url: string;
  title: string;
  playlistId?: string;
}

// ============================================
// Pipeline Types
// ============================================

export interface PipelineConfig {
  examId: string;
  geminiApiKey: string;
  ttsVoice: string;
  outputDir: string;
  channelName: string;
  branding: BrandingConfig;
  youtubeEnabled: boolean;
}

export interface PipelineProgress {
  totalVideos: number;
  completedVideos: number;
  currentVideo: string;
  status: 'idle' | 'scraping' | 'scripting' | 'producing' | 'uploading' | 'done' | 'error';
  errors: PipelineError[];
}

export interface PipelineError {
  videoTitle: string;
  stage: string;
  message: string;
  timestamp: Date;
}

// ============================================
// AI-103 Exam Structure (hardcoded for reliability)
// ============================================

export const AI103_EXAM_STRUCTURE: ExamTopic[] = [
  {
    id: 'topic-1',
    title: 'Plan and manage an Azure AI solution',
    weight: '25-30%',
    subtopics: [
      {
        id: 'topic-1-1',
        title: 'Choose the appropriate Foundry services for generative AI and agents',
        skills: [
          'Choose an appropriate model for each task, including LLMs, small language models, multimodal models, and Foundry Tools',
          'Choose the appropriate Foundry services for generative tasks, grounding, vector search, agent workflows, or multimodal processing',
          'Choose an appropriate method for retrieval and indexing',
          'Choose appropriate memory, tool, and knowledge integration services for agent solutions',
        ],
        modules: [],
      },
      {
        id: 'topic-1-2',
        title: 'Set up AI solutions in Foundry',
        skills: [
          'Design Azure infrastructure for AI apps and agent-based solutions',
          'Choose appropriate deployment options',
          'Configure model and agent deployments',
          'Integrate Foundry projects with CI/CD pipelines',
        ],
        modules: [],
      },
      {
        id: 'topic-1-3',
        title: 'Manage, monitor, and secure AI systems',
        skills: [
          'Manage quotas, scaling, rate limits, and cost footprints for model and agent workloads',
          'Monitor model performance, drift, safety events, and grounding quality',
          'Monitor data ingestion quality, search index health, and relevance performance',
          'Configure security, including managed identity, private networking, keyless credentials, and role policies',
        ],
        modules: [],
      },
      {
        id: 'topic-1-4',
        title: 'Implement responsible AI across generative AI and agentic systems',
        skills: [
          'Configure safety filters, guardrails, risk detection, and content moderation',
          'Apply responsible AI instrumentation, including evaluators, safety evaluations, and explanation tooling',
          'Implement auditing through trace logging, provenance metadata, and approval workflows',
          'Govern agent behavior with oversight modes, constraints, and tool-access controls',
        ],
        modules: [],
      },
    ],
  },
  {
    id: 'topic-2',
    title: 'Implement generative AI and agentic solutions',
    weight: '30-35%',
    subtopics: [
      {
        id: 'topic-2-1',
        title: 'Build generative applications by using Foundry',
        skills: [
          'Deploy and consume LLMs, small models, code models, and multimodal models',
          'Implement retrieval-augmented generation (RAG) in an application',
          'Design workflows, tool-augmented flows, and multistep reasoning pipelines',
          'Evaluate models and apps, including detecting fabrications, relevance, quality, and safety',
          'Integrate generative workflows into applications by using Foundry SDKs and connectors',
          'Configure an application to connect to a Foundry project',
        ],
        modules: [],
      },
      {
        id: 'topic-2-2',
        title: 'Build agents by using Foundry',
        skills: [
          'Define agent roles, goals, conversation-tracking approach, and tool schemas',
          'Build agents that integrate retrieval, function-calling, and conversation memory',
          'Integrate agent tools, including APIs, knowledge stores, search, content understanding, and custom functions',
          'Implement orchestrated multi-agent solutions',
          'Build autonomous or semiautonomous workflows with safeguards and approval flow controls',
          'Integrate monitoring into deployed agents, evaluate agent behavior, and perform error analysis',
        ],
        modules: [],
      },
      {
        id: 'topic-2-3',
        title: 'Optimize and operationalize generative AI systems',
        skills: [
          'Tune generation behavior, such as prompt engineering and adjusting model parameters',
          'Implement model reflection, chain-of-thought evaluations, and self-critique loops',
          'Set up observability by implementing tracing, token analytics, safety signals, and latency breakdowns',
          'Orchestrate multiple models, flows, or hybrid LLM and rules engines',
        ],
        modules: [],
      },
    ],
  },
  {
    id: 'topic-3',
    title: 'Implement computer vision solutions',
    weight: '10-15%',
    subtopics: [
      {
        id: 'topic-3-1',
        title: 'Design and implement image- and video-generation solutions',
        skills: [
          'Implement a solution that generates images from text prompts and reference media',
          'Implement a solution that generates videos from text prompts and reference media',
          'Configure image-editing workflows, including inpainting, mask-based edits, and prompt-driven modifications',
          'Implement workflows to edit generated videos',
          'Select and apply appropriate generation and editing controls provided by the platform',
        ],
        modules: [],
      },
      {
        id: 'topic-3-2',
        title: 'Design and implement multimodal understanding workflows',
        skills: [
          'Build a solution that analyzes visual context by using multimodal models',
          'Configure apps to produce concise or detailed captions for single or multiple images',
          'Implement a solution that enables question-answering grounded in visual evidence',
          'Configure generation of alt-text and extended image descriptions aligned to accessibility guidelines',
          'Implement visual understanding by configuring Azure Content Understanding in Foundry Tools',
          'Implement video analysis workflows to process and interpret video segments',
          'Configure single-task and pro-mode Content Understanding pipelines',
          'Implement solutions that identify objects, components, or regions within images or video',
        ],
        modules: [],
      },
      {
        id: 'topic-3-3',
        title: 'Implement responsible AI for multimodal content',
        skills: [
          'Implement filters to classify unsafe or disallowed visual content',
          'Detect and mitigate indirect prompt injection by using embedded text in images',
          'Enforce visual policy rules, such as applying watermarks, flagging prohibited symbols, upholding brand usage requirements',
        ],
        modules: [],
      },
    ],
  },
  {
    id: 'topic-4',
    title: 'Implement text analysis solutions',
    weight: '10-15%',
    subtopics: [
      {
        id: 'topic-4-1',
        title: 'Apply language model text analysis',
        skills: [
          'Implement solutions to extract entities, topics, summaries, and structured JSON outputs by using generative prompting and Foundry Tools',
          'Configure detection of sentiment, tone, safety issues, and sensitive content',
          'Build solutions that translate text by using Azure Translator in Foundry Tools or LLM-powered translation flows',
          'Customize language model outputs for domain tasks, such as compliance summarization and domain extraction',
        ],
        modules: [],
      },
      {
        id: 'topic-4-2',
        title: 'Implement speech solutions',
        skills: [
          'Implement workflows to convert speech to text and text to speech for agentic interactions',
          'Integrate speech as an agent modality, including custom speech models',
          'Enable multimodal reasoning from audio inputs',
          'Translate speech into other languages by using language models and Foundry Tools',
        ],
        modules: [],
      },
    ],
  },
  {
    id: 'topic-5',
    title: 'Implement information extraction solutions',
    weight: '10-15%',
    subtopics: [
      {
        id: 'topic-5-1',
        title: 'Build retrieval and grounding pipelines',
        skills: [
          'Ingest and index content, such as documents, images, audio, and video',
          'Configure semantic search, hybrid search, and vector search for grounding',
          'Implement enrichment by using custom or built-in skills for text, images, and layout',
          'Configure RAG ingestion flow, including documents and using optical character recognition (OCR)',
          'Connect retrieval pipelines directly to workflows and agent tools',
        ],
        modules: [],
      },
      {
        id: 'topic-5-2',
        title: 'Extract content from documents',
        skills: [
          'Extract information by using multimodal pipelines that combine OCR, layout analysis, and field extraction',
          'Produce clean, grounded representations to use with agents and RAG by using Content Understanding',
          'Implement analyzers for generating structured or markdown outputs for downstream reasoning by using Content Understanding',
        ],
        modules: [],
      },
    ],
  },
];
