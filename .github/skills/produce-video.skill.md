---
name: "Produce Video"
description: "Create a polished video from a script using Edge TTS, Puppeteer slides, and FFmpeg."
---

# Produce Video

## When to Use
Use this skill when you have a completed video script and need to produce the actual video.

## Steps

1. **Generate Narration**
   - Concatenate all section narrations from the script
   - Call `generate_narration` with the full text
   - Voice: `en-US-GuyNeural` (default)
   - Output: MP3 file

2. **Generate Slides**
   - Call `generate_slides` with the VideoScript JSON
   - This creates one PNG slide per section
   - Slides use the NeuralNoob dark theme with gradient accents

3. **Composite Video**
   - Call `composite_video` with slide paths, audio path, and durations
   - Output: MP4 (H.264, 1080p, 30fps)
   - Includes crossfade transitions between slides

4. **Generate Thumbnail**
   - Call `generate_thumbnail` with the video title and topic number
   - Output: PNG (1280x720)
   - Each topic gets a unique accent color

## Output Files
```
output/
├── audio/ai103_t1_s1_topic.mp3
├── slides/ai103_t1_s1_topic/
│   ├── slide_000.png
│   ├── slide_001.png
│   └── ...
├── videos/ai103_t1_s1_topic.mp4
└── thumbnails/ai103_t1_s1_topic.png
```
