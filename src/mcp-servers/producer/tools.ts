/**
 * Video Producer MCP Server - Tool Implementations
 * Edge TTS for narration, Puppeteer for slides, FFmpeg for compositing
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import { createLogger } from '../../shared/logger.js';
import type { VideoScript, ScriptSection, SlideData, BrandingConfig } from '../../shared/types.js';

const execAsync = promisify(exec);
const log = createLogger('Producer');

const DEFAULT_BRANDING: BrandingConfig = {
  channelName: 'NeuralNoob',
  primaryColor: '#0f172a',
  secondaryColor: '#1e293b',
  accentColor: '#38bdf8',
  fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
};

// ============================================
// TTS Narration (Edge TTS - FREE)
// ============================================

/**
 * Generate narration audio using Edge TTS (free, no API key)
 */
export async function generateNarration(
  text: string,
  outputPath: string,
  voice = 'en-US-GuyNeural'
): Promise<{ path: string; duration: number }> {
  log.step(`Generating narration (${text.length} chars)...`);

  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  // Use edge-tts CLI (Python package) — completely free
  const escapedText = text.replace(/"/g, '\\"').replace(/\n/g, ' ');
  const cmd = `edge-tts --voice "${voice}" --text "${escapedText}" --write-media "${outputPath}"`;

  try {
    await execAsync(cmd, { timeout: 120000 });
    log.success(`Narration saved: ${outputPath}`);

    // Get audio duration using ffprobe
    const duration = await getAudioDuration(outputPath);
    return { path: outputPath, duration };
  } catch (error) {
    log.error(`Edge TTS failed: ${error}`);
    // Fallback: create a silent audio file
    await execAsync(`ffmpeg -f lavfi -i anullsrc=r=44100:cl=stereo -t 10 -q:a 9 -acodec libmp3lame "${outputPath}" -y`);
    return { path: outputPath, duration: 10 };
  }
}

async function getAudioDuration(filePath: string): Promise<number> {
  try {
    const { stdout } = await execAsync(
      `ffprobe -v error -show_entries format=duration -of csv=p=0 "${filePath}"`
    );
    return parseFloat(stdout.trim()) || 10;
  } catch {
    return 10;
  }
}

// ============================================
// Slide Generation (Puppeteer + HTML/CSS)
// ============================================

/**
 * Generate slide images from script sections
 */
export async function generateSlides(
  script: VideoScript,
  outputDir: string
): Promise<{ paths: string[]; count: number }> {
  log.step(`Generating ${script.sections.length} slides...`);

  await fs.mkdir(outputDir, { recursive: true });
  const slidePaths: string[] = [];

  for (let i = 0; i < script.sections.length; i++) {
    const section = script.sections[i]!;
    const slidePath = path.join(outputDir, `slide_${String(i).padStart(3, '0')}.png`);

    const html = generateSlideHTML(section, i, script.sections.length, script.metadata, DEFAULT_BRANDING);
    await renderSlideToImage(html, slidePath);

    slidePaths.push(slidePath);
    log.info(`  Slide ${i + 1}/${script.sections.length}: ${section.title}`);
  }

  log.success(`Generated ${slidePaths.length} slides in ${outputDir}`);
  return { paths: slidePaths, count: slidePaths.length };
}

/**
 * Generate HTML for a single slide
 */
function generateSlideHTML(
  section: ScriptSection,
  slideIndex: number,
  totalSlides: number,
  metadata: VideoScript['metadata'],
  branding: BrandingConfig
): string {
  const progressPercent = ((slideIndex + 1) / totalSlides) * 100;
  const topicBadge = `Topic ${metadata.topicNumber} | ${metadata.topicTitle}`;

  let contentHTML = '';

  switch (section.type) {
    case 'hook':
    case 'intro':
      contentHTML = `
        <div class="intro-slide">
          <div class="channel-badge">🧠 ${branding.channelName}</div>
          <h1 class="title">${metadata.videoTitle.replace(' | NeuralNoob', '')}</h1>
          <div class="topic-badge">${topicBadge}</div>
          <div class="exam-badge">AI-103 Certification Prep</div>
        </div>`;
      break;

    case 'lesson':
      const bullets = section.narration
        .split(/\.\s+/)
        .filter(s => s.length > 20)
        .slice(0, 5)
        .map(s => `<li>${s.trim()}.</li>`)
        .join('\n');
      contentHTML = `
        <div class="lesson-slide">
          <h2 class="section-title">${section.title}</h2>
          <ul class="bullet-list">${bullets}</ul>
        </div>`;
      break;

    case 'code_demo':
      const code = section.codeExample?.code || '# No code example available';
      const escapedCode = code.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      contentHTML = `
        <div class="code-slide">
          <h2 class="section-title">💻 ${section.title}</h2>
          <div class="code-container">
            <div class="code-header">
              <span class="dot red"></span>
              <span class="dot yellow"></span>
              <span class="dot green"></span>
              <span class="code-lang">${section.codeExample?.language || 'python'}</span>
            </div>
            <pre class="code-block"><code>${escapedCode}</code></pre>
          </div>
          ${section.codeExample?.description ? `<p class="code-desc">${section.codeExample.description}</p>` : ''}
        </div>`;
      break;

    case 'quiz':
      const quiz = section.quizQuestion;
      const optionsHTML = quiz?.options
        ?.map((opt, i) => `<div class="quiz-option ${i === quiz.correctIndex ? 'correct' : ''}">${opt}</div>`)
        .join('\n') || '';
      contentHTML = `
        <div class="quiz-slide">
          <h2 class="section-title">🧠 Quiz Time!</h2>
          <div class="quiz-question">${quiz?.question || 'Question'}</div>
          <div class="quiz-options">${optionsHTML}</div>
        </div>`;
      break;

    case 'recap':
      const recapBullets = section.narration
        .split(/\.\s+/)
        .filter(s => s.length > 10)
        .slice(0, 5)
        .map(s => `<li>✅ ${s.trim()}</li>`)
        .join('\n');
      contentHTML = `
        <div class="recap-slide">
          <h2 class="section-title">📋 Key Takeaways</h2>
          <ul class="recap-list">${recapBullets}</ul>
        </div>`;
      break;

    case 'cta':
      contentHTML = `
        <div class="cta-slide">
          <h2 class="cta-text">Like & Subscribe! 🔔</h2>
          <div class="channel-badge large">🧠 ${branding.channelName}</div>
          <p class="cta-sub">Hit the bell for more AI-103 prep!</p>
          <div class="next-video">Next: More AI-103 Deep Dives →</div>
        </div>`;
      break;
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&family=JetBrains+Mono:wght@400;600&display=swap');

    * { margin: 0; padding: 0; box-sizing: border-box; }

    body {
      width: 1920px;
      height: 1080px;
      background: ${branding.primaryColor};
      font-family: ${branding.fontFamily};
      color: #e2e8f0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .slide-container {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      padding: 60px 100px;
      position: relative;
    }

    /* Progress bar */
    .progress-bar {
      position: absolute;
      bottom: 0;
      left: 0;
      height: 6px;
      background: linear-gradient(90deg, ${branding.accentColor}, #818cf8, #c084fc);
      width: ${progressPercent}%;
      border-radius: 0 3px 0 0;
    }

    /* Watermark */
    .watermark {
      position: absolute;
      bottom: 20px;
      right: 40px;
      font-size: 16px;
      color: rgba(255,255,255,0.3);
      font-weight: 600;
    }

    /* ===== INTRO SLIDE ===== */
    .intro-slide {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 24px;
    }
    .channel-badge {
      background: linear-gradient(135deg, ${branding.accentColor}20, #818cf820);
      border: 1px solid ${branding.accentColor}40;
      padding: 12px 28px;
      border-radius: 50px;
      font-size: 22px;
      font-weight: 700;
      color: ${branding.accentColor};
      letter-spacing: 1px;
    }
    .channel-badge.large {
      font-size: 36px;
      padding: 20px 48px;
    }
    .title {
      font-size: 52px;
      font-weight: 900;
      line-height: 1.2;
      max-width: 1200px;
      background: linear-gradient(135deg, #f8fafc, ${branding.accentColor});
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .topic-badge {
      background: ${branding.secondaryColor};
      padding: 10px 24px;
      border-radius: 8px;
      font-size: 18px;
      color: #94a3b8;
      border: 1px solid #334155;
    }
    .exam-badge {
      background: linear-gradient(135deg, #059669, #10b981);
      padding: 8px 20px;
      border-radius: 6px;
      font-size: 16px;
      font-weight: 600;
      color: white;
    }

    /* ===== LESSON SLIDE ===== */
    .lesson-slide, .recap-slide {
      width: 100%;
      max-width: 1400px;
    }
    .section-title {
      font-size: 42px;
      font-weight: 800;
      margin-bottom: 40px;
      color: ${branding.accentColor};
    }
    .bullet-list, .recap-list {
      list-style: none;
      font-size: 28px;
      line-height: 1.8;
    }
    .bullet-list li::before {
      content: '▸ ';
      color: ${branding.accentColor};
      font-weight: bold;
    }
    .recap-list li {
      font-size: 26px;
      padding: 8px 0;
    }

    /* ===== CODE SLIDE ===== */
    .code-slide {
      width: 100%;
      max-width: 1500px;
    }
    .code-container {
      background: #1a1a2e;
      border-radius: 16px;
      overflow: hidden;
      border: 1px solid #334155;
      box-shadow: 0 20px 60px rgba(0,0,0,0.5);
    }
    .code-header {
      background: #16213e;
      padding: 12px 20px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
    }
    .dot.red { background: #ff5f56; }
    .dot.yellow { background: #ffbd2e; }
    .dot.green { background: #27c93f; }
    .code-lang {
      margin-left: auto;
      font-size: 14px;
      color: #64748b;
      font-family: 'JetBrains Mono', monospace;
    }
    .code-block {
      padding: 30px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 20px;
      line-height: 1.6;
      color: #e2e8f0;
      overflow: hidden;
      white-space: pre-wrap;
      word-wrap: break-word;
    }
    .code-desc {
      margin-top: 16px;
      font-size: 18px;
      color: #94a3b8;
      font-style: italic;
    }

    /* ===== QUIZ SLIDE ===== */
    .quiz-slide {
      width: 100%;
      max-width: 1300px;
      text-align: center;
    }
    .quiz-question {
      font-size: 32px;
      font-weight: 600;
      margin-bottom: 40px;
      line-height: 1.4;
      color: #f1f5f9;
    }
    .quiz-options {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      text-align: left;
    }
    .quiz-option {
      background: ${branding.secondaryColor};
      padding: 24px 32px;
      border-radius: 12px;
      font-size: 22px;
      border: 2px solid #334155;
      transition: all 0.3s;
    }
    .quiz-option.correct {
      border-color: #10b981;
      background: #10b98115;
    }

    /* ===== CTA SLIDE ===== */
    .cta-slide {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 28px;
    }
    .cta-text {
      font-size: 56px;
      font-weight: 900;
      background: linear-gradient(135deg, #f59e0b, #ef4444, #ec4899);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .cta-sub {
      font-size: 24px;
      color: #94a3b8;
    }
    .next-video {
      background: ${branding.secondaryColor};
      padding: 16px 32px;
      border-radius: 12px;
      font-size: 20px;
      color: ${branding.accentColor};
      border: 1px solid ${branding.accentColor}30;
    }

    /* Background decoration */
    .bg-glow {
      position: absolute;
      width: 600px;
      height: 600px;
      border-radius: 50%;
      filter: blur(120px);
      opacity: 0.15;
      pointer-events: none;
    }
    .bg-glow.top-right {
      top: -200px;
      right: -200px;
      background: ${branding.accentColor};
    }
    .bg-glow.bottom-left {
      bottom: -200px;
      left: -200px;
      background: #818cf8;
    }
  </style>
</head>
<body>
  <div class="bg-glow top-right"></div>
  <div class="bg-glow bottom-left"></div>
  <div class="slide-container">
    ${contentHTML}
  </div>
  <div class="progress-bar"></div>
  <div class="watermark">🧠 NeuralNoob | AI-103</div>
</body>
</html>`;
}

/**
 * Render HTML to a PNG image using Puppeteer
 */
async function renderSlideToImage(html: string, outputPath: string): Promise<void> {
  try {
    // Dynamic import of puppeteer
    const puppeteer = await import('puppeteer');
    const browser = await puppeteer.default.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    await page.setContent(html, { waitUntil: 'networkidle0' });
    await page.screenshot({ path: outputPath, type: 'png' });
    await browser.close();
  } catch (error) {
    log.warn(`Puppeteer failed, using fallback: ${error}`);
    // Fallback: create a simple colored image using sharp or ffmpeg
    await execAsync(
      `ffmpeg -f lavfi -i "color=c=#0f172a:s=1920x1080:d=1" -frames:v 1 "${outputPath}" -y`
    );
  }
}

// ============================================
// Video Compositing (FFmpeg)
// ============================================

/**
 * Composite slides and audio into a final MP4 video
 */
export async function compositeVideo(
  slidePaths: string[],
  audioPath: string,
  durations: number[],
  outputPath: string
): Promise<{ path: string; duration: number }> {
  log.step(`Compositing video from ${slidePaths.length} slides...`);

  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  // Build FFmpeg concat file with absolute paths
  const concatDir = path.dirname(path.resolve(outputPath));
  const concatFile = path.join(concatDir, 'concat.txt');
  const absAudioPath = path.resolve(audioPath);
  const absOutputPath = path.resolve(outputPath);
  const lines = slidePaths.map((p, i) => {
    const dur = durations[i] || 5;
    const absPath = path.resolve(p);
    return `file '${absPath}'\nduration ${dur}`;
  });
  // FFmpeg needs the last file repeated without duration
  if (slidePaths.length > 0) {
    lines.push(`file '${path.resolve(slidePaths[slidePaths.length - 1]!)}'`);
  }
  await fs.writeFile(concatFile, lines.join('\n'));

  // Composite with FFmpeg
  const cmd = [
    'ffmpeg -y',
    `-f concat -safe 0 -i "${concatFile}"`,
    `-i "${absAudioPath}"`,
    '-c:v libx264 -pix_fmt yuv420p',
    '-c:a aac -b:a 192k',
    '-r 30',
    '-shortest',
    '-movflags +faststart',
    `"${absOutputPath}"`,
  ].join(' ');

  try {
    await execAsync(cmd, { timeout: 300000 }); // 5 min timeout
    await fs.unlink(concatFile).catch(() => {}); // Clean up

    const totalDuration = durations.reduce((a, b) => a + b, 0);
    log.success(`Video created: ${outputPath} (${Math.round(totalDuration)}s)`);
    return { path: outputPath, duration: totalDuration };
  } catch (error) {
    log.error(`FFmpeg compositing failed: ${error}`);
    throw error;
  }
}

// ============================================
// Thumbnail Generation
// ============================================

/**
 * Generate a YouTube thumbnail (1280x720)
 */
export async function generateThumbnail(
  title: string,
  topicNumber: number,
  outputPath: string
): Promise<{ path: string }> {
  log.step(`Generating thumbnail: ${title}`);

  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  const topicColors = ['#38bdf8', '#818cf8', '#c084fc', '#f472b6', '#fb923c'];
  const color = topicColors[(topicNumber - 1) % topicColors.length];

  // Shorten title for thumbnail
  const shortTitle = title.length > 40 ? title.substring(0, 37) + '...' : title;

  const html = `<!DOCTYPE html>
<html>
<head>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@800;900&display=swap');
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      width: 1280px;
      height: 720px;
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, ${color}20 100%);
      font-family: 'Inter', sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      position: relative;
    }
    .content {
      text-align: center;
      z-index: 1;
      padding: 40px;
    }
    .badge {
      background: ${color};
      color: white;
      padding: 12px 28px;
      border-radius: 50px;
      font-size: 24px;
      font-weight: 800;
      display: inline-block;
      margin-bottom: 24px;
    }
    h1 {
      font-size: 54px;
      font-weight: 900;
      color: white;
      line-height: 1.2;
      max-width: 900px;
      margin: 0 auto 20px;
    }
    .channel {
      font-size: 28px;
      color: ${color};
      font-weight: 800;
    }
    .glow {
      position: absolute;
      width: 400px;
      height: 400px;
      border-radius: 50%;
      background: ${color};
      filter: blur(100px);
      opacity: 0.2;
    }
    .glow.tr { top: -100px; right: -100px; }
    .glow.bl { bottom: -100px; left: -100px; }
  </style>
</head>
<body>
  <div class="glow tr"></div>
  <div class="glow bl"></div>
  <div class="content">
    <div class="badge">AI-103 | Topic ${topicNumber}</div>
    <h1>${shortTitle}</h1>
    <div class="channel">🧠 NeuralNoob</div>
  </div>
</body>
</html>`;

  try {
    const puppeteer = await import('puppeteer');
    const browser = await puppeteer.default.launch({
      headless: true,
      args: ['--no-sandbox'],
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });
    await page.setContent(html, { waitUntil: 'networkidle0' });
    await page.screenshot({ path: outputPath, type: 'png' });
    await browser.close();
  } catch (error) {
    log.warn(`Thumbnail generation failed, using fallback: ${error}`);
    await execAsync(
      `ffmpeg -f lavfi -i "color=c=#0f172a:s=1280x720:d=1" -frames:v 1 "${outputPath}" -y`
    );
  }

  log.success(`Thumbnail saved: ${outputPath}`);
  return { path: outputPath };
}
