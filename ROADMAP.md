# Roadmap

Bu yol haritası, OneWrap projesinin sürüm hedeflerini ve teknik kilometre taşlarını özetler.

## v0.1.0 — Çekirdek Motor ve MVP (Tamamlandı)

- [x] `src/schema/wrap.schema.ts` ile Zod tabanlı `WrapProject` ve 5 slayt arketipi (`hero`, `big-stat`, `top-list`, `persona`, `summary`)
- [x] 4 görsel tema (`spotify-2027-acid`, `editorial-noir`, `vapor-sunset`, `cyber-brutalism`) ve `BackgroundMesh`
- [x] 9:16 `StoryPlayer` (ilerleme çubukları, sol/sağ dokunmatik geçiş, basılı tutunca duraklatma, klavye kısayolları)
- [x] `lz-string` ile `#wrap=...` URL hash sıkıştırma ve paylaşım
- [x] `SummarySlide` üzerinden `html-to-image` ile 2x PNG dışa aktarım
- [x] `QuickEditorDrawer` ile canlı JSON düzenleme, slayt ekleme/silme ve şablon değiştirme
- [x] `vite-plugin-pwa` ile offline manifest ve service worker kurulumu

## v0.2.0 — AI Veri Girişi ve Tarayıcıda Video Export

- [ ] **Serbest Metinden JSON Üretimi:** Kullanıcının yazdığı kısa özeti `WrapProject` şemasına dönüştüren istemci/edge entegrasyonu (`.env.example` değişkenleriyle)
- [ ] **Tarayıcı Tabanlı MP4 Export:** `WebCodecs` + `mp4-muxer` kullanarak `src/engine/` sahnelerini 1080x1920 60fps MP4 olarak dışa aktarma
- [ ] **Ses ve Ritim Katmanı:** Web Audio API ile slayt geçiş mikro sesleri ve isteğe bağlı arka plan ritmi
- [ ] **Ek Slayt Arketipi:** Yüzdelik karşılaştırma (`comparison`) sahnesi

## v0.3.0 — İstemci Taraflı Veri Ayrıştırıcılar

- [ ] **CSV / JSON İçe Aktarma:** Banka ekstresi veya genel tablo verilerini tarayıcı içinde (sunucuya göndermeden) özetleme
- [ ] **Sohbet Yedeği Analizi:** WhatsApp `.txt` dışa aktarımlarından mesaj sayısı, aktif saatler ve kelime istatistikleri çıkarma
- [ ] **Özel Tema Düzenleyici:** Kullanıcının kendi arka plan, vurgu rengi ve tipografi kombinasyonunu kaydetmesi

## v0.4.0 — Paylaşım ve Topluluk

- [ ] **Dinamik OG Kartları:** Paylaşılan linkler için özet önizleme görseli üretimi
- [ ] **Kurumsal / Topluluk Kiti:** Logo ve marka renkleriyle ekip içi yıllık özet şablonları
- [ ] **Çoklu Dil Desteği:** Arayüz ve hazır şablonlar için İngilizce / Türkçe dil seçici
