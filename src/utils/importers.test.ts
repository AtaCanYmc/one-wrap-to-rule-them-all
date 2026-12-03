import { describe, expect, it } from 'vitest';
import { WrapProjectSchema } from '../schema/wrap.schema';
import { importFileToWrap } from './importers';
import { exportProjectToTemplatePack } from './templatePack';

function makeFile(name: string, content: string): File {
  return new File([content], name, { type: 'text/plain' });
}

describe('importers', () => {
  it('imports generic CSV into a valid WrapProject', async () => {
    const csv = 'Category,Amount\nCoffee,420\nBooks,180\nTravel,950';
    const wrap = await importFileToWrap(makeFile('expenses.csv', csv), 'spotify-2027-acid');
    expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);
    expect(wrap.slides.length).toBeGreaterThanOrEqual(3);
  });

  it('imports WhatsApp .txt export', async () => {
    const chat = [
      '[12.01.2026, 21:15] Alice: Merhaba!',
      '[12.01.2026, 21:16] Bob: Selam, nasilsin?',
      '[12.01.2026, 21:17] Alice: Harika gidiyor',
    ].join('\n');
    const wrap = await importFileToWrap(makeFile('_chat.txt', chat), 'vapor-sunset');
    expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);
    expect(wrap.id.startsWith('wa-')).toBe(true);
  });

  it('auto-detects Spotify StreamingHistory*.json', async () => {
    const json = JSON.stringify([
      {
        endTime: '2026-07-10 14:22',
        artistName: 'Daft Punk',
        trackName: 'Voyager',
        msPlayed: 240_000,
      },
      {
        endTime: '2026-07-11 19:00',
        artistName: 'Daft Punk',
        trackName: 'Veridis Quo',
        msPlayed: 300_000,
      },
    ]);
    const wrap = await importFileToWrap(makeFile('StreamingHistory0.json', json), 'spotify-2027-acid');
    expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);
    expect(wrap.id.startsWith('spotify-')).toBe(true);
  });

  it('auto-detects Goodreads CSV', async () => {
    const csv = [
      'Book Id,Title,Author,My Rating,Number of Pages,Exclusive Shelf,Date Read',
      '1,Dune,Frank Herbert,5,688,read,2026/03/14',
      '2,Foundation,Isaac Asimov,4,255,read,2026/05/20',
    ].join('\n');
    const wrap = await importFileToWrap(makeFile('goodreads_library_export.csv', csv), 'editorial-noir');
    expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);
    expect(wrap.id.startsWith('goodreads-')).toBe(true);
  });

  it('auto-detects Apple Health export.xml', async () => {
    const xml = `<HealthData><Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="45" totalDistance="8.5" startDate="2026-06-01 08:00:00 +0300"/></HealthData>`;
    const wrap = await importFileToWrap(makeFile('export.xml', xml), 'swiss-crimson');
    expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);
    expect(wrap.id.startsWith('health-')).toBe(true);
  });

  it('rejects unsupported file extensions', async () => {
    await expect(importFileToWrap(makeFile('notes.md', '# hi'), 'editorial-noir')).rejects.toThrow();
  });

  it('round-trips .onewrap.json template packs', async () => {
    const sample = await importFileToWrap(
      makeFile('expenses.csv', 'Category,Amount\nCoffee,420\nBooks,180'),
      'spotify-2027-acid'
    );
    const pack = exportProjectToTemplatePack({ ...sample, soundPreset: 'vapor-synth' });
    const reimported = await importFileToWrap(
      makeFile('my-theme.onewrap.json', JSON.stringify(pack)),
      'editorial-noir'
    );
    expect(WrapProjectSchema.safeParse(reimported).success).toBe(true);
    expect(reimported.themeId).toBe('spotify-2027-acid');
    expect(reimported.soundPreset).toBe('vapor-synth');
  });
});
