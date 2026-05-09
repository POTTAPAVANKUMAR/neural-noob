/**
 * Agentis Pipeline - Orchestrator
 * Coordinates the full video creation pipeline: Scrape → Script → Produce → Publish
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { AI103_EXAM_STRUCTURE } from '../shared/types.js';
import type { VideoScript, PipelineConfig, ExamTopic, ExamSubtopic } from '../shared/types.js';
import { createLogger } from '../shared/logger.js';
import { generateVideoScript } from '../mcp-servers/scriptwriter/tools.js';
import { generateNarration, generateSlides, compositeVideo, generateThumbnail } from '../mcp-servers/producer/tools.js';

const log = createLogger('Orchestrator');

interface PipelineOptions {
  examId: string;
  topicFilter?: number;
  subtopicFilter?: number;
  dryRun: boolean;
  skipUpload: boolean;
  privacyStatus: string;
  config: PipelineConfig;
}

interface PipelineResult {
  totalPlanned: number;
  completed: number;
  failed: number;
  videos: VideoResult[];
  errors: ErrorResult[];
}

interface VideoResult {
  topic: string;
  subtopic: string;
  scriptPath: string;
  videoPath?: string;
  thumbnailPath?: string;
  youtubeUrl?: string;
}

interface ErrorResult {
  topic: string;
  subtopic: string;
  stage: string;
  error: string;
}

/**
 * Run the full pipeline
 */
