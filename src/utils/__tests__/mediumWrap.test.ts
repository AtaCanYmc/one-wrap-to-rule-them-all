import { describe, expect, it } from 'vitest';
import { buildMediumWrapFromPosts, parseMediumHtmlPost } from '../mediumWrap';

describe('mediumWrap', () => {
  it('parses Medium HTML post metadata and word count', () => {
    const html = `
      <html>
        <head><title>Ignored</title></head>
        <body>
          <h1>Designing Calm Interfaces</h1>
          <time datetime="2026-04-10T12:00:00Z">Apr 10</time>
          <section data-field="body">
            <p>${'word '.repeat(240)}</p>
          </section>
        </body>
      </html>
    `;
    const post = parseMediumHtmlPost(html);
    expect(post.title).toBe('Designing Calm Interfaces');
    expect(post.wordCount).toBe(240);
    expect(post.readMinutes).toBe(1);
    expect(post.publishedAt).toBe('2026-04-10T12:00:00Z');
  });

  it('builds a valid WrapProject from parsed Medium posts', () => {
    const wrap = buildMediumWrapFromPosts(
      [
        { title: 'Post One', wordCount: 1200, readMinutes: 5 },
        { title: 'Post Two', wordCount: 800, readMinutes: 4 },
      ],
      'editorial-noir',
      'en'
    );
    expect(wrap.id).toBe('medium-export-2');
    expect(wrap.slides).toHaveLength(5);
    expect(wrap.slides[1]).toMatchObject({ type: 'big-stat', value: 2000 });
  });
});
