/**
 * MS Learn MCP Server - Tool Implementations
 * Fetches content from MS Learn Catalog API and scrapes lesson pages
 */

import * as cheerio from 'cheerio';
import { AI103_EXAM_STRUCTURE } from '../../shared/types.js';
import { createLogger } from '../../shared/logger.js';

const log = createLogger('MSLearn');
const CATALOG_API = 'https://learn.microsoft.com/api/catalog/';
const LEARN_BASE = 'https://learn.microsoft.com/en-us';

interface CatalogModule {
  uid: string;
  title: string;
  url: string;
  duration_in_minutes: number;
  summary: string;
  levels: string[];
  products: string[];
  units: string[];
}

interface CatalogResponse {
  modules: CatalogModule[];
  learningPaths: Array<{
    uid: string;
    title: string;
    url: string;
    modules: string[];
  }>;
  certifications: Array<{
    uid: string;
    title: string;
    url: string;
    exams: string[];
  }>;
}

/**
 * List certifications from the MS Learn Catalog API
 */
export async function listCertifications(filter?: string): Promise<unknown[]> {
  log.info('Fetching certifications from MS Learn Catalog API...');

  try {
    const response = await fetch(`${CATALOG_API}?type=certifications`);
    if (!response.ok) throw new Error(`API returned ${response.status}`);

    const data = (await response.json()) as CatalogResponse;
    let certs = data.certifications || [];

    if (filter) {
      const lowerFilter = filter.toLowerCase();
      certs = certs.filter(
        (c) =>
          c.title.toLowerCase().includes(lowerFilter) ||
          c.uid.toLowerCase().includes(lowerFilter)
      );
    }

    return certs.map((c) => ({
      uid: c.uid,
      title: c.title,
      url: c.url,
      exams: c.exams,
    }));
  } catch (error) {
    log.warn('Catalog API failed, returning hardcoded AI-103 structure');
    return [
      {
        uid: 'certification.azure-ai-apps-and-agents-developer-associate',
        title: 'Microsoft Certified: Azure AI Apps and Agents Developer Associate',
        examId: 'AI-103',
        url: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-apps-and-agents-developer-associate/',
      },
    ];
  }
}

/**
 * Get the full exam topic structure
 */
export async function getExamTopics(examId: string): Promise<unknown> {
  log.info(`Getting exam topics for ${examId}`);

  if (examId.toUpperCase() === 'AI-103') {
    return {
      examId: 'AI-103',
      title: 'Developing AI Apps and Agents on Azure',
      certification: 'Azure AI Apps and Agents Developer Associate',
      totalTopics: AI103_EXAM_STRUCTURE.length,
      topics: AI103_EXAM_STRUCTURE,
    };
  }

  // For other exams, try to fetch from the study guide page
  try {
    const url = `https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ai-103`;
    const response = await fetch(url);
    const html = await response.text();
    const $ = cheerio.load(html);

    const topics: unknown[] = [];
    $('h4').each((_i, el) => {
      const title = $(el).text().trim();
      if (title && !title.startsWith('Note')) {
        const skills: string[] = [];
        $(el)
          .nextUntil('h4', 'ul li')
          .each((_j, li) => {
            skills.push($(li).text().trim());
          });
        topics.push({ title, skills });
      }
    });

    return { examId, topics };
  } catch {
    log.warn(`Could not fetch study guide for ${examId}`);
    return { examId, error: 'Exam not found. Only AI-103 is supported with full structure.' };
  }
}

/**
 * Get module content from MS Learn
 */
export async function getModuleContent(moduleUrl: string): Promise<unknown> {
  log.info(`Fetching module: ${moduleUrl}`);

  try {
    const response = await fetch(moduleUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const html = await response.text();
    const $ = cheerio.load(html);

    const title = $('h1').first().text().trim();
    const summary = $('meta[name="description"]').attr('content') || '';

    const units: unknown[] = [];
    $('a[href*="/training/modules/"]').each((_i, el) => {
      const unitTitle = $(el).text().trim();
      const unitUrl = $(el).attr('href');
      if (unitTitle && unitUrl && !unitTitle.includes('Module') && unitTitle.length > 5) {
        units.push({
          title: unitTitle,
          url: unitUrl.startsWith('http') ? unitUrl : `${LEARN_BASE}${unitUrl}`,
        });
      }
    });

    return { title, summary, url: moduleUrl, units };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    log.error(`Failed to fetch module: ${message}`);
    return { url: moduleUrl, error: message };
  }
}

/**
 * Extract full content from a MS Learn unit page
 */
export async function getUnitContent(unitUrl: string): Promise<unknown> {
  log.info(`Extracting unit content: ${unitUrl}`);

  try {
    const response = await fetch(unitUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const html = await response.text();
    const $ = cheerio.load(html);

    const title = $('h1').first().text().trim();

    // Extract main content
    const contentEl = $('#unit-inner-section, .content, main article');
    const content = contentEl.text().trim().substring(0, 5000); // Cap at 5000 chars

    // Extract code examples
    const codeExamples: unknown[] = [];
    $('pre code, .code-block').each((_i, el) => {
      const code = $(el).text().trim();
      const langClass = $(el).attr('class') || '';
      const language = langClass.match(/language-(\w+)/)?.[1] || 'python';

      if (code.length > 10) {
        codeExamples.push({
          language,
          code: code.substring(0, 2000),
          description: $(el).parent().prev('p').text().trim().substring(0, 200),
        });
      }
    });

    // Extract key concepts (headings)
    const keyConcepts: string[] = [];
    $('h2, h3').each((_i, el) => {
      const text = $(el).text().trim();
      if (text && text.length > 3 && text.length < 100) {
        keyConcepts.push(text);
      }
    });

    // Extract important notes
    const notes: string[] = [];
    $('.alert, .note, blockquote').each((_i, el) => {
      const text = $(el).text().trim();
      if (text && text.length > 10) {
        notes.push(text.substring(0, 500));
      }
    });

    return {
      title,
      url: unitUrl,
      content,
      codeExamples,
      keyConcepts,
      notes,
      wordCount: content.split(/\s+/).length,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    log.error(`Failed to extract unit content: ${message}`);
    return { url: unitUrl, error: message };
  }
}

/**
 * Search Microsoft Learn for content related to a topic
 */
export async function searchLearnContent(query: string, maxResults = 10): Promise<unknown[]> {
  log.info(`Searching MS Learn for: "${query}"`);

  try {
    // Use the catalog API to search modules
    const response = await fetch(`${CATALOG_API}?type=modules`);
    if (!response.ok) throw new Error(`API returned ${response.status}`);

    const data = (await response.json()) as CatalogResponse;
    const queryLower = query.toLowerCase();

    const results = (data.modules || [])
      .filter(
        (m) =>
          m.title.toLowerCase().includes(queryLower) ||
          (m.summary && m.summary.toLowerCase().includes(queryLower)) ||
          (m.products && m.products.some((p) => p.toLowerCase().includes(queryLower)))
      )
      .slice(0, maxResults)
      .map((m) => ({
        uid: m.uid,
        title: m.title,
        url: m.url,
        duration: m.duration_in_minutes,
        summary: m.summary,
        levels: m.levels,
        unitCount: m.units?.length || 0,
      }));

    log.success(`Found ${results.length} results for "${query}"`);
    return results;
  } catch (error) {
    log.warn('Search via Catalog API failed, using fallback');
    return [
      {
        title: `Results for "${query}"`,
        url: `https://learn.microsoft.com/en-us/search/?terms=${encodeURIComponent(query)}`,
        note: 'Catalog API unavailable. Use this URL to search manually.',
      },
    ];
  }
}
