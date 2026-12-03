<img src="../../public/icon.svg" alt="OneWrap logo" width="72" height="72" />

# OneWrap

[![CI](https://github.com/atacan/one-wrap-to-rule-them-all/actions/workflows/ci.yml/badge.svg)](https://github.com/atacan/one-wrap-to-rule-them-all/actions/workflows/ci.yml)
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

Render motoru (`src/engine/`), arayüz kontrollerinden ve Zustand durum yönetiminden (`src/store/`) ayrılmıştır. Her sahne, doğrulanmış slayt verisini ve tema belirteçlerini prop olarak alır; böylece ilerideki canvas veya WebCodecs video dışa aktarma hatlarında doğrudan yeniden kullanılabilir.

```mermaid
flowchart LR
    URL["URL Hash (#wrap=...)"] -->|"lz-string decode + Zod"| Store["useWrapStore (Zustand)"]
    Samples["sampleWraps.ts"] --> Store
    Store --> Player["StoryPlayer (9:16)"]
    Player --> Renderer["SlideRenderer"]
    Renderer --> Scenes["Hero / BigStat / TopList / Persona / Summary"]
    Summary["SummarySlide"] -->|"html-to-image"| PNG["PNG Dışa Aktarım"]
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
├── schema/
│   ├── wrap.schema.ts          # Slaytlar ve WrapProject için Zod şemaları
│   └── themes.ts               # Tema belirteçleri (Acid 2027, Editorial Noir, Vapor Sunset, Cyber Brutalism)
├── data/
│   └── sampleWraps.ts          # Hazır demo veri setleri
├── utils/
│   └── shareUrl.ts             # lz-string URL hash kodlama/çözme yardımcıları
├── store/
│   └── useWrapStore.ts         # Aktif proje, oynatma durumu ve hash senkronizasyonu
├── engine/
│   ├── BackgroundMesh.tsx      # Tema tabanlı hareketli arka plan katmanı
│   └── scenes/                 # Saf sahne bileşenleri + SlideRenderer
├── components/
│   ├── player/StoryPlayer.tsx  # 9:16 hikaye oynatıcı, ilerleme çubukları, dokunmatik/klavye kontrolü
│   ├── editor/QuickEditorDrawer.tsx # Canlı JSON düzenleyici, tema/örnek seçici
│   └── topbar/TopBar.tsx       # Üst menü kontrolleri ve paylaşım butonu
└── App.tsx
```

## Temalar ve Slayt Türleri

| Slayt Türü | Amaç |
| :--- | :--- |
| `hero` | Giriş başlığı, rozet ve alt metin |
| `big-stat` | Animasyonlu sayaç, birim ve kıyaslama notu |
| `top-list` | Sıralı liste (en fazla 5 öğe) ve metrikler |
| `persona` | Arketip rozeti, açıklama ve özellik etiketleri |
| `summary` | 2x PNG indirme destekli özet kartı |

## Doğrulama

```bash
npm run build
```

`tsc -b && vite build` komutunu çalıştırır ve PWA service worker dosyalarıyla birlikte üretim paketini oluşturur.
