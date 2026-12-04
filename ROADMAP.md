# Roadmap

This roadmap tracks upcoming work for OneWrap. Completed release history lives in git history and [CHANGELOG.md](CHANGELOG.md).

## Priority Overview

| Feature | Category | Impact | Effort | Priority |
| --- | --- | --- | --- | --- |
| AI Chat Wrap Overhaul (Receipts, 7×24 Heatmap, Streak, Model/Cost, `.zip`) | Data & Storytelling | Very High | Medium | P0 |
| Native Mobile File Sharing (`navigator.share`) & Quick Card Palette | Sharing & UX | Very High | Low | P0 |
| Share-Safe Privacy Split (strip sensitive context on export) | Privacy & Sharing | High | Low | P0 |
| Slide-Energy-Aware Procedural Audio | Audio & Atmosphere | Medium-High | Medium | P1 |
| 4-Letter Archetype Code & Trait Score Bars (`PersonaSlide`) | Visual Quality | High | Low-Medium | P1 |
| Interactive Quiz / Guess Slide | Engagement | High | Medium | P2 |
| Local Agent Skill & CLI Bridge (`SKILL.md` / `npx` for `.jsonl`) | Distribution | High | Medium | P2 |
| QR Code + 4:5 LinkedIn PDF Carousel Export | Distribution & Growth | High | Medium | P2 |
| IndexedDB Drafts + Inline Click-to-Edit | Editor UX | High | High | P2 |

---

## P0 — Next Up

- [x] **AI Chat Wrap Overhaul (`src/utils/aiChatImporters.ts`)**:
  - Expand ChatGPT, Claude, and Gemini wraps beyond 6 slides with 7×24 activity heatmaps, active-day streaks, monthly trends, model usage breakdown, and estimated API cost equivalent.
  - Add **"The Receipts"** micro-habit counters (politeness, apologies, questions, pushback, all-caps, assistant agreement phrases).
  - Support direct `.zip` export uploads in the browser without requiring manual extraction.
- [x] **Native Mobile File Sharing & Quick Card Palette (`SummarySlide`)**:
  - Add `navigator.share({ files })` support to send the 1080×1920 PNG card directly to Instagram, WhatsApp, or system share sheets on mobile.
  - Add an inline card color/palette switcher on the closing summary slide so users can adjust the card look right before sharing.
- [x] **Share-Safe Privacy Split**:
  - Allow richer personal context during local playback while automatically masking or omitting prompt snippets, project names, and sensitive amounts in exported PNG/MP4 share cards.

## P1 — Story Depth & Audio

- [x] **Slide-Energy-Aware Procedural Audio (`src/engine/proceduralAudio.ts`)**:
  - Scale Web Audio synth layers dynamically by slide energy (`hero` → `big-stat` → `persona` → `summary`) and add reveal accent sound effects.
- [x] **4-Letter Archetype Code & Trait Score Bars (`PersonaSlide`)**:
  - Add optional MBTI-style 4-letter personality codes and 0–100% trait progress bars to `PersonaSlideSchema` and its canvas/DOM renderers.

## P2 — Interactive Mechanics & Distribution

- [ ] **Interactive Quiz / Guess Slide**:
  - Add a pre-reveal prediction prompt with instant feedback and sound effects before revealing headline stats (reusable across AI, GitHub, WhatsApp, and Spotify wraps).
- [ ] **Local Agent Skill & CLI Bridge (`SKILL.md` / `npx`)**:
  - Provide a lightweight local skill/CLI that scans Claude Code / Codex `.jsonl` session histories offline and opens the generated wrap directly in OneWrap via `#wrap=`.
- [ ] **QR Code + 4:5 LinkedIn PDF Carousel Export**:
  - Export multi-page 4:5 PDF carousels with an embedded `#wrap=` QR code for LinkedIn and desktop sharing.
- [ ] **IndexedDB Drafts + Inline Click-to-Edit**:
  - Persist local wrap drafts across browser sessions and allow clicking directly on stage text to edit inline.
