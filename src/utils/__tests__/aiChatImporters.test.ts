import { describe, expect, it } from 'vitest';
import { WrapProjectSchema } from '../../schema/wrap.schema';
import { importFileToWrap } from '../importers';
import { parseAiChatExport } from '../aiChatImporters';

const themeId = 'editorial-noir';

function makeChatGptExport() {
  const timestamp = Date.parse('2025-01-01T22:00:00Z') / 1000;
  return [
    {
      title: 'Private conversation title',
      mapping: {
        first: {
          message: {
            author: { role: 'user' },
            create_time: timestamp,
            content: { parts: ['raw-private phrase secretperson@example.com Python python'] },
          },
        },
        second: {
          message: {
            author: { role: 'assistant' },
            create_time: timestamp + 60,
            content: { parts: ['Private assistant response about Python'] },
          },
        },
        third: {
          message: {
            author: { role: 'user' },
            create_time: timestamp + 120,
            content: { parts: ['Keep this raw phrase private, python'] },
          },
        },
      },
    },
  ];
}

describe('AI chat export importers', () => {
  it('parses ChatGPT mapping trees and emits only aggregated and allow-listed content', async () => {
    const raw = JSON.stringify(makeChatGptExport());
    const project = await parseAiChatExport(raw, themeId, 'en');
    expect(WrapProjectSchema.safeParse(project).success).toBe(true);
    expect(project.slides).toHaveLength(6);
    expect(project.slides.map((slide) => slide.type)).toEqual([
      'hero', 'big-stat', 'comparison', 'top-list', 'persona', 'summary',
    ]);

    const serialized = JSON.stringify(project);
    expect(serialized).not.toContain('raw-private phrase');
    expect(serialized).not.toContain('Private assistant response');
    expect(serialized).not.toContain('secretperson@example.com');
    expect(serialized).not.toContain('Private conversation title');
    const stat = project.slides.find((slide) => slide.type === 'big-stat');
    expect(stat?.type === 'big-stat' ? stat.value : 0).toBe(2);
    const topics = project.slides.find((slide) => slide.type === 'top-list');
    expect(topics?.type === 'top-list' ? topics.items[0]?.title : '').toBe('Python');
  });

  it('parses Claude chat_messages and validates the generated project', async () => {
    const raw = JSON.stringify([
      {
        chat_messages: [
          { sender: 'human', text: 'Design a React dashboard', created_at: '2025-04-04T10:00:00Z' },
          { sender: 'assistant', content: 'Use React components', created_at: '2025-04-04T10:02:00Z' },
        ],
      },
    ]);
    const project = await parseAiChatExport(raw, themeId, 'en');
    expect(WrapProjectSchema.safeParse(project).success).toBe(true);
    expect(project.slides.find((slide) => slide.type === 'big-stat')).toMatchObject({
      type: 'big-stat',
      value: 1,
    });
    expect(JSON.stringify(project)).not.toContain('Design a React dashboard');
  });

  it('parses Gemini Takeout activities into daily conversations', async () => {
    const raw = JSON.stringify([
      {
        header: 'Gemini Apps Activity',
        title: 'Asked Gemini about Python',
        time: '2025-05-01T09:00:00Z',
        safeHtmlItem: 'Python project notes',
      },
      {
        header: 'Gemini Apps Activity',
        title: 'A second private title',
        time: '2025-05-01T10:00:00Z',
        subtitles: [{ name: 'Python help' }],
      },
      {
        header: 'Gemini Apps Activity',
        title: 'Another day',
        time: '2025-05-02T10:00:00Z',
        safeHtmlItem: 'More Python',
      },
    ]);
    const project = await parseAiChatExport(raw, themeId, 'en');
    expect(WrapProjectSchema.safeParse(project).success).toBe(true);
    expect(project.slides[0]).toMatchObject({
      type: 'hero',
      badge: `Gemini ${new Date().getFullYear()}`,
    });
    expect(project.slides[0]?.type === 'hero' ? project.slides[0].subtitle : '').toContain('2 conversations');
    expect(JSON.stringify(project)).not.toContain('A second private title');
  });

  it('auto-detects AI chat JSON in the general file importer', async () => {
    const file = new File([JSON.stringify(makeChatGptExport())], 'conversations.json', {
      type: 'application/json',
    });
    const project = await importFileToWrap(file, themeId, 'en');
    expect(WrapProjectSchema.safeParse(project).success).toBe(true);
    expect(project.id).toMatch(/^ai-chat-chatgpt-/);
  });

  it('reports malformed, unsupported, empty-message, and oversized exports', async () => {
    await expect(parseAiChatExport('', themeId, 'en')).rejects.toThrow('empty or contains invalid JSON');
    await expect(parseAiChatExport('{"items":[]}', themeId, 'en')).rejects.toThrow('does not look like a supported');
    await expect(
      parseAiChatExport(JSON.stringify([{ mapping: {} }]), themeId, 'en')
    ).rejects.toThrow('No user or assistant messages');
    await expect(
      parseAiChatExport(' '.repeat(25 * 1024 * 1024 + 1), themeId, 'en')
    ).rejects.toThrow('larger than the 25 MB limit');
  });
});
