# Mimari Özeti

## Klasör Sorumlulukları

- `src/schema/`: `wrap.schema.ts` (Zod şemaları) ve `themes.ts` (renk, tipografi ve kart belirteçleri).
- `src/data/`: Hazır demo veri setleri (`sampleWraps.ts`).
- `src/utils/`: `lz-string` tabanlı URL hash kodlama/çözme (`shareUrl.ts`).
- `src/store/`: Aktif proje, slayt indeksi, oynatma durumu ve URL hash senkronizasyonu (`useWrapStore.ts`).
- `src/engine/`: UI'dan bağımsız `BackgroundMesh` ve sahne bileşenleri (`HeroSlide`, `BigStatSlide`, `TopListSlide`, `PersonaSlide`, `SummarySlide`, `SlideRenderer`).
- `src/components/`: `StoryPlayer` (9:16 oynatıcı), `TopBar` ve `QuickEditorDrawer`.

## Veri Akışı

`URL Hash (#wrap=...) / sampleWraps.ts / JSON` -> `Zod Validation` -> `useWrapStore` -> `SlideRenderer` -> `StoryPlayer`

## Planlanan Fazlar

- İstemci taraflı veri ayrıştırıcılar (CSV, banka ekstresi, WhatsApp sohbet özeti).
- `WebCodecs` + `mp4-muxer` ile tarayıcıda 1080x1920 (60fps) MP4 dışa aktarma.
