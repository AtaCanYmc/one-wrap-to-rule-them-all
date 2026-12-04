import { WrapProjectSchema, type ThemeId, type WrapProject } from '../schema/wrap.schema';
import type { Locale } from '../i18n/types';

export interface MediumPostSummary {
  title: string;
  wordCount: number;
  readMinutes: number;
  publishedAt?: string;
}

function stripHtml(html: string): string {
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
  }
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function parseMediumHtmlPost(html: string, fallbackTitle = 'Untitled'): MediumPostSummary {
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const rawTitle = stripHtml(h1Match?.[1] || titleMatch?.[1] || fallbackTitle);
  const title = (rawTitle || fallbackTitle).slice(0, 80);

  const timeMatch = html.match(/<time[^>]*datetime=["']([^"']+)["']/i);
  const bodyMatch = html.match(/<section[^>]*data-field=["']body["'][^>]*>([\s\S]*?)<\/section>/i);
  const text = stripHtml(bodyMatch?.[1] || html);
  const wordCount = text ? text.split(/\s+/).filter(Boolean).length : 0;
  const readMinutes = Math.max(1, Math.round(wordCount / 220));

  return {
    title,
    wordCount,
    readMinutes,
    publishedAt: timeMatch?.[1],
  };
}

export function buildMediumWrapFromPosts(
  posts: MediumPostSummary[],
  themeId: ThemeId = 'editorial-noir',
  locale: Locale = 'tr'
): WrapProject {
  const isTr = locale === 'tr';
  if (posts.length === 0) {
    throw new Error(
      isTr
        ? 'Medium export dosyalarından yazı ayrıştırılamadı.'
        : 'Could not parse any posts from the Medium export files.'
    );
  }

  const totalWords = posts.reduce((sum, p) => sum + p.wordCount, 0);
  const totalMinutes = posts.reduce((sum, p) => sum + p.readMinutes, 0);
  const topPosts = [...posts].sort((a, b) => b.wordCount - a.wordCount).slice(0, 5);
  const avgWords = Math.round(totalWords / posts.length);

  return WrapProjectSchema.parse({
    id: `medium-export-${posts.length}`,
    title: isTr ? 'Medium Yazarlık Özeti' : 'Medium Writing Wrap',
    themeId,
    slides: [
      {
        id: 'medium-hero',
        type: 'hero',
        durationMs: 5000,
        kicker: 'MEDIUM WRAPPED',
        badge: `${posts.length} ${isTr ? 'YAZI' : 'POSTS'}`,
        title: isTr
          ? `${totalWords.toLocaleString(locale)} kelime, ${posts.length} hikaye.`
          : `${totalWords.toLocaleString(locale)} words across ${posts.length} stories.`,
        subtitle: isTr
          ? `Toplam ${totalMinutes} dakikalık okuma arşivi.`
          : `${totalMinutes} minutes of long-form reading archived.`,
      },
      {
        id: 'medium-stat',
        type: 'big-stat',
        durationMs: 5500,
        kicker: isTr ? 'ÜRETİM' : 'WORD COUNT',
        value: totalWords,
        unit: isTr ? 'kelime' : 'words',
        label: isTr ? 'Yayınlanan toplam kelime sayısı' : 'Total words published',
        comparison: isTr
          ? `Yazı başına ortalama ${avgWords.toLocaleString(locale)} kelime.`
          : `Average ${avgWords.toLocaleString(locale)} words per story.`,
      },
      {
        id: 'medium-list',
        type: 'top-list',
        durationMs: 6500,
        kicker: isTr ? 'EN UZUN YAZILAR' : 'LONGEST READS',
        title: isTr ? 'En Kapsamlı Yazılar' : 'Most In-Depth Stories',
        items: topPosts.map((post, idx) => ({
          rank: idx + 1,
          title: post.title.slice(0, 72),
          metric: `${post.readMinutes} min`,
          subtext: `${post.wordCount.toLocaleString(locale)} ${isTr ? 'kelime' : 'words'}`,
        })),
      },
      {
        id: 'medium-persona',
        type: 'persona',
        durationMs: 6000,
        kicker: isTr ? 'YAZAR ARKETİPİ' : 'WRITER ARCHETYPE',
        archetype: avgWords >= 1000 ? (isTr ? 'DERİN ANALİZ' : 'DEEP DIVER') : isTr ? 'ÖZ ANLATICI' : 'ESSAYIST',
        title: isTr ? 'Uzun Form Yazar' : 'Long-Form Storyteller',
        description: isTr
          ? `Ortalama ${avgWords.toLocaleString(locale)} kelimelik yazılarla okuru derinliğe çektin.`
          : `You averaged ${avgWords.toLocaleString(locale)} words per story.`,
        traits: [
          `${posts.length} ${isTr ? 'Yazı' : 'Stories'}`,
          `${totalMinutes} min`,
          `${avgWords} avg`,
          'Medium',
        ],
      },
      {
        id: 'medium-summary',
        type: 'summary',
        durationMs: 8000,
        kicker: isTr ? 'ÖZET KARTI' : 'SUMMARY CARD',
        title: isTr ? 'Medium Yazar Karnesi' : 'Medium Author Recap',
        handle: 'Medium Export',
        stats: [
          { label: isTr ? 'Yazı' : 'Stories', value: String(posts.length) },
          { label: isTr ? 'Kelime' : 'Words', value: totalWords.toLocaleString(locale) },
          { label: isTr ? 'Okuma' : 'Read Time', value: `${totalMinutes} min` },
          { label: isTr ? 'Ortalama' : 'Avg Length', value: `${avgWords} w` },
        ],
        footerNote: 'onewrap.app',
      },
    ],
  });
}

export async function parseMediumExportFiles(
  files: FileList | File[],
  themeId: ThemeId = 'editorial-noir',
  locale: Locale = 'tr'
): Promise<WrapProject> {
  const list = Array.from(files).filter((f) => /\.html?$/i.test(f.name));
  const posts: MediumPostSummary[] = [];
  for (const file of list.slice(0, 200)) {
    const html = await file.text();
    posts.push(parseMediumHtmlPost(html, file.name.replace(/\.html?$/i, '')));
  }
  return buildMediumWrapFromPosts(posts, themeId, locale);
}
