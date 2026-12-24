<div align="center">

<img src="../../public/icon.svg" alt="" width="72" height="72">

# OneWrap

Verini 9:16 yıl özetine dönüştür. Dosyaların tarayıcında okunur.

[**Uygulamayı aç**](https://atacanymc.com.tr/one-wrap-to-rule-them-all/) · [Tanıtım videosu](https://youtu.be/94YSZx--yq4) · [Belgeler](../../docs/README.md) · [English](../../README.md) | Türkçe

[![CI](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/ci.yml/badge.svg)](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/ci.yml)
[![Pages](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/pages.yml/badge.svg)](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/pages.yml)
[![npm](https://img.shields.io/npm/v/onewrap-cli?label=onewrap-cli)](https://www.npmjs.com/package/onewrap-cli)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](../../LICENSE)

![OneWrap: verinin yılı, tek bağlantıda](../../docs/screenshots/social-preview.png)

</div>

OneWrap; GitHub profilini, WhatsApp sohbetini, Spotify geçmişini, yapay zeka sohbetlerini veya kendi JSON dosyanı okuyup animasyonlu bir hikaye oluşturur. Her slaytı düzenleyebilir, sonucu MP4 olarak indirebilir ya da hikayenin tamamını bir bağlantıyla paylaşabilirsin.

- **Hesap ve yükleme yok.** Dosyalar yerel olarak ayrıştırılır. Herkese açık profiller doğrudan sağlayıcısından istenir.
- **Hikaye bağlantının içindedir.** Proje, URL'nin `#wrap=` bölümüne sıkıştırılır. Tarayıcılar bu bölümü sunuculara göndermez.
- **Çıktılar cihazında üretilir.** 60 fps 1080×1920 MP4, PNG ZIP, 4:5 PDF karusel ve OG kartı.

## İçindekiler

- [Hızlı başlangıç](#hızlı-başlangıç)
- [Sahneler](#sahneler)
- [Veri kaynakları](#veri-kaynakları)
- [Stüdyo](#stüdyo)
- [Çıktılar ve paylaşım](#çıktılar-ve-paylaşım)
- [Gizlilik](#gizlilik)
- [Nasıl çalışır](#nasıl-çalışır)
- [Geliştirme](#geliştirme)
- [Belgeler](#belgeler)
- [Katkıda bulunma](#katkıda-bulunma)

## Hızlı başlangıç

**Tarayıcıda.** [Uygulamayı](https://atacanymc.com.tr/one-wrap-to-rule-them-all/) aç, GitHub kullanıcı adını yaz ve **Oluştur** düğmesine bas.

**Kodlama ajanı günlüklerinden.** Yerel Claude Code ve Codex oturumlarını tarar, sonucu OneWrap'te açar. Node.js 18 veya üzeri gerekir.

```bash
npx onewrap-cli --share-safe
```

**Ajan yeteneği olarak.** Claude Code, Codex, Cursor ve Antigravity ile çalışır.

```bash
npx skills add AtaCanYmc/one-wrap-to-rule-them-all
```

## Sahneler

Dokuz sahne türü ve sekiz tema vardır. Bu önizlemeler, video ve PNG çıktılarını üreten çizim koduyla hazırlandı.

<table>
  <tr>
    <td align="center"><img src="../../public/previews/slide-hero.webp" width="150" alt="Giriş"><br><b>Giriş</b><br><sub><code>hero</code></sub></td>
    <td align="center"><img src="../../public/previews/slide-big-stat.webp" width="150" alt="Büyük sayı"><br><b>Büyük sayı</b><br><sub><code>big-stat</code></sub></td>
    <td align="center"><img src="../../public/previews/slide-heatmap.webp" width="150" alt="Isı haritası"><br><b>Isı haritası</b><br><sub><code>heatmap</code></sub></td>
    <td align="center"><img src="../../public/previews/slide-comparison.webp" width="150" alt="Karşılaştırma"><br><b>Karşılaştırma</b><br><sub><code>comparison</code></sub></td>
    <td align="center"><img src="../../public/previews/slide-top-list.webp" width="150" alt="Liste"><br><b>Liste</b><br><sub><code>top-list</code></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="../../public/previews/slide-sparkline.webp" width="150" alt="Eğilim"><br><b>Eğilim</b><br><sub><code>sparkline</code></sub></td>
    <td align="center"><img src="../../public/previews/slide-quiz.webp" width="150" alt="Tahmin"><br><b>Tahmin</b><br><sub><code>quiz</code></sub></td>
    <td align="center"><img src="../../public/previews/slide-persona.webp" width="150" alt="Arketip"><br><b>Arketip</b><br><sub><code>persona</code></sub></td>
    <td align="center"><img src="../../public/previews/slide-summary.webp" width="150" alt="Özet"><br><b>Özet</b><br><sub><code>summary</code></sub></td>
  </tr>
</table>

Sahnelerin alan sınırları [şema başvurusunda](../schema-reference.md) yer alır.

## Veri kaynakları

| Kaynak | Girdi | Verinin yolu |
| :--- | :--- | :--- |
| GitHub | Kullanıcı adı, isteğe bağlı erişim token'ı | Tarayıcıdan GitHub API |
| npm | Kullanıcı veya paket adı | Tarayıcıdan npm kayıt servisi |
| PyPI | En fazla 20 paket adı | Tarayıcıdan PyPI ve pypistats.org |
| Discogs | Kullanıcı adı veya koleksiyon CSV'si | Tarayıcıdan Discogs API, CSV için yalnızca tarayıcı |
| Dev.to | Kullanıcı adı | Tarayıcıdan dev.to API |
| WhatsApp | Dışa aktarılmış sohbet `.txt` | Yalnızca tarayıcı |
| ChatGPT, Claude, Gemini | `.zip` veya `.json` dışa aktarımı | Yalnızca tarayıcı |
| Claude Code, Codex | `onewrap-cli` ile yerel `.jsonl` günlükleri | Yalnızca bilgisayarın |
| Spotify, Strava, Apple Health | `.json`, `.csv` veya `.xml` dışa aktarımı | Yalnızca tarayıcı |
| Goodreads, Letterboxd | `.csv` dışa aktarımı | Yalnızca tarayıcı |
| Medium | Dışa aktarılmış `posts/*.html` | Yalnızca tarayıcı |
| Metin istemi | Serbest metin, isteğe bağlı model adresi | Yalnızca tarayıcı veya ayarladığın adres |

Sınırlar, algılama kuralları ve hesaplanan metrikler için [Kaynaklar ve içe aktarma](../importers-and-sources.md) belgesine bak.

## Stüdyo

![OneWrap stüdyosunda slayt listesi ve canlı önizleme](../screenshots/studio-slides.png)

1. **Veri.** Örnek yükle, bir kaynak bağla veya bu tarayıcıda kayıtlı taslağa dön.
2. **Tasarım.** Tema seç, renk ve yazı tipini ayarla, logo ekle, müzik belirle.
3. **Slaytlar.** Slaytları sırala, sürelerini değiştir, formda veya doğrudan sahnede düzenle.
4. **Dışa aktar.** Share-Safe modunu aç, Reels, TikTok ve Shorts güvenli alanlarını kontrol et, çıktıyı al.

<details>
<summary>Klavye ve dokunma kontrolleri</summary>

| Girdi | İşlem |
| :--- | :--- |
| Sol %30 / sağ %70 dokunuş | Önceki / sonraki slayt |
| Basılı tutma | Bırakana kadar duraklatır |
| `←` / `→` | Önceki / sonraki slayt |
| `Space` | Oynat veya duraklat |
| `R` | Baştan başlat |
| `G` | Güvenli alan kılavuzlarını aç veya kapat |
| `Escape` | Açık paneli veya pencereyi kapat |

</details>

## Çıktılar ve paylaşım

| Çıktı | Biçim |
| :--- | :--- |
| Video | 1080×1920 MP4, 60 fps, isteğe bağlı ses. WebCodecs H.264 yoksa WebM. |
| Slayt görselleri | ZIP içinde 1080×1920 PNG dosyaları |
| LinkedIn karuseli | Son sayfasında QR kod olan 4:5 PDF |
| Sosyal medya kartı | 1200×630 PNG |
| Özet kartı | 2× PNG, mobilde sistem paylaşım menüsü |
| Paylaşım bağlantısı | Hikayenin tamamını taşıyan `#wrap=` URL'si |
| Gömme | `?embed=1` kullanan `<iframe>` |
| Şablon | Tema ve slaytları içeren `.onewrap.json` |

Kodlayıcı ayarları için [Dışa aktarma ve paylaşım](../export-and-sharing.md) belgesine bak.

## Gizlilik

- `#wrap=` bağlantısı sıkıştırılır, şifrelenmez. Bağlantıya sahip olan herkes hikayeyi okuyabilir.
- Share-Safe modu çıktı ve bağlantılarda e-posta, URL, tutar, telefon numarası, kullanıcı adı ve marka bilgilerini maskeler.
- WhatsApp ve yapay zeka sohbeti hikayeleri mesaj sayısı ve en çok kullanılan kelimeler gibi toplu veriler içerir, mesaj alıntısı içermez.
- Yalnızca iki isteğe bağlı özellik veriyi başka yere gönderir ve ikisi de varsayılan olarak kapalıdır: kendi barındırdığın [kısa bağlantı servisi](../../edge/shortlink/worker.ts) ve Prompt-to-Wrap için model adresi.

Güvenlik açıklarını [SECURITY.md](../../SECURITY.md) içindeki yolla bildir.

## Nasıl çalışır

```mermaid
flowchart LR
    A["Dosya, profil veya #wrap= bağlantısı"] --> B["Ayrıştırıcı"]
    B --> C{"Zod şeması"}
    C -->|geçerli| D["Stüdyo durumu"]
    C -->|geçersiz| X["Reddedilir"]
    D --> E["Hikaye oynatıcı"]
    D --> F["Çıktı üretici"]
    D --> G["#wrap= bağlantısı"]
```

| Yol | Sorumluluk |
| :--- | :--- |
| `src/schema/` | Zod şemaları ve tema değerleri |
| `src/engine/` | Sahneler, ses ve dışa aktarma. Arayüz veya store import etmez. |
| `src/utils/` | Kaynak bağlantıları, içe aktarma ve URL kodlama |
| `src/store/` | Zustand durumu |
| `src/components/` | Açılış sayfası, oynatıcı ve stüdyo |
| `src/i18n/` | Dokuz arayüz dili ve örnek hikayeleri |
| `packages/onewrap-cli/` | npm'de yayımlanan CLI |
| `edge/shortlink/` | İsteğe bağlı Cloudflare Worker |

En küçük geçerli hikaye:

```json
{
  "id": "demo-2026",
  "title": "2026 Recap",
  "themeId": "spotify-2027-acid",
  "slides": [
    {
      "id": "hero-1",
      "type": "hero",
      "durationMs": 5000,
      "badge": "2026",
      "title": "Year in review.",
      "subtitle": "Built, shipped, and documented."
    }
  ]
}
```

## Geliştirme

Node.js 22.12 veya üzeri gerekir.

```bash
git clone https://github.com/AtaCanYmc/one-wrap-to-rule-them-all.git
cd one-wrap-to-rule-them-all
npm ci
npm run dev
```

| Komut | Amaç |
| :--- | :--- |
| `npm test` | Birim testleri |
| `npm run build` | Tip denetimi ve üretim derlemesi |
| `npm run test:e2e` | Derlenen `dist/` üzerinde Playwright testleri |
| `npm run test:integration` | `.env` ile ayarlanan canlı API testleri |
| `npm run preview` | Üretim derlemesini sunar |

Zorunlu çevre değişkeni yoktur. İsteğe bağlı olanlar [.env.example](../../.env.example) dosyasındadır. `make help` aynı işlerin Make hedeflerini listeler.

`main` dalına gönderilen değişiklikler GitHub Pages'e dağıtılır. Fork kullanıyorsan önce **Settings > Pages > Source** ayarını **GitHub Actions** yap.

## Belgeler

Ayrıntılı kılavuzlar İngilizcedir.

| Kılavuz | Kapsam |
| :--- | :--- |
| [Mimari](../architecture.md) | Modül sınırları, veri akışı ve güven sınırları |
| [Şema başvurusu](../schema-reference.md) | Hikayedeki tüm alanlar ve sınırlar |
| [Kaynaklar ve içe aktarma](../importers-and-sources.md) | Desteklenen girdiler ve ayrıştırma |
| [Dışa aktarma ve paylaşım](../export-and-sharing.md) | Video, görsel, PDF, bağlantı ve gömme |
| [Dil ve tema](../i18n-and-theming.md) | Yeni dil veya tema ekleme |
| [CLI](../../packages/onewrap-cli/README.md) | `onewrap-cli` seçenekleri |
| [llms.txt](../../public/llms.txt) | Yapay zeka araçları için ürün ve şema notları |

## Katkıda bulunma

Pull request açmadan önce [CONTRIBUTING.md](../../CONTRIBUTING.md) dosyasını oku. Fikirler için [Discussions](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/discussions), hata ve kaynak istekleri için [Issues](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/issues) bölümünü kullan. Yayımlanan değişiklikler [sürüm notlarında](../../CHANGELOG.md) yer alır.

<a href="https://www.producthunt.com/products/onewrap?embed=true&amp;utm_source=badge-featured&amp;utm_medium=badge&amp;utm_campaign=badge-onewrap"><img alt="OneWrap on Product Hunt" width="250" height="54" src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1346262&amp;theme=neutral&amp;t=1796574569845"></a>

## Lisans

[MIT](../../LICENSE)
