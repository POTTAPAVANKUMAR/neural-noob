/**
 * Agentis Pipeline - Configuration Loader
 * Loads and validates pipeline configuration from environment variables
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';
import type { PipelineConfig, BrandingConfig } from '../shared/types.js';
import { createLogger } from '../shared/logger.js';

const log = createLogger('Config');

// Load .env file
dotenv.config({ path: path.resolve('.env') });

const DEFAULT_BRANDING: BrandingConfig = {
  channelName: 'NeuralNoob',
  primaryColor: '#0f172a',
  secondaryColor: '#1e293b',
  accentColor: '#38bdf8',
  fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
};

/**
 * Load and validate pipeline configuration
 */
export function loadConfig(): PipelineConfig {
  log.info('Loading configuration...');

  const config: PipelineConfig = {
    examId: 'AI-103',
    geminiApiKey: requireEnv('GEMINI_API_KEY'),
    ttsVoice: process.env.TTS_VOICE || 'en-US-GuyNeural',
    outputDir: process.env.OUTPUT_DIR || './output',
    channelName: process.env.YOUTUBE_CHANNEL_NAME || 'NeuralNoob',
    branding: DEFAULT_BRANDING,
    youtubeEnabled: !!(process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET),
  };

  // Update branding with channel name
  config.branding.channelName = config.channelName;

  // Ensure output directory exists
  if (!fs.existsSync(config.outputDir)) {
    fs.mkdirSync(config.outputDir, { recursive: true });
  }

  // Validate
  if (!config.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is required. Get one free at https://aistudio.google.com/');
  }

  log.success('Configuration loaded');
  log.info(`  Channel: ${config.channelName}`);
  log.info(`  TTS Voice: ${config.ttsVoice}`);
  log.info(`  Output: ${config.outputDir}`);
  log.info(`  YouTube: ${config.youtubeEnabled ? 'enabled' : 'disabled (set YOUTUBE_CLIENT_ID/SECRET to enable)'}`);

  return config;
}

/**
 * Get a required environment variable or throw
 */
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}
