# 🧠 NeuralNoob - Agentis Framework

> AI-Powered YouTube Video Pipeline for Microsoft AI-103 Certification

Agentis is a **GitHub Copilot Agent framework** that automates creating educational YouTube videos from Microsoft Learn certification content. It reads the AI-103 exam structure, generates engaging video scripts with practical code examples, produces narrated slide videos, and publishes them to YouTube — all using **100% free tools**.

## 🎯 What It Does

1. **📖 Reads** Microsoft Learn AI-103 certification content (5 topics, 14 subtopics)
2. **✍️ Writes** engaging video scripts with hooks, code demos, and quizzes
3. **🎬 Produces** professional slide-based videos with TTS narration
4. **📤 Publishes** to YouTube with SEO-optimized metadata and playlists

## 🏗️ Architecture

```
┌─────────────────────────────────────────────┐
│           GitHub Copilot Agents             │
│  @orchestrator  @scraper  @scriptwriter     │
│  @producer      @publisher                  │
├─────────────────────────────────────────────┤
│              MCP Tool Servers               │
│  mslearn-server  scriptwriter-server        │
│  producer-server  youtube-server            │
├─────────────────────────────────────────────┤
│           Free External Services            │
│  MS Learn API  │  Gemini (free)             │
│  Edge TTS      │  FFmpeg                    │
│  YouTube API   │  Puppeteer                 │
└─────────────────────────────────────────────┘
```

## 🆓 Free Stack

| Component | Tool | Cost |
|:---|:---|:---|
| LLM (Scripts) | Google Gemini API (free tier) | $0 |
| Text-to-Speech | Edge TTS | $0 |
| Slides | Puppeteer + HTML/CSS | $0 |
| Video | FFmpeg | $0 |
| Content | MS Learn Catalog API | $0 |
| Upload | YouTube Data API v3 | $0 |

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Python 3.8+ (for Edge TTS)
- FFmpeg (`brew install ffmpeg`)
- A YouTube channel

### Setup

```bash
# 1. Clone the repo
git clone https://github.com/POTTAPAVANKUMAR/neural-noob.git
cd neural-noob

# 2. Install dependencies
npm install
pip install edge-tts

# 3. Configure environment
cp .env.example .env
# Edit .env with your API keys

# 4. View the exam plan
npm run pipeline -- info

# 5. Generate scripts only (dry run)
npm run pipeline -- pipeline --dry-run

# 6. Create videos for topic 1
npm run pipeline -- pipeline --topic 1

# 7. Create ALL 14 videos
npm run pipeline -- pipeline
```

### YouTube Setup

```bash
# Authenticate with YouTube
npm run pipeline -- auth
```

## 📋 AI-103 Exam Coverage

| Topic | Weight | Videos |
|:---|:---|:---|
| 1. Plan and manage Azure AI solutions | 25-30% | 4 |
| 2. Implement generative AI & agentic solutions | 30-35% | 3 |
| 3. Implement computer vision solutions | 10-15% | 3 |
| 4. Implement text analysis solutions | 10-15% | 2 |
| 5. Implement information extraction solutions | 10-15% | 2 |
| **Total** | **100%** | **14** |

## 🤖 Copilot Agents

Use these agents in VS Code Copilot Chat:

| Agent | Command | Description |
|:---|:---|:---|
| `@agentis-orchestrator` | "Create all AI-103 videos" | Master coordinator |
| `@agentis-scraper` | "Get AI-103 topic 1 content" | MS Learn reader |
| `@agentis-scriptwriter` | "Write script for RAG" | Script generator |
| `@agentis-producer` | "Produce video from script" | Media producer |
| `@agentis-publisher` | "Upload to YouTube" | YouTube manager |

## 📁 Project Structure

```
├── .github/agents/          # 5 Copilot Agent definitions
├── .github/skills/          # 4 reusable Copilot Skills
├── src/
│   ├── mcp-servers/         # 4 MCP Tool Servers
│   │   ├── mslearn/         # Microsoft Learn content reader
│   │   ├── scriptwriter/    # Gemini-powered script generator
│   │   ├── producer/        # TTS + slides + FFmpeg pipeline
│   │   └── youtube/         # YouTube upload & management
│   ├── pipeline/            # CLI pipeline orchestrator
│   └── shared/              # Types and utilities
├── output/                  # Generated content
├── .env.example
└── package.json
```

## 🛠️ CLI Commands

```bash
# Full pipeline
npm run pipeline -- pipeline --exam AI-103

# Single topic
npm run pipeline -- pipeline --topic 2

# Scripts only
npm run pipeline -- script

# YouTube auth
npm run pipeline -- auth

# Exam info
npm run pipeline -- info
```

## 📄 License

MIT

---

Built with 🧠 by [NeuralNoob](https://github.com/POTTAPAVANKUMAR/neural-noob) | Powered by Agentis Framework
