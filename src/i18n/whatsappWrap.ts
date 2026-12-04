import type { Locale } from './types';

export interface WhatsAppWrapCopy {
  fallbackTitle: string;
  noValidMessages: string;
  heroKicker: string;
  heroSubtitleWithDates: string;
  heroSubtitleNoDates: string;
  trafficKicker: string;
  trafficUnit: string;
  trafficLabel: string;
  trafficComparison: string;
  trafficMediaSuffix: string;
  participantsKicker: string;
  duelTitle: string;
  duelDelta: string;
  duelFootnote: string;
  duelFootnoteWithStarter: string;
  topSendersTitle: string;
  topSenderSubtext: string;
  streakKicker: string;
  streakUnit: string;
  streakLabel: string;
  streakComparison: string;
  streakReplySuffix: string;
  heatmapKicker: string;
  heatmapTitle: string;
  heatmapSubtitle: string;
  heatmapPeakLabel: string;
  heatmapLow: string;
  heatmapHigh: string;
  heatmapFootnote: string;
  dayNightKicker: string;
  dayNightTitle: string;
  dayLabel: string;
  nightLabel: string;
  dayNightDelta: string;
  weekdayWeekendKicker: string;
  weekdayWeekendTitle: string;
  weekdayLabel: string;
  weekendLabel: string;
  weekdayWeekendFootnote: string;
  monthlyKicker: string;
  monthlyTitle: string;
  monthlyUnit: string;
  monthlyPeakLabel: string;
  hourlyKicker: string;
  hourlyTitle: string;
  hourlyUnit: string;
  hourlyPeakLabel: string;
  emojiKicker: string;
  emojiTitle: string;
  emojiSubtext: string;
  wordsKicker: string;
  wordsTitle: string;
  wordsSubtext: string;
  personaKicker: string;
  archetypes: {
    nightOwls: { archetype: string; title: string; description: string };
    novelists: { archetype: string; title: string; description: string };
    rapidFire: { archetype: string; title: string; description: string };
    weekendCrew: { archetype: string; title: string; description: string };
    dailyRitual: { archetype: string; title: string; description: string };
    livelyGroup: { archetype: string; title: string; description: string };
    balanced: { archetype: string; title: string; description: string };
  };
  traitMessagesPerDay: string;
  traitPeakHour: string;
  traitWordsPerMsg: string;
  traitMedianReply: string;
  traitStreak: string;
  traitMedia: string;
  summaryKicker: string;
  summaryFallbackHandle: string;
  summaryMessages: string;
  summaryStreak: string;
  summaryActiveDays: string;
  summaryPeakHour: string;
  summaryTopSender: string;
  summaryTopEmoji: string;
  summaryTopWord: string;
  summaryMedianReply: string;
  summaryWords: string;
  summaryFooter: string;
  unitDays: string;
  unitSec: string;
  unitMin: string;
  unitHour: string;
}

