/**
 * Script Writer - Templates
 * Reusable prompt templates for consistent script generation
 */

export const SCRIPT_TEMPLATES = {
  hook: {
    patterns: [
      'Did you know that {fact}? In the next {duration} minutes, you\'ll master {topic}!',
      'What if I told you that {claim}? Stick around, because we\'re about to prove it.',
      'Here\'s a question that trips up 70% of AI-103 candidates: {question}',
      '{stat}. And that\'s exactly why {topic} matters for your AI-103 exam.',
      'Stop! Before you deploy another AI model, you need to understand {topic}.',
    ],
  },

  intro: {
    template: `Welcome back to NeuralNoob! I'm here to help you crush the AI-103 exam.
Today we're tackling {subtopic}, which is part of {topic}.
This section makes up {weight} of your exam, so pay close attention!
By the end of this video, you'll be able to {learningObjective}.`,
  },

  codeDemo: {
    setupTemplate: `Alright, let's get our hands dirty with some real code!
First, make sure you have the Azure SDK installed. Run:
pip install {packages}
Now let's write some Python!`,

    walkthrough: `Let me walk you through this line by line.
{lineByLineExplanation}
And when we run this, we should see:
{expectedOutput}
Pretty cool, right?`,
  },

  quiz: {
    intro: [
      'Pop quiz time! Pause the video and think about this one.',
      'Let\'s test your knowledge with an exam-style question!',
      'Quick brain check! Can you figure this out?',
      'Exam simulation time! Here\'s a question you might see on test day.',
    ],
    reveal: 'The correct answer is {answer}! {explanation}',
  },

  recap: {
    template: `Let's wrap up with the key takeaways from today:
{bullets}
If you remember nothing else from this video, remember: {keyTakeaway}`,
  },

  cta: {
    template: `That's a wrap on {subtopic}!
If you found this helpful, hit that subscribe button and the bell icon so you don't miss the next video.
Coming up next: {nextTopic}
Drop a comment below with your answer to today's quiz!
See you in the next one, NeuralNoobs! 🧠`,
  },
};

export const VIDEO_DESCRIPTION_TEMPLATE = `🧠 AI-103 Azure AI Apps & Agents Developer Certification Prep | NeuralNoob

In this video, we cover: {summary}

⏱️ Timestamps:
{timestamps}

📚 Topics Covered:
{topicsList}

🔗 Microsoft Learn Resource:
{msLearnUrl}

💻 Code from this video:
{codeGist}

🔖 Exam Info:
- Exam: AI-103 (Developing AI Apps and Agents on Azure)
- Topic: {topicTitle} ({weight})
- Certification: Azure AI Apps and Agents Developer Associate

📌 Tags: #AI103 #AzureAI #MicrosoftFoundry #AIAgents #NeuralNoob #AzureCertification

👉 Subscribe: https://www.youtube.com/@NeuralNoob
📋 Full Playlist: {playlistUrl}

---
Created with ❤️ by NeuralNoob | Powered by Agentis Framework`;
