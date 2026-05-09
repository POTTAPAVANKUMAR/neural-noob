/**
 * Script Writer MCP Server
 * Generates engaging video scripts from lesson content using Google Gemini
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { generateVideoScript, generatePracticalExamples, generateQuizQuestions } from './tools.js';

const server = new Server(
  { name: 'scriptwriter-mcp-server', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'generate_video_script',
      description: 'Generate a complete video script from lesson content. Includes hook, intro, lesson, practical demo, quiz, recap, and CTA sections.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          topicTitle: { type: 'string', description: 'The exam topic title' },
          subtopicTitle: { type: 'string', description: 'The subtopic/lesson title' },
          content: { type: 'string', description: 'The raw lesson content from MS Learn' },
          skills: {
            type: 'array',
            items: { type: 'string' },
            description: 'List of skills covered in this subtopic',
          },
          topicNumber: { type: 'number', description: 'Topic number (1-5)' },
          examWeight: { type: 'string', description: 'Exam weight percentage (e.g., "25-30%")' },
        },
        required: ['topicTitle', 'subtopicTitle', 'skills'],
      },
    },
    {
      name: 'generate_practical_examples',
      description: 'Generate practical Python code examples for a given AI-103 topic.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          topic: { type: 'string', description: 'The topic to generate examples for' },
          skills: {
            type: 'array',
            items: { type: 'string' },
            description: 'Skills to demonstrate',
          },
        },
        required: ['topic', 'skills'],
      },
    },
    {
      name: 'generate_quiz_questions',
      description: 'Generate exam-style quiz questions for a given topic.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          topic: { type: 'string', description: 'Topic to generate questions about' },
          skills: {
            type: 'array',
            items: { type: 'string' },
            description: 'Skills to test',
          },
          count: { type: 'number', description: 'Number of questions (default: 2)' },
        },
        required: ['topic'],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'generate_video_script':
        return {
          content: [{
            type: 'text',
            text: JSON.stringify(
              await generateVideoScript(
                args?.topicTitle as string,
                args?.subtopicTitle as string,
                (args?.skills as string[]) || [],
                args?.content as string,
                args?.topicNumber as number,
                args?.examWeight as string
              ),
              null,
              2
            ),
          }],
        };

      case 'generate_practical_examples':
        return {
          content: [{
            type: 'text',
            text: JSON.stringify(
              await generatePracticalExamples(args?.topic as string, (args?.skills as string[]) || []),
              null,
              2
            ),
          }],
        };

      case 'generate_quiz_questions':
        return {
          content: [{
            type: 'text',
            text: JSON.stringify(
              await generateQuizQuestions(args?.topic as string, (args?.skills as string[]) || [], args?.count as number),
              null,
              2
            ),
          }],
        };

      default:
        return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { content: [{ type: 'text', text: `Error: ${message}` }], isError: true };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Script Writer MCP Server started');
}

main().catch(console.error);