const TR_COPY: WhatsAppWrapCopy = {
  fallbackTitle: 'WhatsApp Sohbet Özeti',
  noValidMessages: 'Geçerli WhatsApp sohbet satırı bulunamadı.',
  heroKicker: 'SOHBET ANALİZİ',
  heroSubtitleWithDates: '{start} – {end} · {participants} katılımcı · Yerel analiz',
  heroSubtitleNoDates: '{participants} katılımcının sohbet geçmişi yerel olarak çözümlendi.',
  trafficKicker: 'MESAJ TRAFİĞİ',
  trafficUnit: 'mesaj',
  trafficLabel: 'Sohbetteki toplam mesaj sayısı',
  trafficComparison: 'Aktif gün başı {perDay} mesaj · {words} kelime{media}',
  trafficMediaSuffix: ' · {count} medya',
  participantsKicker: 'SOHBET DENGESİ',
  duelTitle: 'Sohbeti Kim Taşıdı?',
  duelDelta: '%{pct} pay',
  duelFootnote: 'Ort. {w1} vs {w2} kelime/mesaj',
  duelFootnoteWithStarter: 'Ort. {w1} vs {w2} kelime/msj · %{starterPct} başlatan: {starter}',
  topSendersTitle: 'En Aktif Katılımcılar',
  topSenderSubtext: '%{pct} pay · ort. {avgWords} kelime/mesaj',
  streakKicker: 'SOHBET SERİSİ',
  streakUnit: 'gün seri',
  streakLabel: 'Kesintisiz mesajlaşılan en uzun dönem',
  streakComparison: 'Rekor gün: {peakDate} ({peakCount} mesaj){reply}',
  streakReplySuffix: ' · Ortanca yanıt {reply}',
  heatmapKicker: 'HAFTALIK RİTİM',
  heatmapTitle: 'Gün ve Saat Yoğunluğu',
  heatmapSubtitle: 'Pazartesi–Pazar, 00:00–23:00 arası mesaj dağılımı',
  heatmapPeakLabel: 'Zirve: {day} {hour}:00 ({count} mesaj)',
  heatmapLow: 'Az',
  heatmapHigh: 'Çok',
  heatmapFootnote: 'Toplam {activeDays} aktif günde mesajlaşıldı',
  dayNightKicker: 'AKTİF SAATLER',
  dayNightTitle: 'Gündüz vs Gece Mesajları',
  dayLabel: 'Gündüz (06-18)',
  nightLabel: 'Gece (18-06)',
  dayNightDelta: '{hour}:00 Zirve',
  weekdayWeekendKicker: 'HAFTA DENGESİ',
  weekdayWeekendTitle: 'Hafta İçi vs Hafta Sonu',
  weekdayLabel: 'Hafta İçi',
  weekendLabel: 'Hafta Sonu',
  weekdayWeekendFootnote: 'En yoğun gün: {busiestDay} ({count} mesaj)',
  monthlyKicker: 'ZAMAN ÇİZGİSİ',
  monthlyTitle: 'Aylık Mesaj Trendi',
  monthlyUnit: 'mesaj',
  monthlyPeakLabel: 'Zirve {month}: {count} mesaj',
  hourlyKicker: 'SAATLİK RİTİM',
  hourlyTitle: '24 Saatlik Mesaj Yoğunluğu',
  hourlyUnit: 'mesaj',
  hourlyPeakLabel: 'Zirve {hour}:00',
  emojiKicker: 'DUYGU İZLERİ',
  emojiTitle: 'En Çok Kullanılan Emojiler',
  emojiSubtext: 'En sık kullanan: {sender} ({count}x)',
  wordsKicker: 'KELİME BULUTU',
  wordsTitle: 'En Çok Kullanılan Kelimeler',
  wordsSubtext: 'En sık kullanan: {sender} ({count}x)',
  personaKicker: 'SOHBET ARKETİPİ',
  archetypes: {
    nightOwls: {
      archetype: 'GECE KUŞLARI',
      title: 'Gece Yarısı Mesaisi',
      description: 'Asıl muhabbet güneş battıktan sonra başlıyor; sohbetin ağırlığı gece saatlerinde.',
    },
    novelists: {
      archetype: 'ROMAN YAZARLARI',
      title: 'Uzun Paragraflar Kulübü',
      description: 'Tek kelimelik yanıtlar size göre değil; her mesajda detaylı anlatım var.',
    },
    rapidFire: {
      archetype: 'HIZLI ATIŞMACILAR',
      title: 'Anında Yanıt Hattı',
      description: 'Bildirim düşer düşmez yanıt geliyor; sohbet kesintisiz bir akışta ilerliyor.',
    },
    weekendCrew: {
      archetype: 'HAFTA SONU EKİBİ',
      title: 'Cumartesi–Pazar Zirvesi',
      description: 'Hafta içi iş güç arasında biriken her şey hafta sonu bu sohbette konuşuluyor.',
    },
    dailyRitual: {
      archetype: 'GÜNLÜK RİTÜEL',
      title: 'Kesintisiz Bağlantı',
      description: 'Günler geçse de sohbet hiç soğumuyor; uzun seriler günlük alışkanlığa dönüşmüş.',
    },
    livelyGroup: {
      archetype: 'KALABALIK MECLİS',
      title: 'Çok Sesli Meydan',
      description: 'Farklı katılımcıların ritmiyle sürekli canlı kalan tempolu bir grup sohbeti.',
    },
    balanced: {
      archetype: 'DENGELİ SOHBET',
      title: 'Ölçülü ve Akıcı',
      description: 'Gündüzden geceye dengeli dağılan, kendi doğal ritmini bulmuş bir sohbet.',
    },
  },
  traitMessagesPerDay: '{perDay} mesaj/gün',
  traitPeakHour: 'Zirve {hour}:00',
  traitWordsPerMsg: '{avgWords} kelime/mesaj',
  traitMedianReply: 'Yanıt {reply}',
  traitStreak: '{streak} gün seri',
  traitMedia: '{count} medya',
  summaryKicker: 'SOHBET KARNESİ',
  summaryFallbackHandle: 'Sohbet',
  summaryMessages: 'Mesaj',
  summaryStreak: 'En Uzun Seri',
  summaryActiveDays: 'Aktif Gün',
  summaryPeakHour: 'Zirve Saat',
  summaryTopSender: 'En Çok Yazan',
  summaryTopEmoji: 'Top Emoji',
  summaryTopWord: 'Top Kelime',
  summaryMedianReply: 'Ortanca Yanıt',
  summaryWords: 'Toplam Kelime',
  summaryFooter: 'Veriler tarayıcıdan dışarı çıkmadı',
  unitDays: 'gün',
  unitSec: 'sn',
  unitMin: 'dk',
  unitHour: 'sa',
};

