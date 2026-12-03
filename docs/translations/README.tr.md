<img src="../../public/icon.svg" alt="OneWrap logo" width="72" height="72" />

# OneWrap

[![CI](https://github.com/atacan/one-wrap-to-rule-them-all/actions/workflows/ci.yml/badge.svg)](https://github.com/atacan/one-wrap-to-rule-them-all/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/atacan/one-wrap-to-rule-them-all/actions/workflows/pages.yml/badge.svg)](https://github.com/atacan/one-wrap-to-rule-them-all/actions/workflows/pages.yml)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![Vite 6](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![PWA Ready](https://img.shields.io/badge/PWA-Ready-5A0FC8?logo=pwa&logoColor=white)

**Diller:** [English](../../README.md) | Türkçe

Her Aralık ayında neredeyse hiç açmadığın uygulamalar bile sana 9:16 neon gradyanlar içinde "yılın kişiliğini" ilan ediyor. OneWrap, aynı şeyi git commit'lerine, kahve fişlerine ya da üç yıllık bir grup sohbetine yapıp sunucuya hiç uğramayan bir URL hash'ine sıkıştırman için var. Rastgele JSON verileri için istemci taraflı bir Spotify Wrapped motorunu kimse istememişti; ama PWA service worker'ıyla birlikte artık burada.

## İçindekiler

- [Mimari](#mimari)
- [Hızlı Başlangıç](#hızlı-başlangıç)
- [Proje Yapısı](#proje-yapısı)
- [Temalar ve Slayt Türleri](#temalar-ve-slayt-türleri)
- [Doğrulama](#doğrulama)

## Mimari

Render motoru (`src/engine/`), arayüz kontrollerinden (`src/components/`) ve Zustand durum yönetiminden (`src/store/`) ayrılmıştır. Her sahne, doğrulanmış slayt verisini, tema belirteçlerini ve isteğe bağlı `locale` prop'unu alır.

```mermaid
flowchart LR
    URL["URL Hash (#wrap=...)"] -->|"lz-string decode + boyut sınırı"| Zod["Zod Doğrulama (wrap.schema.ts)"]
    Files["CSV / JSON / WhatsApp .txt"] -->|"importers.ts"| Zod
    Prompt["Serbest Metin"] -->|"promptToWrap.ts"| Zod
    Samples["sampleWraps.ts"] --> Store["useWrapStore (Zustand)"]
    Zod --> Store
    Store --> Player["StoryPlayer (9:16) + Web Audio"]
    Player --> Renderer["SlideRenderer"]
    Renderer --> Scenes["Hero / BigStat / Comparison / TopList / Persona / Summary"]
    Summary["SummarySlide"] -->|"html-to-image (2x PNG)"| PNG["Özet PNG"]
    Store -->|"Dinamik import()"| MP4["exportMp4.ts (1080x1920 60fps)"]
    Store -->|"Dinamik import()"| OG["exportOgCard.ts (1200x630 PNG)"]
```

## Hızlı Başlangıç

```bash
npm install
npm run dev
```

Üretim derlemesi için (`dist/`, `manifest.webmanifest` ve `sw.js` üretir):

```bash
npm run build
```

## Proje Yapısı

```text
src/
├── i18n/                       # 9 dil desteği (tr, en, de, fr, es, it, ru, zh, ja)
├── schema/
│   ├── wrap.schema.ts          # 6 slayt türü, CustomTheme, BrandKit ve WrapProject şemaları
│   └── themes.ts               # Tema belirteçleri, BRAND_PALETTES ve resolveTheme()
├── data/
│   └── sampleWraps.ts          # Hazır demo veri setleri
├── utils/
│   ├── shareUrl.ts             # lz-string URL hash kodlama/çözme yardımcıları
│   ├── promptToWrap.ts         # LLM endpoint + yerel ayrıştırıcı
│   └── importers.ts            # İstemci taraflı CSV, JSON ve WhatsApp .txt ayrıştırıcıları
├── store/
│   └── useWrapStore.ts         # Aktif proje, oynatma, ses, dil ve hash senkronizasyonu
├── engine/
│   ├── BackgroundMesh.tsx      # Tema tabanlı hareketli arka plan katmanı
│   ├── audio.ts                # Web Audio geçiş sesleri + useBeatSync
│   ├── exportMp4.ts            # Dinamik yüklenen 1080x1920 60fps WebCodecs + mp4-muxer
│   ├── exportOgCard.ts         # Dinamik yüklenen 1200x630 PNG OG kartı üreticisi
│   └── scenes/                 # 6 saf sahne bileşeni + SlideRenderer
├── components/
│   ├── player/StoryPlayer.tsx  # 9:16 hikaye oynatıcı, ilerleme çubukları, marka rozeti
│   ├── editor/QuickEditorDrawer.tsx # AI metin, dosya içe aktarma, özel tema, marka kiti, JSON
│   └── topbar/TopBar.tsx       # Konsept/tema/dil seçicileri, MP4, paylaşım ve düzenleme
└── App.tsx
```

## Temalar ve Slayt Türleri

| Slayt Türü | Amaç |
| :--- | :--- |
| `hero` | Giriş başlığı, rozet ve alt metin |
| `big-stat` | Animasyonlu sayaç, birim ve kıyaslama notu |
| `comparison` | Önce/sonra yüzdelik karşılaştırma çubukları |
| `top-list` | Sıralı liste (en fazla 5 öğe) ve metrikler |
| `persona` | Arketip rozeti, açıklama ve özellik etiketleri |
| `summary` | 2x PNG indirme destekli özet kartı |

## Doğrulama

```bash
npm run build
```

`tsc -b && vite build` komutunu çalıştırır ve PWA service worker dosyalarıyla birlikte üretim paketini oluşturur.
