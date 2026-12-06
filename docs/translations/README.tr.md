<img src="../../public/icon.svg" alt="OneWrap logo" width="72" height="72" />

# OneWrap

[![CI](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/ci.yml/badge.svg)](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/pages.yml/badge.svg)](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/pages.yml)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![Vite 6](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![PWA Ready](https://img.shields.io/badge/PWA-Ready-5A0FC8?logo=pwa&logoColor=white)

**Canlı Demo:** [atacanymc.github.io/one-wrap-to-rule-them-all](https://atacanymc.github.io/one-wrap-to-rule-them-all/) · **Diller:** [English](../../README.md) | Türkçe

**Tanıtım Videosu:** [YouTube'da İzle](https://youtu.be/94YSZx--yq4)

<a href="https://www.producthunt.com/products/onewrap?embed=true&amp;utm_source=badge-featured&amp;utm_medium=badge&amp;utm_campaign=badge-onewrap" target="_blank" rel="noopener noreferrer"><img alt="OneWrap - Turn GitHub, WhatsApp &amp; AI logs into 9:16 MP4s in browser | Product Hunt" width="250" height="54" src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1346262&amp;theme=neutral&amp;t=1796574569845"></a>

![Your Data Wrapped](../screenshots/your-data-wrapped.jpg)

OneWrap, dışa aktarılan dosyalardan veya herkese açık profil ve paket verilerinden 9:16 hikaye özetleri üretir. Projeler Zod ile doğrulanır ve sıkıştırılmış `#wrap=` URL parçasında paylaşılır. Dosyalar tarayıcıda işlenir; herkese açık kaynak bağlantıları sağlayıcılarına doğrudan istek gönderir.

![OneWrap Stüdyo — 9:16 Hikaye Önizlemesi ve Hızlı Düzenleyici](../screenshots/studio-slides.png)

## İçindekiler

- [Hikâye Slaytları](#hikâye-slaytları)
- [Arayüz](#arayüz)
- [Mimari](#mimari)
- [Kurulum](#kurulum)
- [Kullanım](#kullanım)
- [Veri Kaynakları](#veri-kaynakları)
- [Proje Yapısı](#proje-yapısı)
- [Temalar ve Slayt Türleri](#temalar-ve-slayt-türleri)
- [Doğrulama](#doğrulama)

## Hikâye Slaytları

Farklı OneWrap temalarıyla üretilen 9:16 hikâye sahneleri:

| | | | |
| :---: | :---: | :---: | :---: |
| <img src="../screenshots/slides/slide-hero.png" width="180" alt="Hero slaytı"> | <img src="../screenshots/slides/slide-quiz.png" width="180" alt="İnteraktif tahmin slaytı"> | <img src="../screenshots/slides/slide-big-stat.png" width="180" alt="Büyük istatistik slaytı"> | <img src="../screenshots/slides/slide-heatmap.png" width="180" alt="7x24 ısı haritası slaytı"> |
| Giriş (Hero) | İnteraktif Tahmin | Büyük İstatistik | 7×24 Isı Haritası |
| <img src="../screenshots/slides/slide-comparison.png" width="180" alt="Karşılaştırma slaytı"> | <img src="../screenshots/slides/slide-top-list.png" width="180" alt="Sıralama listesi slaytı"> | <img src="../screenshots/slides/slide-persona.png" width="180" alt="4 harfli arketip slaytı"> | <img src="../screenshots/slides/slide-summary.png" width="180" alt="Özet karnesi slaytı"> |
| Karşılaştırma | Sıralama Listesi | Arketip ve Kod | Özet Kartı |

## Arayüz

| Tema ve Marka Kiti | Güvenli Alan Rehberleri | Dışa Aktarma ve Paylaşım |
| :---: | :---: | :---: |
| ![Tema, arka plan ritmi, özel renkler ve marka kiti](../screenshots/studio-design.png) | ![Reels güvenli alan önizlemesi](../screenshots/studio-safe-zone.png) | ![Ses parçası, şablon paketi, gömme, OG kartı, PNG ZIP ve MP4 dışa aktarma](../screenshots/studio-export.png) |

## Mimari

Render motoru (`src/engine/`), arayüz kontrollerinden (`src/components/`) ve Zustand durum yönetiminden (`src/store/`) ayrılmıştır. Her sahne, doğrulanmış slayt verisini, tema belirteçlerini ve isteğe bağlı `locale` prop'unu alır.

![OneWrap Mimarisi](../diagrams/architecture-overview.svg)

## Kurulum

### Gereksinimler

- **Node.js 20+** ve **npm**

### Adımlar

```bash
git clone https://github.com/AtaCanYmc/one-wrap-to-rule-them-all.git
cd one-wrap-to-rule-them-all
npm install
```

İsteğe bağlı çevre değişkenleri (BYOK LLM, kısa bağlantı servisi veya canlı API testleri) için:

```bash
cp .env.example .env
```

Geliştirme sunucusunu başlatmak için:

```bash
npm run dev
```

Üretim derlemesi (`dist/`, `manifest.webmanifest` ve `sw.js` üretir) ve yerel önizleme için:

```bash
npm run build
npm run preview
```

## Kullanım

### Web Stüdyosu (4 Adımlı Akış)

1. **Veri**: Hazır örneklerden birini seçin veya GitHub, npm, PyPI, Discogs, Dev.to, Medium, AI Sohbet (`.json` / `.zip`), WhatsApp (`.txt`), Spotify, Goodreads, Letterboxd, Strava ya da Apple Health verisi yükleyin. Düzenlenen projeler IndexedDB'ye otomatik kaydedilir ve **Kayıtlı Taslaklar** bölümünden geri yüklenebilir.
2. **Tasarım**: 8 tema arasından seçim yapın, arka plan/vurgu/font belirteçlerini özelleştirin, Marka Kiti logosu ekleyin ve prosedürel ses temasını belirleyin.
3. **Slaytlar**: Sürükle-bırak ile slayt sırasını değiştirin, slayt sürelerini (`1.5sn`–`15sn`) ayarlayın veya sahne üzerindeki **Kalem** simgesine basarak metinleri doğrudan sahnede düzenleyin.
4. **Dışa Aktar ve Paylaş**:
   - **Paylaşım Gizliliği (Share-Safe)** anahtarıyla e-posta, URL, tutar ve kullanıcı adı bilgilerini dışa aktarımlarda otomatik maskeleyin.
   - **Güvenli Alan Rehberleri** (`G` tuşu) ile Reels, TikTok veya Shorts arayüz bindirmelerini önizleyin.
   - `1080×1920` 60fps MP4 (veya WebM), **QR kodlu LinkedIn 4:5 PDF**, PNG ZIP, `1200×630` OG kartı, `.onewrap.json` şablon paketi veya `#wrap=` bağlantısı üretin.
   - Kapanış kartında 4 hızlı palet (`Theme`, `Obsidian`, `Sunset`, `Ivory`) arasında geçiş yapın veya mobilde `navigator.share` ile doğrudan paylaşın.

### Yerel Ajan CLI (`npx onewrap-cli`)

Yerel Claude Code (`~/.claude/projects/**/*.jsonl`) ve Codex (`~/.codex/sessions/**/*.jsonl`) günlüklerini paralel worker'larla çevrimdışı tarayıp (araçlar, diller, projeler, seri, 7×24 ısı haritası ve fişler) doğrudan `#wrap=` bağlantısı açmak için:

```bash
npx onewrap-cli
npx onewrap-cli --year 2026 --share-safe --url http://localhost:5173/ --no-open
```

### Ajan Yeteneği (Agent Skill)

OneWrap'i kodlama ajanlarına (Antigravity, Claude Code, Codex, Cursor) yetenek olarak eklemek için:

```bash
npx skills add AtaCanYmc/one-wrap-to-rule-them-all
```

Yetenek tanımı: [skills/onewrap/SKILL.md](../../skills/onewrap/SKILL.md).

## Veri Kaynakları

Editörün **Veri** adımından bir kaynak seçin. Kaynak çıktısı etkin projeye eklenmeden önce `WrapProjectSchema` ile doğrulanır.

| Kaynak | Girdi | İşleme |
| :--- | :--- | :--- |
| GitHub Wrapped | Herkese açık kullanıcı adı, isteğe bağlı PAT | Profil ve depo verilerini GitHub'dan alır. PAT katkı ve özel depo metriklerini de etkinleştirir. |
| npm Wrapped | Maintainer kullanıcı adı veya paket | npm kayıt ve indirme istatistiklerini alır. |
| PyPI Wrapped | En fazla 20 paket adı | PyPI metaverisini alır. İndirme istatistikleri kullanılamazsa sürüm verileriyle devam eder. |
| Discogs Wrapped | Herkese açık kullanıcı adı veya koleksiyon CSV'si | Herkese açık koleksiyondan en fazla 300 kayıt alır veya CSV'yi tarayıcıda işler. Özel koleksiyonlar için CSV kullanın. |
| Dev.to | Herkese açık kullanıcı adı | `dev.to/api/articles` üzerinden makale, tepki ve okuma süresi verilerini alır. |
| Medium | Dışa aktarılmış `posts/*.html` dosyaları | Medium dışa aktarım HTML dosyalarını tarayıcıda yerel olarak ayrıştırır. |
| AI Chat Wrapped | ChatGPT, Claude veya Gemini `.json`/`.zip` dışa aktarımı ya da `WrapProject` JSON | Dosyaları (`.zip` dahil) tarayıcıda ayrıştırır; 7×24 ısı haritası, seri, model/maliyet ve "Sohbet Fişi" sayaçları üretir, mesaj alıntısı tutmaz. |
| WhatsApp | Dışa aktarılmış `.txt` sohbeti | iOS/Android/ISO günlüklerini yerel olarak 8–12 slayta (tahmin, düello/sıralama, seri, yanıt hızı, 7×24 ısı haritası, emoji, arketip) dönüştürür. |
| Yerel Ajan CLI (`npx onewrap`) | Yerel `~/.claude/projects` ve `~/.codex/sessions` `.jsonl` günlükleri | Kodlama ajanı oturumlarını çevrimdışı tarayıp doğrudan `#wrap=` bağlantısı açar. |
| Dosya içe aktarma | Desteklenen CSV, JSON veya XML | Spotify, Goodreads, Letterboxd, Strava ve Apple Health biçimlerini tanır. |
| Prompt-to-Wrap | Metin istemi, isteğe bağlı model endpoint'i | Endpoint ayarlanmadıysa yerel yedek akışını kullanır. Yapılandırılmış bir sağlayıcıya istem gönderilir. |

Yüklenen dosyalar yerel olarak işlenir. API bağlantıları tarayıcıdan ilgili hizmete istek yapar. Doğrudan `#wrap=` paylaşımında proje verisi URL parçasında kalır; isteğe bağlı kısa bağlantı servisi etkinleştirilirse proje bu servise gönderilir.

## Proje Yapısı

```text
src/
├── i18n/                       # 9 dil desteği (tr, en, de, fr, es, it, ru, zh, ja)
├── schema/
│   ├── wrap.schema.ts          # 8 slayt türü, TemplatePack, CustomTheme, BrandKit ve WrapProject şemaları
│   └── themes.ts               # Tema belirteçleri, BRAND_PALETTES ve resolveTheme()
├── data/
│   └── sampleWraps.ts          # Hazır demo veri setleri
├── utils/
│   ├── shareUrl.ts             # lz-string URL hash kodlama/çözme yardımcıları
│   ├── promptToWrap.ts         # LLM endpoint + yerel ayrıştırıcı
│   ├── githubWrap.ts           # GitHub profil ve depo verisi
│   ├── npmWrap.ts              # npm maintainer ve paket verisi
│   ├── pypiWrap.ts             # PyPI paket portföyü
│   ├── discogsWrap.ts          # Discogs API ve koleksiyon CSV'si
│   ├── aiChatImporters.ts      # ChatGPT, Claude ve Gemini dışa aktarımları
│   ├── connectors.ts           # Dosya biçimi algılama ve eşleme
│   └── importers.ts            # CSV, JSON, XML ve WhatsApp .txt içe aktarma
├── store/
│   └── useWrapStore.ts         # Aktif proje, oynatma, ses, dil ve hash senkronizasyonu
├── engine/
│   ├── BackgroundMesh.tsx      # Tema tabanlı hareketli arka plan katmanı
│   ├── audio.ts                # Web Audio geçiş sesleri + useBeatSync
│   ├── exportMp4.ts            # Dinamik yüklenen 1080x1920 60fps WebCodecs + mp4-muxer
│   ├── exportOgCard.ts         # Dinamik yüklenen 1200x630 PNG OG kartı üreticisi
│   └── scenes/                 # 6 ana sahne, HeatmapSlide, SparklineSlide ve SlideRenderer
├── components/
│   ├── player/StoryPlayer.tsx  # 9:16 hikaye sahnesi, ilerleme çubukları, marka rozeti
│   ├── player/SafeZoneOverlay.tsx # Önizlemeye özel Reels/TikTok/Shorts safe-zone kılavuzları
│   ├── modals/QuickSourceModal.tsx # Kaynak bağlantıları ve dosya içe aktarma penceresi
│   ├── editor/QuickEditorDrawer.tsx # 4 adımlı stüdyo paneli (masaüstünde kalıcı sağ panel, mobilde modal)
│   ├── footer/Footer.tsx       # Stüdyo alt şeridi ve canlı slayt telemetrisi
│   └── topbar/TopBar.tsx       # Konsept/tema/dil seçicileri, ses, safe-zone, MP4 ve paylaşım
└── App.tsx
```

## Temalar ve Slayt Türleri

| Slayt Türü | Amaç |
| :--- | :--- |
| `hero` | Giriş başlığı, rozet ve alt metin |
| `big-stat` | Animasyonlu sayaç, birim ve kıyaslama notu |
| `comparison` | Önce/sonra yüzdelik karşılaştırma çubukları |
| `top-list` | Sıralı liste (en fazla 5 öğe) ve metrikler |
| `persona` | Arketip rozeti, 4 harfli kod, 0–100% skor çubukları ve özellik etiketleri |
| `summary` | 2x PNG indirme, 4 hızlı palet ve mobil `navigator.share` destekli özet kartı |
| `heatmap` | Saat, gün veya takvim etkinlik yoğunluğu |
| `sparkline` | Zaman aralığı boyunca değer eğilimi |
| `quiz` | Ana istatistik öncesi sesli geri bildirimli tahmin slaytı |

## Doğrulama

```bash
npm run build
```

`tsc -b && vite build` komutunu çalıştırır ve PWA service worker dosyalarıyla birlikte üretim paketini oluşturur.

## Diğer Belgeler

- [Kaynaklar ve içe aktarma](../importers-and-sources.md)
- [Mimari](../architecture.md)
- [Şema başvurusu](../schema-reference.md)
- [AI araçları için ürün ve şema bilgisi](../../public/llms.txt)
