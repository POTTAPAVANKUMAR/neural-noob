/**
 * Agentis Pipeline - CLI Entry Point
 * Run the full video creation pipeline from the command line
 */

import { Command } from 'commander';
import { createLogger } from '../shared/logger.js';
import { runPipeline } from './orchestrator.js';
import { loadConfig } from './config.js';

const log = createLogger('CLI');

const program = new Command();

program
  .name('agentis')
  .description('🧠 NeuralNoob - AI-103 YouTube Video Pipeline')
  .version('1.0.0');

program
  .command('pipeline')
  .description('Run the full video creation pipeline')
  .option('-e, --exam <examId>', 'Exam ID (e.g., AI-103)', 'AI-103')
  .option('-t, --topic <number>', 'Process only a specific topic number (1-5)')
  .option('-s, --subtopic <number>', 'Process only a specific subtopic')
  .option('--dry-run', 'Generate scripts only, no video production or upload')
  .option('--no-upload', 'Skip YouTube upload')
  .option('--privacy <status>', 'YouTube privacy status', 'unlisted')
  .action(async (options) => {
    log.banner('NeuralNoob - Agentis Pipeline');
    log.info('Starting pipeline...', options);

    try {
      const config = loadConfig();
      await runPipeline({
        examId: options.exam,
        topicFilter: options.topic ? parseInt(options.topic) : undefined,
        subtopicFilter: options.subtopic ? parseInt(options.subtopic) : undefined,
        dryRun: options.dryRun || false,
        skipUpload: !options.upload || false,
        privacyStatus: options.privacy,
        config,
      });
    } catch (error) {
      log.error('Pipeline failed', error);
      process.exit(1);
    }
  });

program
  .command('script')
  .description('Generate video scripts only (no video production)')
  .option('-e, --exam <examId>', 'Exam ID', 'AI-103')
  .option('-t, --topic <number>', 'Topic number (1-5)')
  .option('-o, --output <dir>', 'Output directory', './output/scripts')
  .action(async (options) => {
    log.banner('NeuralNoob - Script Generator');

    try {
      const config = loadConfig();
      await runPipeline({
        examId: options.exam,
        topicFilter: options.topic ? parseInt(options.topic) : undefined,
        dryRun: true,
        skipUpload: true,
        privacyStatus: 'unlisted',
        config,
      });
    } catch (error) {
      log.error('Script generation failed', error);
      process.exit(1);
    }
  });

program
  .command('auth')
  .description('Authenticate with YouTube (OAuth2 setup)')
  .action(async () => {
    log.banner('YouTube Authentication Setup');
    log.info('Starting OAuth2 flow...');

    try {
      const { getAuthClient } = await import('../mcp-servers/youtube/auth.js');
      await getAuthClient();
      log.success('YouTube authentication complete!');
    } catch (error) {
      log.error('Authentication failed', error);
      process.exit(1);
    }
  });

program
  .command('info')
  .description('Show AI-103 exam structure and video plan')
  .action(async () => {
    const { AI103_EXAM_STRUCTURE } = await import('../shared/types.js');

    log.banner('AI-103 Exam Structure');
    console.log('\n📋 Exam: AI-103 - Developing AI Apps and Agents on Azure\n');

    let totalVideos = 0;
    AI103_EXAM_STRUCTURE.forEach((topic) => {
      console.log(`\n📌 Topic ${topic.id.split('-')[1]}: ${topic.title} (${topic.weight})`);
      topic.subtopics.forEach((sub) => {
        totalVideos++;
        console.log(`   📹 ${sub.title}`);
        console.log(`      Skills: ${sub.skills.length}`);
      });
    });

    console.log(`\n🎬 Total videos to produce: ${totalVideos}`);
    console.log(`⏱️  Estimated total content: ${totalVideos * 10} minutes`);
    console.log(`📦 Estimated production time: ${totalVideos * 5} minutes\n`);
  });

program.parse();
