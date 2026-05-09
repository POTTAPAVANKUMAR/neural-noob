# Agentis Project Instructions

This is the **Agentis** framework — an AI-powered YouTube video pipeline for the **NeuralNoob** channel, creating educational content for the Microsoft AI-103 certification exam.

## Tech Stack

- **Runtime**: Node.js + TypeScript (ESM)
- **LLM**: Google Gemini API (free tier)
- **TTS**: Edge TTS (free, no API key)
- **Video**: Puppeteer (slides) + FFmpeg (compositing)
- **YouTube**: YouTube Data API v3 (OAuth2)
- **Agent Framework**: MCP (Model Context Protocol) servers

## Project Structure

- `.github/agents/` — Copilot agent definitions (5 agents)
- `.github/skills/` — Reusable task definitions
- `src/mcp-servers/` — MCP tool servers (4 servers)
- `src/pipeline/` — CLI pipeline orchestrator
- `src/shared/` — Shared types and utilities
- `templates/` — HTML/CSS slide templates

## Coding Standards

- Use TypeScript strict mode
- Use ESM imports (`import/export`)
- Use `async/await` for all async operations
- Handle errors gracefully — never crash the pipeline for a single video
- Log everything using the shared Logger class
- Store secrets in `.env` (never commit them)

## Key Commands

```bash
npm run pipeline -- --exam AI-103           # Run full pipeline
npm run pipeline -- --exam AI-103 --topic 1 # Process single topic
npm run mcp:mslearn                         # Start MS Learn MCP server
npm run mcp:scriptwriter                    # Start scriptwriter MCP server
npm run mcp:producer                        # Start producer MCP server
npm run mcp:youtube                         # Start YouTube MCP server
```
