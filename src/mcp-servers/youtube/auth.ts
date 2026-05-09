/**
 * YouTube OAuth2 Authentication Helper
 * Handles the OAuth2 flow for YouTube Data API v3
 */

import { google } from 'googleapis';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as http from 'http';
import { createLogger } from '../../shared/logger.js';

const log = createLogger('YouTubeAuth');
const TOKEN_PATH = path.resolve('youtube_tokens.json');

/**
 * Get an authenticated OAuth2 client for YouTube API
 */
export async function getAuthClient() {
  const clientId = process.env.YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
  const redirectUri = process.env.YOUTUBE_REDIRECT_URI || 'http://localhost:3000/oauth2callback';

  if (!clientId || !clientSecret) {
    throw new Error(
      'YouTube API credentials not configured.\n' +
      'Set YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET in .env\n' +
      'See: https://console.cloud.google.com/apis/credentials'
    );
  }

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);

  // Try to load existing tokens
  try {
    const tokenData = await fs.readFile(TOKEN_PATH, 'utf-8');
    const tokens = JSON.parse(tokenData);
    oauth2Client.setCredentials(tokens);

    // Check if token is expired and refresh if needed
    if (tokens.expiry_date && tokens.expiry_date < Date.now()) {
      log.info('Token expired, refreshing...');
      const { credentials } = await oauth2Client.refreshAccessToken();
      oauth2Client.setCredentials(credentials);
      await saveTokens(credentials);
    }

    log.success('YouTube authenticated (using saved tokens)');
    return oauth2Client;
  } catch {
    // No saved tokens, need to authenticate
    log.info('No saved tokens found. Starting OAuth2 flow...');
    return await authenticateInteractive(oauth2Client);
  }
}

/**
 * Run interactive OAuth2 flow with local HTTP server
 */
async function authenticateInteractive(oauth2Client: ReturnType<typeof google.auth.OAuth2.prototype.constructor>) {
  const SCOPES = [
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/youtube',
    'https://www.googleapis.com/auth/youtube.force-ssl',
  ];

  const authUrl = (oauth2Client as any).generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
  });

  log.banner('YouTube OAuth2 Authentication');
  console.log('\n🔗 Open this URL in your browser to authenticate:\n');
  console.log(`   ${authUrl}\n`);

  // Start local server to catch the callback
  return new Promise<any>((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const url = new URL(req.url!, `http://localhost:3000`);
        const code = url.searchParams.get('code');

        if (code) {
          const { tokens } = await (oauth2Client as any).getToken(code);
          (oauth2Client as any).setCredentials(tokens);
          await saveTokens(tokens);

          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(`
            <html>
              <body style="font-family: Inter, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; background: #0f172a; color: white;">
                <div style="text-align: center;">
                  <h1>🧠 NeuralNoob</h1>
                  <h2 style="color: #38bdf8;">✅ YouTube Authenticated!</h2>
                  <p>You can close this window and return to the terminal.</p>
                </div>
              </body>
            </html>
          `);

          server.close();
          log.success('YouTube authenticated successfully!');
          resolve(oauth2Client);
        } else {
          res.writeHead(400);
          res.end('Missing authorization code');
        }
      } catch (error) {
        res.writeHead(500);
        res.end('Authentication failed');
        reject(error);
      }
    });

    server.listen(3000, () => {
      log.info('Waiting for OAuth2 callback on http://localhost:3000...');

      // Try to open browser automatically
      import('open').then((open) => {
        open.default(authUrl).catch(() => {
          log.info('Could not open browser automatically. Please open the URL manually.');
        });
      });
    });

    // Timeout after 5 minutes
    setTimeout(() => {
      server.close();
      reject(new Error('OAuth2 authentication timed out (5 minutes)'));
    }, 300000);
  });
}

/**
 * Save tokens to disk for reuse
 */
async function saveTokens(tokens: unknown): Promise<void> {
  await fs.writeFile(TOKEN_PATH, JSON.stringify(tokens, null, 2));
  log.info(`Tokens saved to ${TOKEN_PATH}`);
}
