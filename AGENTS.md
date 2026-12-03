# OneWrap — Ajan Kuralları

## Mimari Sınırlar
- `src/engine/` saf ve UI'dan bağımsız kalmalıdır (Zustand veya DOM/UI drawer bağımlılığı ekleme; sahneler yalnızca `slide` ve `theme` prop'ları alır, ileride `WebCodecs` + `mp4-muxer` ile 1080x1920 60fps export'a uygun olmalıdır).
- Tüm `WrapProject` ve slayt verileri `src/schema/wrap.schema.ts` içindeki Zod şemalarıyla doğrulanmalıdır.
- URL paylaşımı `src/utils/shareUrl.ts` üzerinden `lz-string` ile `#wrap=...` hash formatında çalışır; harici sunucuya veri gönderme.

## Dil ve Üslup
- Arayüz metinleri, örnek veriler ve kullanıcıya dönük mesajlar doğal, net Türkçe olmalıdır.
- Yapay zeka klişeleri ve abartılı pazarlama dili kullanma.

## Doğrulama
- Her değişiklikten sonra `npm run build` (`tsc -b && vite build`) çalıştır ve sıfır hata ile tamamlandığını doğrula.
