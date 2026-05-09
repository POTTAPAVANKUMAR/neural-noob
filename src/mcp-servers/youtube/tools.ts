/**
 * YouTube MCP Server - Tool Implementations
 * Uses YouTube Data API v3 with OAuth2 for video management
 */

import { google } from 'googleapis';
import * as fs from 'fs';
import * as path from 'path';
import { createLogger } from '../../shared/logger.js';
import { getAuthClient } from './auth.js';

const log = createLogger('YouTube');

/**
 * Upload a video to YouTube
 */
export async function uploadVideo(
  videoPath: string,
  title: string,
  description: string,
  tags: string[] = [],
  privacyStatus: 'private' | 'unlisted' | 'public' = 'unlisted',
  thumbnailPath?: string
): Promise<{ videoId: string; url: string }> {
  log.step(`Uploading video: ${title}`);

  const auth = await getAuthClient();
  const youtube = google.youtube({ version: 'v3', auth });

  try {
    const res = await youtube.videos.insert({
      part: ['snippet', 'status'],
      requestBody: {
        snippet: {
          title: title.substring(0, 100), // YouTube max 100 chars
          description,
          tags,
          categoryId: '27', // Education
          defaultLanguage: 'en',
        },
        status: {
          privacyStatus,
          selfDeclaredMadeForKids: false,
        },
      },
      media: {
        body: fs.createReadStream(videoPath),
      },
    });

    const videoId = res.data.id!;
    const url = `https://youtu.be/${videoId}`;

    // Upload thumbnail if provided
    if (thumbnailPath && fs.existsSync(thumbnailPath)) {
      try {
        await youtube.thumbnails.set({
          videoId,
          media: {
            body: fs.createReadStream(thumbnailPath),
          },
        });
        log.success(`Thumbnail set for ${videoId}`);
      } catch (error) {
        log.warn(`Failed to set thumbnail: ${error}`);
      }
    }

    log.success(`Video uploaded: ${url}`);
    return { videoId, url };
  } catch (error) {
    log.error(`Upload failed: ${error}`);
    throw error;
  }
}

/**
 * Create a YouTube playlist
 */
export async function createPlaylist(
  title: string,
  description?: string,
  privacyStatus: 'private' | 'unlisted' | 'public' = 'unlisted'
): Promise<{ playlistId: string; url: string }> {
  log.step(`Creating playlist: ${title}`);

  const auth = await getAuthClient();
  const youtube = google.youtube({ version: 'v3', auth });

  const res = await youtube.playlists.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: {
        title,
        description: description || `NeuralNoob AI-103 Certification Prep - ${title}`,
      },
      status: { privacyStatus },
    },
  });

  const playlistId = res.data.id!;
  const url = `https://youtube.com/playlist?list=${playlistId}`;

  log.success(`Playlist created: ${url}`);
  return { playlistId, url };
}

/**
 * Update video metadata
 */
export async function setVideoMetadata(
  videoId: string,
  title?: string,
  description?: string,
  tags?: string[],
  thumbnailPath?: string
): Promise<{ updated: boolean }> {
  log.step(`Updating metadata for video: ${videoId}`);

  const auth = await getAuthClient();
  const youtube = google.youtube({ version: 'v3', auth });

  // Get current video details
  const current = await youtube.videos.list({
    part: ['snippet'],
    id: [videoId],
  });

  const snippet = current.data.items?.[0]?.snippet;
  if (!snippet) throw new Error(`Video ${videoId} not found`);

  // Update only provided fields
  await youtube.videos.update({
    part: ['snippet'],
    requestBody: {
      id: videoId,
      snippet: {
        title: title || snippet.title!,
        description: description || snippet.description!,
        tags: tags || snippet.tags || [],
        categoryId: snippet.categoryId!,
      },
    },
  });

  // Update thumbnail if provided
  if (thumbnailPath && fs.existsSync(thumbnailPath)) {
    await youtube.thumbnails.set({
      videoId,
      media: { body: fs.createReadStream(thumbnailPath) },
    });
  }

  log.success(`Metadata updated for ${videoId}`);
  return { updated: true };
}

/**
 * List existing channel videos (to check for duplicates)
 */
export async function listChannelVideos(
  maxResults = 50
): Promise<Array<{ videoId: string; title: string; publishedAt: string }>> {
  log.step('Listing channel videos...');

  const auth = await getAuthClient();
  const youtube = google.youtube({ version: 'v3', auth });

  try {
    // Get the authenticated user's channel
    const channels = await youtube.channels.list({
      part: ['contentDetails'],
      mine: true,
    });

    const uploadsPlaylistId =
      channels.data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!uploadsPlaylistId) {
      log.warn('No uploads playlist found');
      return [];
    }

    const res = await youtube.playlistItems.list({
      part: ['snippet'],
      playlistId: uploadsPlaylistId,
      maxResults,
    });

    const videos = (res.data.items || []).map((item) => ({
      videoId: item.snippet?.resourceId?.videoId || '',
      title: item.snippet?.title || '',
      publishedAt: item.snippet?.publishedAt || '',
    }));

    log.success(`Found ${videos.length} existing videos`);
    return videos;
  } catch (error) {
    log.warn(`Failed to list videos: ${error}`);
    return [];
  }
}