const EN_COPY: WhatsAppWrapCopy = {
  fallbackTitle: 'WhatsApp Chat Recap',
  noValidMessages: 'No valid WhatsApp chat lines were found.',
  heroKicker: 'CHAT ANALYSIS',
  heroSubtitleWithDates: '{start} – {end} · {participants} participants · Local only',
  heroSubtitleNoDates: 'Chat history of {participants} participants parsed locally.',
  trafficKicker: 'MESSAGE TRAFFIC',
  trafficUnit: 'messages',
  trafficLabel: 'Total messages in this chat',
  trafficComparison: '{perDay} msgs/active day · {words} words{media}',
  trafficMediaSuffix: ' · {count} media',
  participantsKicker: 'CHAT BALANCE',
  duelTitle: 'Who Carried the Chat?',
  duelDelta: '{pct}% share',
  duelFootnote: 'Avg {w1} vs {w2} words/msg',
  duelFootnoteWithStarter: 'Avg {w1} vs {w2} w/msg · {starterPct}% started by {starter}',
  topSendersTitle: 'Most Active Participants',
  topSenderSubtext: '{pct}% share · avg {avgWords} words/msg',
  streakKicker: 'CHAT STREAK',
  streakUnit: 'day streak',
  streakLabel: 'Longest consecutive active-day run',
  streakComparison: 'Peak day: {peakDate} ({peakCount} msgs){reply}',
  streakReplySuffix: ' · Median reply {reply}',
  heatmapKicker: 'WEEKLY RHYTHM',
  heatmapTitle: 'Day & Hour Intensity',
  heatmapSubtitle: 'Message density across Monday–Sunday, 00:00–23:00',
  heatmapPeakLabel: 'Peak: {day} {hour}:00 ({count} msgs)',
  heatmapLow: 'Low',
  heatmapHigh: 'High',
  heatmapFootnote: 'Active across {activeDays} days',
  dayNightKicker: 'ACTIVE HOURS',
  dayNightTitle: 'Daytime vs Nighttime',
  dayLabel: 'Day (06-18)',
  nightLabel: 'Night (18-06)',
  dayNightDelta: '{hour}:00 Peak',
  weekdayWeekendKicker: 'WEEKLY SPLIT',
  weekdayWeekendTitle: 'Weekdays vs Weekends',
  weekdayLabel: 'Weekdays',
  weekendLabel: 'Weekends',
  weekdayWeekendFootnote: 'Busiest day: {busiestDay} ({count} msgs)',
  monthlyKicker: 'TIMELINE',
  monthlyTitle: 'Monthly Message Trend',
  monthlyUnit: 'messages',
  monthlyPeakLabel: 'Peak {month}: {count} msgs',
  hourlyKicker: 'HOURLY RHYTHM',
  hourlyTitle: '24-Hour Activity Density',
  hourlyUnit: 'messages',
  hourlyPeakLabel: 'Peak {hour}:00',
  emojiKicker: 'EXPRESSIONS',
  emojiTitle: 'Top Used Emojis',
  emojiSubtext: 'Top user: {sender} ({count}x)',
  wordsKicker: 'WORD CLOUD',
  wordsTitle: 'Most Used Words',
  wordsSubtext: 'Top user: {sender} ({count}x)',
  personaKicker: 'CHAT ARCHETYPE',
  archetypes: {
    nightOwls: {
      archetype: 'NIGHT OWLS',
      title: 'After-Hours Regulars',
      description: 'The real conversation starts after sunset, with most activity peaking late at night.',
    },
    novelists: {
      archetype: 'NOVELISTS',
      title: 'Long-Form Storytellers',
      description: 'One-word replies are rare here; messages tend to carry full thoughts and detail.',
    },
    rapidFire: {
      archetype: 'RAPID FIRE',
      title: 'Instant Reply Thread',
      description: 'Responses land within minutes, keeping the conversation moving in real time.',
    },
    weekendCrew: {
      archetype: 'WEEKEND CREW',
      title: 'Saturday–Sunday Surge',
      description: 'Everything saved up during the week comes alive over the weekend.',
    },
    dailyRitual: {
      archetype: 'DAILY RITUAL',
      title: 'Always-On Connection',
      description: 'Long active streaks show this chat is part of the daily routine.',
    },
    livelyGroup: {
      archetype: 'LIVELY GROUP',
      title: 'Multi-Voice Square',
      description: 'Multiple active participants keep the energy high across the week.',
    },
    balanced: {
      archetype: 'BALANCED FLOW',
      title: 'Steady & Natural',
      description: 'Evenly paced from morning to night with a consistent conversational rhythm.',
    },
  },
  traitMessagesPerDay: '{perDay} msgs/day',
  traitPeakHour: 'Peak {hour}:00',
  traitWordsPerMsg: '{avgWords} words/msg',
  traitMedianReply: 'Reply {reply}',
  traitStreak: '{streak}d streak',
  traitMedia: '{count} media',
  summaryKicker: 'CHAT SCORECARD',
  summaryFallbackHandle: 'Chat',
  summaryMessages: 'Messages',
  summaryStreak: 'Best Streak',
  summaryActiveDays: 'Active Days',
  summaryPeakHour: 'Peak Hour',
  summaryTopSender: 'Top Sender',
  summaryTopEmoji: 'Top Emoji',
  summaryTopWord: 'Top Word',
  summaryMedianReply: 'Median Reply',
  summaryWords: 'Total Words',
  summaryFooter: 'Processed 100% locally in your browser',
  unitDays: 'days',
  unitSec: 's',
  unitMin: 'm',
  unitHour: 'h',
};

