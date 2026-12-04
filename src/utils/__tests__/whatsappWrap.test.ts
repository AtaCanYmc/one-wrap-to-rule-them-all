import { describe, expect, it } from 'vitest';
import { WrapProjectSchema } from '../../schema/wrap.schema';
import { parseWhatsAppExport } from '../whatsappWrap';

describe('parseWhatsAppExport', () => {
  it('parses iOS BiDi markers, AM/PM hours, multi-line messages, media, and deleted lines', () => {
    const chat = [
      '\u200E[1/12/26, 9:15:03 PM] Alice: Merhaba! Bugun harika bir kahve ictim ☕️',
      'İkinci satırda devam ediyorum https://example.com/secret',
      '\u200E[1/12/26, 12:05:10 AM] Bob: Gece yarısı selamı 🌙',
      '[1/12/26, 12:06:00 AM] Alice: <Media omitted>',
      '[1/12/26, 12:07:00 AM] Bob: Bu mesaj silindi',
    ].join('\n');

    const wrap = parseWhatsAppExport(chat, 'WhatsApp Chat with Bob.txt', 'vapor-sunset', 'tr');
    expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);
    expect(wrap.title).toBe('Bob');

    // 3 non-deleted messages (2 text + 1 media)
    const traffic = wrap.slides.find((s) => s.type === 'big-stat' && s.kicker === 'MESAJ TRAFİĞİ');
    expect(traffic && traffic.type === 'big-stat' ? traffic.value : 0).toBe(3);
    expect(traffic && traffic.type === 'big-stat' ? traffic.comparison : '').toContain('1 medya');

    // Should not include URLs or deleted placeholders in top words
    const wordsSlide = wrap.slides.find((s) => s.type === 'top-list' && s.kicker === 'KELİME BULUTU');
    if (wordsSlide && wordsSlide.type === 'top-list') {
      expect(wordsSlide.items.some((i) => i.title.includes('example') || i.title.includes('silindi'))).toBe(false);
    }
  });

  it('produces 2-person comparison slide, streak, 7x24 heatmap, weekday/weekend, monthly sparkline, emojis, persona, and 6-stat summary', () => {
    const lines: string[] = [];
    // Build a 4-month chat across weekdays and weekends with consecutive-day streak
    const dates = [
      '05.01.2026, 10:00',
      '06.01.2026, 10:05',
      '07.01.2026, 10:10',
      '10.01.2026, 22:30', // Saturday night
      '14.02.2026, 21:00',
      '15.02.2026, 21:04',
      '20.03.2026, 23:15',
      '21.03.2026, 23:18',
      '12.04.2026, 14:20',
      '13.04.2026, 14:25',
    ];
    dates.forEach((dt, idx) => {
      const sender = idx % 2 === 0 ? 'Deniz' : 'Ege';
      lines.push(`${dt} - ${sender}: Kahve buluşması planı harika görünüyor 🔥☕️`);
    });

    const wrap = parseWhatsAppExport(lines.join('\n'), '_chat.txt', 'spotify-2027-acid', 'tr');
    expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);
    expect(wrap.slides.length).toBeGreaterThanOrEqual(10);

    const duel = wrap.slides.find((s) => s.type === 'comparison' && s.kicker === 'SOHBET DENGESİ');
    expect(duel).toBeDefined();

    const streak = wrap.slides.find((s) => s.type === 'big-stat' && s.kicker === 'SOHBET SERİSİ');
    expect(streak && streak.type === 'big-stat' ? streak.value : 0).toBe(3);

    const heatmap = wrap.slides.find((s) => s.type === 'heatmap');
    expect(heatmap && heatmap.type === 'heatmap' ? heatmap.levels.length : 0).toBe(168);

    const weekSplit = wrap.slides.find((s) => s.type === 'comparison' && s.kicker === 'HAFTA DENGESİ');
    expect(weekSplit).toBeDefined();

    const monthly = wrap.slides.find((s) => s.type === 'sparkline' && s.kicker === 'ZAMAN ÇİZGİSİ');
    expect(monthly && monthly.type === 'sparkline' ? monthly.points.length : 0).toBe(4);

    const emojiSlide = wrap.slides.find((s) => s.type === 'top-list' && s.kicker === 'DUYGU İZLERİ');
    expect(emojiSlide).toBeDefined();

    const persona = wrap.slides.find((s) => s.type === 'persona');
    expect(persona).toBeDefined();

    const summary = wrap.slides.find((s) => s.type === 'summary');
    expect(summary && summary.type === 'summary' ? summary.stats.length : 0).toBe(6);
  });

  it('produces top-list participant slide for 3+ person group chats and supports English locale', () => {
    const chat = [
      '2026-05-01, 09:00 - Ada: Morning team! 🚀',
      '2026-05-01, 09:02 - Berk: Ready for launch 🚀',
      '2026-05-01, 09:05 - Cem: Shipping today!',
      '2026-05-02, 11:00 - Ada: Metrics look solid',
    ].join('\n');

    const wrap = parseWhatsAppExport(chat, 'Launch Group.txt', 'editorial-noir', 'en');
    expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);

    const participants = wrap.slides.find((s) => s.type === 'top-list' && s.kicker === 'CHAT BALANCE');
    expect(participants && participants.type === 'top-list' ? participants.items.length : 0).toBe(3);
  });
});
