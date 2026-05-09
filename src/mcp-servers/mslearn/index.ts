/**
 * MS Learn MCP Server
 * Reads Microsoft Learn certification content via the Catalog API and web scraping
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import {
  listCertifications,
  getExamTopics,
  getModuleContent,
  getUnitContent,
  searchLearnContent,
} from './tools.js';

const server = new Server(
  { name: 'mslearn-mcp-server', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'list_certifications',
      description: 'List all Microsoft certifications with exam IDs. Use to discover available exams.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          filter: {
            type: 'string',
            description: 'Optional filter by keyword (e.g., "AI", "Azure", "Data")',
          },
        },
      },
    },
    {
      name: 'get_exam_topics',
      description: 'Get the full structure of an exam including topics, subtopics, and skills. Returns the AI-103 exam structure with weights.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          examId: {
            type: 'string',
            description: 'The exam ID (e.g., "AI-103")',
          },
        },
        required: ['examId'],
      },
    },
    {
      name: 'get_module_content',
      description: 'Fetch a learning module details including all units from Microsoft Learn.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          moduleUrl: {
            type: 'string',
            description: 'The Microsoft Learn module URL',
          },
        },
        required: ['moduleUrl'],
      },
    },
    {
      name: 'get_unit_content',
      description: 'Extract the full text content, code examples, and key concepts from a Microsoft Learn unit page.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          unitUrl: {
            type: 'string',
            description: 'The Microsoft Learn unit URL',
          },
        },
        required: ['unitUrl'],
      },
    },
    {
      name: 'search_learn_content',
      description: 'Search Microsoft Learn for content related to a specific topic. Returns relevant modules and learning paths.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          query: {
            type: 'string',
            description: 'Search query (e.g., "RAG Azure AI Foundry")',
          },
          maxResults: {
            type: 'number',
            description: 'Maximum number of results to return (default: 10)',
          },
        },
        required: ['query'],
      },
    },
  ],
}));

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'list_certifications':
        return { content: [{ type: 'text', text: JSON.stringify(await listCertifications(args?.filter as string), null, 2) }] };

      case 'get_exam_topics':
        return { content: [{ type: 'text', text: JSON.stringify(await getExamTopics(args?.examId as string), null, 2) }] };

      case 'get_module_content':
        return { content: [{ type: 'text', text: JSON.stringify(await getModuleContent(args?.moduleUrl as string), null, 2) }] };

      case 'get_unit_content':
        return { content: [{ type: 'text', text: JSON.stringify(await getUnitContent(args?.unitUrl as string), null, 2) }] };

      case 'search_learn_content':
        return { content: [{ type: 'text', text: JSON.stringify(await searchLearnContent(args?.query as string, args?.maxResults as number), null, 2) }] };

      default:
        return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { content: [{ type: 'text', text: `Error: ${message}` }], isError: true };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('MS Learn MCP Server started');
}

main().catch(console.error);
