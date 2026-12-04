import { WrapProjectSchema, type ThemeId, type WrapProject } from '../schema/wrap.schema';
import type { Locale } from '../i18n/types';

interface DevtoArticle {
  id: number;
  title: string;
  published_at: string;
  positive_reactions_count: number;
  comments_count: number;
  reading_time_minutes: number;
  tag_list?: string[];
  user?: {
    name?: string;
    username?: string;
  };
}

const USERNAME_RE = /^[a-z0-9_]{1,40}$/i;

export async function fetchDevtoWrap(
  rawUsername: string,
  themeId: ThemeId = 'editorial-noir',
  locale: Locale = 'tr'
): Promise<WrapProject> {
  const username = rawUsername.trim().replace(/^@/, '');
  if (!USERNAME_RE.test(username)) {
    throw new Error(
      locale === 'tr'
        ? 'Geçerli bir Dev.to kullanıcı adı girin.'
        : 'Please enter a valid Dev.to username.'
    );
  }

  const response = await fetch(
    `https://dev.to/api/articles?username=${encodeURIComponent(username)}&per_page=100`,
    { signal: AbortSignal.timeout(10_000) }
  );
  if (!response.ok) {
    throw new Error(
      locale === 'tr'
        ? `Dev.to API hatası (${response.status}).`
        : `Dev.to API error (${response.status}).`
    );
  }

  const articles = (await response.json()) as DevtoArticle[];
  if (!Array.isArray(articles) || articles.length === 0) {
    throw new Error(
      locale === 'tr'
        ? `@${username} için yayınlanmış Dev.to yazısı bulunamadı.`
        : `No published Dev.to articles found for @${username}.`
    );
  }

  const isTr = locale === 'tr';
  const year = new Date().getFullYear();
  const totalReactions = articles.reduce((sum, a) => sum + (a.positive_reactions_count || 0), 0);
  const totalComments = articles.reduce((sum, a) => sum + (a.comments_count || 0), 0);
  const totalMinutes = articles.reduce((sum, a) => sum + (a.reading_time_minutes || 0), 0);

  const tagCounts = new Map<string, number>();
  for (const article of articles) {
    for (const tag of article.tag_list ?? []) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const topTag = [...tagCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'dev';

  const topArticles = [...articles]
    .sort((a, b) => b.positive_reactions_count - a.positive_reactions_count)
    .slice(0, 5);

  const displayName = articles[0]?.user?.name || `@${username}`;

  return WrapProjectSchema.parse({
    id: `devto-${username.toLowerCase()}`,
    title: isTr ? `${displayName} · Dev.to Özeti` : `${displayName} · Dev.to Wrap`,
    themeId,
    slides: [
      {
        id: 'devto-hero',
        type: 'hero',
        durationMs: 5000,
        kicker: 'DEV.TO WRAPPED',
        badge: `${year}`,
        title: isTr
          ? `${articles.length} yazı, ${totalReactions.toLocaleString(locale)} reaksiyon.`
          : `${articles.length} articles, ${totalReactions.toLocaleString(locale)} reactions.`,
        subtitle: isTr
          ? `@${username} için toplam ${totalMinutes} dakikalık okuma üretildi.`
          : `${totalMinutes} minutes of technical reading published by @${username}.`,
      },
      {
        id: 'devto-stat',
        type: 'big-stat',
        durationMs: 5500,
        kicker: isTr ? 'ETKİLEŞİM' : 'REACTIONS',
        value: totalReactions,
        unit: isTr ? 'reaksiyon' : 'reactions',
        label: isTr ? 'Toplam alınan pozitif reaksiyon' : 'Total positive reactions received',
        comparison: isTr
          ? `${totalComments.toLocaleString(locale)} yorum ile topluluk tartışması.`
          : `${totalComments.toLocaleString(locale)} comments sparked across posts.`,
      },
      {
        id: 'devto-list',
        type: 'top-list',
        durationMs: 6500,
        kicker: isTr ? 'EN ÇOK OKUNANLAR' : 'TOP ARTICLES',
        title: isTr ? 'En Çok Reaksiyon Alan Yazılar' : 'Most-Reacted Articles',
        items: topArticles.map((article, idx) => ({
          rank: idx + 1,
          title: article.title.slice(0, 72),
          metric: `${article.positive_reactions_count} ♥`,
          subtext: `${article.reading_time_minutes} min · ${article.comments_count} ${isTr ? 'yorum' : 'comments'}`,
        })),
      },
      {
        id: 'devto-persona',
        type: 'persona',
        durationMs: 6000,
        kicker: isTr ? 'YAZAR ARKETİPİ' : 'WRITER ARCHETYPE',
        archetype: `#${topTag.toUpperCase()}`,
        title: isTr ? 'Topluluk Yazarı' : 'Community Author',
        description: isTr
          ? `Yazılarının merkezinde #${topTag} etiketi yer aldı.`
          : `Your writing centered around #${topTag}.`,
        traits: [
          `${articles.length} ${isTr ? 'Yazı' : 'Posts'}`,
          `${totalMinutes} dk`,
          `#${topTag}`,
          `${totalComments} ${isTr ? 'Yorum' : 'Comments'}`,
        ],
      },
      {
        id: 'devto-summary',
        type: 'summary',
        durationMs: 8000,
        kicker: isTr ? 'ÖZET KARTI' : 'SUMMARY CARD',
        title: isTr ? 'Dev.to Yazar Karnesi' : 'Dev.to Author Recap',
        handle: `@${username}`,
        stats: [
          { label: isTr ? 'Yazı' : 'Articles', value: String(articles.length) },
          { label: isTr ? 'Reaksiyon' : 'Reactions', value: totalReactions.toLocaleString(locale) },
          { label: isTr ? 'Yorum' : 'Comments', value: totalComments.toLocaleString(locale) },
          { label: isTr ? 'Ana Etiket' : 'Top Tag', value: `#${topTag}` },
        ],
        footerNote: 'onewrap.app',
      },
    ],
  });
}