export async function runPipeline(options: PipelineOptions): Promise<PipelineResult> {
  log.banner(`Agentis Pipeline - ${options.examId}`);

  const result: PipelineResult = {
    totalPlanned: 0,
    completed: 0,
    failed: 0,
    videos: [],
    errors: [],
  };

  // Get exam structure
  const topics = getFilteredTopics(options);
  result.totalPlanned = topics.reduce((acc, t) => acc + t.subtopics.length, 0);

  log.info(`📋 Plan: ${result.totalPlanned} videos across ${topics.length} topics`);

  // Process each topic
  for (const topic of topics) {
    const topicNum = parseInt(topic.id.split('-')[1] || '1');
    log.banner(`Topic ${topicNum}: ${topic.title} (${topic.weight})`);

    for (const subtopic of topic.subtopics) {
      const subtopicNum = parseInt(subtopic.id.split('-')[2] || '1');
      const videoSlug = `ai103_t${topicNum}_s${subtopicNum}_${slugify(subtopic.title)}`;

      log.step(`Processing: ${subtopic.title}`);
      log.progress(result.completed + result.failed, result.totalPlanned, subtopic.title);

      try {
        // STAGE 1: Generate Script
        log.step('Stage 1: Generating script...');
        const script = await generateVideoScript(
          topic.title,
          subtopic.title,
          subtopic.skills,
          undefined, // content from MS Learn (optional)
          topicNum,
          topic.weight
        );

        // Save script
        const scriptDir = path.join(options.config.outputDir, 'scripts');
        await fs.mkdir(scriptDir, { recursive: true });
        const scriptPath = path.join(scriptDir, `${videoSlug}.json`);
        await fs.writeFile(scriptPath, JSON.stringify(script, null, 2));
        log.success(`Script saved: ${scriptPath}`);

        const videoResult: VideoResult = {
          topic: topic.title,
          subtopic: subtopic.title,
          scriptPath,
        };

        if (!options.dryRun) {
          // STAGE 2: Generate Narration
          log.step('Stage 2: Generating narration...');
          const fullNarration = script.sections
            .map((s) => s.narration)
            .join('\n\n');
          const audioDir = path.join(options.config.outputDir, 'audio');
          const audioPath = path.join(audioDir, `${videoSlug}.mp3`);
          const narrationResult = await generateNarration(
            fullNarration,
            audioPath,
            options.config.ttsVoice
          );

          // STAGE 3: Generate Slides
          log.step('Stage 3: Generating slides...');
          const slideDir = path.join(options.config.outputDir, 'slides', videoSlug);
          const slideResult = await generateSlides(script, slideDir);

          // STAGE 4: Composite Video
          log.step('Stage 4: Compositing video...');
          const videoDir = path.join(options.config.outputDir, 'videos');
          const videoPath = path.join(videoDir, `${videoSlug}.mp4`);
          const durations = script.sections.map((s) => s.durationSeconds);
          await compositeVideo(slideResult.paths, audioPath, durations, videoPath);
          videoResult.videoPath = videoPath;

          // STAGE 5: Generate Thumbnail
          log.step('Stage 5: Generating thumbnail...');
          const thumbDir = path.join(options.config.outputDir, 'thumbnails');
          const thumbPath = path.join(thumbDir, `${videoSlug}.png`);
          await generateThumbnail(subtopic.title, topicNum, thumbPath);
          videoResult.thumbnailPath = thumbPath;

          // STAGE 6: Upload to YouTube (if enabled)
          if (!options.skipUpload) {
            log.step('Stage 6: Uploading to YouTube...');
            try {
              const { uploadVideo } = await import('../mcp-servers/youtube/tools.js');
              const uploadResult = await uploadVideo(
                videoPath,
                script.metadata.videoTitle,
                script.metadata.description,
                script.metadata.tags,
                options.privacyStatus as 'private' | 'unlisted' | 'public',
                thumbPath
              );
              videoResult.youtubeUrl = uploadResult.url;
              log.success(`Uploaded: ${uploadResult.url}`);
            } catch (uploadError) {
              log.warn(`YouTube upload skipped: ${uploadError}`);
            }
          }
        }

        result.videos.push(videoResult);
        result.completed++;
        log.success(`✅ Completed: ${subtopic.title} (${result.completed}/${result.totalPlanned})`);

        // Cooldown between videos to respect Gemini rate limits
        if (result.completed < result.totalPlanned) {
          log.info('⏳ Cooling down 15s before next video (rate limit protection)...');
          await new Promise((resolve) => setTimeout(resolve, 15000));
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        log.error(`❌ Failed: ${subtopic.title} - ${message}`);
        result.errors.push({
          topic: topic.title,
          subtopic: subtopic.title,
          stage: 'pipeline',
          error: message,
        });
        result.failed++;
        // Continue to next video — don't stop the pipeline
      }
    }
  }

  // Summary
  log.banner('Pipeline Complete');
  log.info(`📊 Results: ${result.completed} completed, ${result.failed} failed, ${result.totalPlanned} total`);

  if (result.videos.length > 0) {
    log.success('Videos created:');
    result.videos.forEach((v) => {
      console.log(`  📹 ${v.subtopic}`);
      if (v.videoPath) console.log(`     📁 ${v.videoPath}`);
      if (v.youtubeUrl) console.log(`     🔗 ${v.youtubeUrl}`);
    });
  }

  if (result.errors.length > 0) {
    log.warn('Errors:');
    result.errors.forEach((e) => {
      console.log(`  ❌ ${e.subtopic}: ${e.error}`);
    });
  }

  // Save results report
  const reportPath = path.join(options.config.outputDir, 'pipeline_report.json');
  await fs.mkdir(options.config.outputDir, { recursive: true });
  await fs.writeFile(reportPath, JSON.stringify(result, null, 2));
  log.info(`Report saved: ${reportPath}`);

  return result;
}

/**
 * Filter topics based on pipeline options
 */
function getFilteredTopics(options: PipelineOptions): ExamTopic[] {
  let topics = [...AI103_EXAM_STRUCTURE];

  if (options.topicFilter) {
    topics = topics.filter(
      (t) => parseInt(t.id.split('-')[1] || '0') === options.topicFilter
    );
  }

  if (options.subtopicFilter) {
    topics = topics.map((t) => ({
      ...t,
      subtopics: t.subtopics.filter(
        (s) => parseInt(s.id.split('-')[2] || '0') === options.subtopicFilter
      ),
    }));
  }

  return topics;
}

/**
 * Convert a string to a URL-safe slug
 */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 50);
}
