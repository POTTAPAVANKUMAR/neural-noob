/**
 * YouTube MCP Server
 * Handles video uploads, metadata, and playlist management via YouTube Data API v3
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { uploadVideo, createPlaylist, setVideoMetadata, listChannelVideos } from './tools.js';

const server = new Server(
  { name: 'youtube-mcp-server', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'upload_video',
      description: 'Upload a video to YouTube with title, description, tags, and privacy settings.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          videoPath: { type: 'string', description: 'Path to the MP4 video file' },
          title: { type: 'string', description: 'Video title (max 100 chars)' },
          description: { type: 'string', description: 'Video description' },
          tags: { type: 'array', items: { type: 'string' }, description: 'Video tags' },
          privacyStatus: { type: 'string', enum: ['private', 'unlisted', 'public'], description: 'Privacy setting' },
          thumbnailPath: { type: 'string', description: 'Path to thumbnail PNG' },
        },
        required: ['videoPath', 'title', 'description'],
      },
    },
    {
      name: 'create_playlist',
      description: 'Create a YouTube playlist for organizing videos by topic.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          title: { type: 'string', description: 'Playlist title' },
          description: { type: 'string', description: 'Playlist description' },
          privacyStatus: { type: 'string', enum: ['private', 'unlisted', 'public'] },
        },
        required: ['title'],
      },
    },
    {
      name: 'set_video_metadata',
      description: 'Update metadata for an existing video (title, description, tags, thumbnail).',
      inputSchema: {
        type: 'object' as const,
        properties: {
          videoId: { type: 'string', description: 'YouTube video ID' },
          title: { type: 'string' },
          description: { type: 'string' },
          tags: { type: 'array', items: { type: 'string' } },
          thumbnailPath: { type: 'string' },
        },
        required: ['videoId'],
      },
    },
    {
      name: 'list_channel_videos',
      description: 'List existing videos on the channel to check for duplicates.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          maxResults: { type: 'number', description: 'Max videos to return (default: 50)' },
        },
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'upload_video':
        return {
          content: [{
            type: 'text',
            text: JSON.stringify(
              await uploadVideo(
                args?.videoPath as string,
                args?.title as string,
                args?.description as string,
                (args?.tags as string[]) || [],
                (args?.privacyStatus as 'private' | 'unlisted' | 'public') || 'unlisted',
                args?.thumbnailPath as string
              )
            ),
          }],
        };

      case 'create_playlist':
        return {
          content: [{
            type: 'text',
            text: JSON.stringify(
              await createPlaylist(
                args?.title as string,
                args?.description as string,
                (args?.privacyStatus as 'private' | 'unlisted' | 'public') || 'unlisted'
              )
            ),
          }],
        };

      case 'set_video_metadata':
        return {
          content: [{
            type: 'text',
            text: JSON.stringify(
              await setVideoMetadata(
                args?.videoId as string,
                args?.title as string,
                args?.description as string,
                args?.tags as string[],
                args?.thumbnailPath as string
              )
            ),
          }],
        };

      case 'list_channel_videos':
        return {
          content: [{
            type: 'text',
            text: JSON.stringify(await listChannelVideos(args?.maxResults as number)),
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
  console.error('YouTube MCP Server started');
}

main().catch(console.error);
