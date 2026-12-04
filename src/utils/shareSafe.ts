import { WrapProjectSchema, type Slide, type SummarySlide, type WrapProject } from '../schema/wrap.schema';
import type { Locale } from '../i18n/types';

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const URL_RE = /(?:https?:\/\/|www\.)\S+/gi;
const PHONE_RE = /(?:\+?\d[\d\s().-]{7,}\d)/g;
const CURRENCY_PREFIX_RE = /[$€£₺¥]\s?\d[\d.,]*(?:\s?[kKmMbB])?/g;
const CURRENCY_SUFFIX_RE = /\d[\d.,]*\s?(?:TL|TRY|USD|EUR|GBP)\b/gi;
const LONG_QUOTE_RE = /["“][^"”]{16,}["”]/g;

export function sanitizeTextForShare(text: string): string {
  return text
    .replace(EMAIL_RE, '***@***')
    .replace(URL_RE, '[link]')
    .replace(CURRENCY_PREFIX_RE, '•••')
    .replace(CURRENCY_SUFFIX_RE, '•••')
    .replace(PHONE_RE, '•••')
    .replace(LONG_QUOTE_RE, '[redacted]');
}

export function sanitizeSummarySlide(slide: SummarySlide, locale: Locale = 'tr'): SummarySlide {
  return {
    ...slide,
    title: sanitizeTextForShare(slide.title).slice(0, 160),
    handle: locale === 'tr' ? 'Gizli Özet' : 'Private Recap',
    stats: slide.stats.map((stat) => ({
      label: sanitizeTextForShare(stat.label).slice(0, 40),
      value: sanitizeTextForShare(stat.value).slice(0, 40),
    })),
    footerNote: slide.footerNote ? sanitizeTextForShare(slide.footerNote).slice(0, 120) : undefined,
  };
}

function sanitizeSlide(slide: Slide, locale: Locale): Slide {
  switch (slide.type) {
    case 'hero':
      return {
        ...slide,
        title: sanitizeTextForShare(slide.title).slice(0, 160),
        subtitle: sanitizeTextForShare(slide.subtitle).slice(0, 400),
      };
    case 'big-stat':
      return {
        ...slide,
        label: sanitizeTextForShare(slide.label).slice(0, 160),
        comparison: slide.comparison ? sanitizeTextForShare(slide.comparison).slice(0, 400) : undefined,
      };
    case 'comparison':
      return {
        ...slide,
        title: sanitizeTextForShare(slide.title).slice(0, 160),
        beforeValue: sanitizeTextForShare(slide.beforeValue).slice(0, 40),
        afterValue: sanitizeTextForShare(slide.afterValue).slice(0, 40),
        footnote: slide.footnote ? sanitizeTextForShare(slide.footnote).slice(0, 240) : undefined,
      };
    case 'top-list':
      return {
        ...slide,
        title: sanitizeTextForShare(slide.title).slice(0, 160),
        items: slide.items.map((item) => ({
          ...item,
          title: sanitizeTextForShare(item.title).slice(0, 80),
          metric: sanitizeTextForShare(item.metric).slice(0, 40),
          subtext: item.subtext ? sanitizeTextForShare(item.subtext).slice(0, 120) : undefined,
        })),
      };
    case 'persona':
      return {
        ...slide,
        title: sanitizeTextForShare(slide.title).slice(0, 160),
        description: sanitizeTextForShare(slide.description).slice(0, 400),
        traits: slide.traits.map((tr) => sanitizeTextForShare(tr).slice(0, 40)),
      };
    case 'heatmap':
      return {
        ...slide,
        title: sanitizeTextForShare(slide.title).slice(0, 120),
        subtitle: slide.subtitle ? sanitizeTextForShare(slide.subtitle).slice(0, 180) : undefined,
        footnote: slide.footnote ? sanitizeTextForShare(slide.footnote).slice(0, 140) : undefined,
      };
    case 'sparkline':
      return {
        ...slide,
        title: sanitizeTextForShare(slide.title).slice(0, 120),
        headlineValue: sanitizeTextForShare(slide.headlineValue).slice(0, 32),
      };
    case 'summary':
      return sanitizeSummarySlide(slide, locale);
    case 'quiz':
      return {
        ...slide,
        question: sanitizeTextForShare(slide.question).slice(0, 160),
        options: slide.options.map((opt) => sanitizeTextForShare(opt).slice(0, 60)),
        revealValue: sanitizeTextForShare(slide.revealValue).slice(0, 60),
        revealNote: slide.revealNote ? sanitizeTextForShare(slide.revealNote).slice(0, 200) : undefined,
      };
  }
}

export function sanitizeProjectForShare(project: WrapProject, locale: Locale = 'tr'): WrapProject {
  const sanitized: WrapProject = {
    ...project,
    title: sanitizeTextForShare(project.title).slice(0, 120),
    brandKit: undefined,
    slides: project.slides.map((slide) => sanitizeSlide(slide, locale)),
  };
  return WrapProjectSchema.parse(sanitized);
}
