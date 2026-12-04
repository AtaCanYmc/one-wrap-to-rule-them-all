import type { Locale } from './types';

export interface AiChatExtraCopy {
  heroWithDates: string;
  costSuffix: string;
  streakKicker: string;
  streakUnit: string;
  streakLabel: string;
  streakComparison: string;
  heatmapKicker: string;
  heatmapTitle: string;
  heatmapSubtitle: string;
  heatmapPeakLabel: string;
  heatmapLow: string;
  heatmapHigh: string;
  heatmapFootnote: string;
  monthlyKicker: string;
  monthlyTitle: string;
  monthlyUnit: string;
  monthlyPeakLabel: string;
  hourlyKicker: string;
  hourlyTitle: string;
  hourlyUnit: string;
  hourlyPeakLabel: string;
  modelsKicker: string;
  modelsTitle: string;
  modelShareSubtext: string;
  receiptsKicker: string;
  receiptsTitle: string;
  receiptLabels: {
    please: string;
    thanks: string;
    sorry: string;
    questions: string;
    pushback: string;
    allCaps: string;
    assistantAgree: string;
  };
  receiptSubtext: {
    please: string;
    thanks: string;
    sorry: string;
    questions: string;
    pushback: string;
    allCaps: string;
    assistantAgree: string;
  };
  summaryStreakLabel: string;
  summaryTopModelLabel: string;
  summaryCostLabel: string;
  unitDays: string;
}

const TR_EXTRA: AiChatExtraCopy = {
  heroWithDates: '{start} – {end} · {conversations} sohbet · {messages} mesaj',
  costSuffix: ' · Tahmini API ~{cost}',
  streakKicker: 'SOHBET SERİSİ',
  streakUnit: 'gün seri',
  streakLabel: 'Kesintisiz yapay zekâ kullanım serisi',
  streakComparison: 'Rekor gün: {peakDate} ({peakCount} mesaj)',
  heatmapKicker: 'HAFTALIK RİTİM',
  heatmapTitle: 'Gün ve Saat Yoğunluğu',
  heatmapSubtitle: 'Pazartesi–Pazar, 00:00–23:00 arası sohbet dağılımı',
  heatmapPeakLabel: 'Zirve: {day} {hour}:00 ({count} mesaj)',
  heatmapLow: 'Az',
  heatmapHigh: 'Çok',
  heatmapFootnote: 'Toplam {activeDays} aktif günde kullanıldı',
  monthlyKicker: 'ZAMAN ÇİZGİSİ',
  monthlyTitle: 'Aylık Mesaj Trendi',
  monthlyUnit: 'mesaj',
  monthlyPeakLabel: 'Zirve {month}: {count} mesaj',
  hourlyKicker: 'SAATLİK RİTİM',
  hourlyTitle: '24 Saatlik Yoğunluk',
  hourlyUnit: 'mesaj',
  hourlyPeakLabel: 'Zirve {hour}:00',
  modelsKicker: 'MODEL DAĞILIMI',
  modelsTitle: 'En Çok Kullanılan Modeller',
  modelShareSubtext: '%{pct} pay',
  receiptsKicker: 'MİKRO ALIŞKANLIKLAR',
  receiptsTitle: 'Sohbet Fişi',
  receiptLabels: {
    please: '"Lütfen" dedin',
    thanks: 'Teşekkür ettin',
    sorry: 'Özür diledin',
    questions: 'Soru sordun',
    pushback: 'İtiraz / düzeltme',
    allCaps: 'TAMAMEN BÜYÜK HARF',
    assistantAgree: '"Kesinlikle haklısın"',
  },
  receiptSubtext: {
    please: 'Kibarlık skoru',
    thanks: 'Minnettarlık',
    sorry: 'Yapay zekâya nezaket',
    questions: 'Merak katsayısı',
    pushback: 'Yönlendirme & eleştiri',
    allCaps: 'Yüksek sesli anlar',
    assistantAgree: 'Asistanın hak verme sayısı',
  },
  summaryStreakLabel: 'En Uzun Seri',
  summaryTopModelLabel: 'Top Model',
  summaryCostLabel: 'Tahmini API',
  unitDays: 'gün',
};

const EN_EXTRA: AiChatExtraCopy = {
  heroWithDates: '{start} – {end} · {conversations} chats · {messages} messages',
  costSuffix: ' · Est. API ~{cost}',
  streakKicker: 'ACTIVE STREAK',
  streakUnit: 'day streak',
  streakLabel: 'Longest consecutive-day AI run',
  streakComparison: 'Peak day: {peakDate} ({peakCount} messages)',
  heatmapKicker: 'WEEKLY RHYTHM',
  heatmapTitle: 'Day & Hour Intensity',
  heatmapSubtitle: 'Message density across Monday–Sunday, 00:00–23:00',
  heatmapPeakLabel: 'Peak: {day} {hour}:00 ({count} msgs)',
  heatmapLow: 'Low',
  heatmapHigh: 'High',
  heatmapFootnote: 'Active across {activeDays} days',
  monthlyKicker: 'TIMELINE',
  monthlyTitle: 'Monthly Activity Trend',
  monthlyUnit: 'messages',
  monthlyPeakLabel: 'Peak {month}: {count} msgs',
  hourlyKicker: 'HOURLY RHYTHM',
  hourlyTitle: '24-Hour Activity Density',
  hourlyUnit: 'messages',
  hourlyPeakLabel: 'Peak {hour}:00',
  modelsKicker: 'MODEL BREAKDOWN',
  modelsTitle: 'Most Used Models',
  modelShareSubtext: '{pct}% share',
  receiptsKicker: 'THE RECEIPTS',
  receiptsTitle: 'Micro-Habit Counters',
  receiptLabels: {
    please: 'Said "please"',
    thanks: 'Said "thank you"',
    sorry: 'Apologized',
    questions: 'Questions asked',
    pushback: 'Pushbacks',
    allCaps: 'ALL CAPS moments',
    assistantAgree: '"You\'re right" replies',
  },
  receiptSubtext: {
    please: 'Politeness meter',
    thanks: 'Gratitude count',
    sorry: 'Apologizing to an AI',
    questions: 'Curiosity index',
    pushback: 'Course corrections',
    allCaps: 'High-urgency prompts',
    assistantAgree: 'Assistant agreement count',
  },
  summaryStreakLabel: 'Best Streak',
  summaryTopModelLabel: 'Top Model',
  summaryCostLabel: 'Est. API Cost',
  unitDays: 'days',
};

export function getAiChatExtraCopy(locale: Locale): AiChatExtraCopy {
  return locale === 'tr' ? TR_EXTRA : EN_EXTRA;
}

export function formatAiTemplate(
  template: string,
  values: Record<string, string | number> = {}
): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => String(values[key] ?? ''));
}

export function formatAiShortDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatAiMonthLabel(year: number, monthIndex: number, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
    month: 'short',
    year: '2-digit',
  }).format(new Date(year, monthIndex, 1));
}

export function getAiWeekdayNames(locale: Locale): string[] {
  const fmt = new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-US', { weekday: 'long' });
  return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 1 + i)));
}