export function getWhatsAppCopy(locale: Locale): WhatsAppWrapCopy {
  return locale === 'tr' ? TR_COPY : EN_COPY;
}

export function formatWhatsAppTemplate(
  template: string,
  values: Record<string, string | number> = {}
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match
  );
}

export function formatDuration(seconds: number, locale: Locale): string {
  const copy = getWhatsAppCopy(locale);
  if (seconds < 60) return `${Math.round(seconds)} ${copy.unitSec}`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} ${copy.unitMin}`;
  const hours = seconds / 3600;
  return `${hours >= 10 ? Math.round(hours) : hours.toFixed(1)} ${copy.unitHour}`;
}

export function formatShortDate(date: Date, locale: Locale): string {
  const tag = locale === 'tr' ? 'tr-TR' : 'en-US';
  return new Intl.DateTimeFormat(tag, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatMonthLabel(year: number, monthIndex: number, locale: Locale): string {
  const tag = locale === 'tr' ? 'tr-TR' : 'en-US';
  const date = new Date(year, monthIndex, 1);
  return new Intl.DateTimeFormat(tag, { month: 'short', year: '2-digit' }).format(date);
}

export function getWeekdayNames(locale: Locale): string[] {
  const tag = locale === 'tr' ? 'tr-TR' : 'en-US';
  const fmt = new Intl.DateTimeFormat(tag, { weekday: 'long' });
  // 2024-01-01 was a Monday
  return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 1 + i)));
}
