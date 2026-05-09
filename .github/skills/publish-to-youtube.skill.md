---
name: "Publish to YouTube"
description: "Upload a video to YouTube with SEO-optimized metadata and playlist organization."
---

# Publish to YouTube

## Prerequisites
- YouTube channel must already exist
- OAuth2 credentials configured (YOUTUBE_CLIENT_ID/SECRET)
- Run `npm run pipeline -- auth` to authenticate first

## Steps

1. **Check for Duplicates**
   - Call `list_channel_videos` to see existing uploads
   - Skip if a video with the same title already exists

2. **Upload Video**
   - Call `upload_video` with:
     - Video MP4 file path
     - SEO title: `AI-103 | {Subtopic} | Azure AI Certification | NeuralNoob`
     - Description with timestamps and links
     - Tags: AI-103, Azure AI, topic-specific tags
     - Privacy: `unlisted` (review before making public)
     - Thumbnail PNG

3. **Create Playlist** (if needed)
   - One playlist per exam topic (5 total)
   - Call `create_playlist` with topic title

4. **Add to Playlist**
   - Add the uploaded video to the appropriate topic playlist

## YouTube Quota Budget
- Daily quota: 10,000 units
- `videos.insert`: 1,600 units per upload
- `playlists.insert`: 50 units
- **Max uploads per day: ~6 videos**

## SEO Checklist
- [ ] Title ≤ 100 characters
- [ ] Description includes timestamps
- [ ] 5-15 relevant tags
- [ ] Custom thumbnail (1280x720)
- [ ] Category: Education (27)
