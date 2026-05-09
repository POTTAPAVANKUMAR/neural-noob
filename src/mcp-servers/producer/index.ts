/**
 * Video Producer MCP Server
 * Handles TTS narration, slide generation, and video compositing
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { generateNarration, generateSlides, compositeVideo, generateThumbnail } from './tools.js';

const server = new Server(
  { name: 'producer-mcp-server', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'generate_narration',
      description: 'Generate TTS narration audio from script text using Edge TTS (free). Returns path to MP3 file.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          text: { type: 'string', description: 'The narration text to convert to speech' },
          outputPath: { type: 'string', description: 'Output file path for the MP3' },
          voice: { type: 'string', description: 'Edge TTS voice (default: en-US-GuyNeural)' },
        },
        required: ['text', 'outputPath'],
      },
    },
    {
      name: 'generate_slides',
      description: 'Generate slide images from script sections using HTML/CSS templates and Puppeteer.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          script: { type: 'object', description: 'The full VideoScript JSON object' },
          outputDir: { type: 'string', description: 'Directory to save slide images' },
        },
        required: ['script', 'outputDir'],
      },
    },
    {
      name: 'composite_video',
      description: 'Combine slide images and narration audio into a final MP4 video using FFmpeg.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          slidePaths: { type: 'array', items: { type: 'string' }, description: 'Ordered list of slide image paths' },
          audioPath: { type: 'string', description: 'Path to narration audio file' },
          durations: { type: 'array', items: { type: 'number' }, description: 'Duration in seconds for each slide' },
          outputPath: { type: 'string', description: 'Output MP4 file path' },
        },
        required: ['slidePaths', 'audioPath', 'durations', 'outputPath'],
      },
    },
    {
      name: 'generate_thumbnail',
      description: 'Generate a YouTube thumbnail image for the video.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          title: { type: 'string', description: 'Video title for the thumbnail' },
          topicNumber: { type: 'number', description: 'Topic number (1-5)' },
          outputPath: { type: 'string', description: 'Output PNG file path' },
        },
        required: ['title', 'outputPath'],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'generate_narration':
        return {
          content: [{
            type: 'text',
            text: JSON.stringify(
              await generateNarration(args?.text as string, args?.outputPath as string, args?.voice as string)
            ),
          }],
        };

      case 'generate_slides':
        return {
          content: [{
            type: 'text',
            text: JSON.stringify(
              await generateSlides(args?.script as any, args?.outputDir as string)
            ),
          }],
        };

      case 'composite_video':
        return {
          content: [{
            type: 'text',
            text: JSON.stringify(
              await compositeVideo(
                args?.slidePaths as string[],
                args?.audioPath as string,
                args?.durations as number[],
                args?.outputPath as string
              )
            ),
          }],
        };

      case 'generate_thumbnail':
        return {
          content: [{
            type: 'text',
            text: JSON.stringify(
              await generateThumbnail(args?.title as string, args?.topicNumber as number, args?.outputPath as string)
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
  console.error('Video Producer MCP Server started');
}

main().catch(console.error);
