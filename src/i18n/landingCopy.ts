import type { Locale } from './types';

export interface LandingCopy {
  openStudio: string;
  kicker: string;
  headlineLine1: string;
  headlineLine2: string;
  subtitle: string;
  tabs: {
    github: string;
    npm: string;
    pypi: string;
    file: string;
    cli: string;
  };
  placeholders: {
    github: string;
    npm: string;
    pypi: string;
  };
  cta: string;
  loading: string;
  dropTitle: string;
  dropHint: string;
  cliHint: string;
  copied: string;
  watchDemo: string;
  openEditor: string;
  examplesKicker: string;
  examplesTitle: string;
  examplesSubtitle: string;
  liveBadge: string;
  sampleBadge: string;
  galleryKicker: string;
  galleryTitle: string;
  gallerySubtitle: string;
  sourcesTitle: string;
  sourcesList: string[];
  outputsTitle: string;
  outputsList: string[];
  footerNote: string;
}

const TR_COPY: LandingCopy = {
  openStudio: "Stüdyo'yu Aç",
  kicker: '%100 TARAYICI İÇİ · SUNUCUSUZ',
  headlineLine1: 'Verinin yılı.',
  headlineLine2: 'Tek bağlantıda.',
  subtitle:
    'GitHub kullanıcı adını yaz ya da WhatsApp, Claude Code, Discogs dosyanı bırak. 9:16 hikaye, 60fps MP4 ve #wrap= bağlantısı tamamen tarayıcıda.',
  tabs: {
    github: 'GitHub',
    npm: 'npm',
    pypi: 'PyPI',
    file: 'Dosya Bırak',
    cli: 'CLI',
  },
  placeholders: {
    github: 'kullanici-adi',
    npm: 'npm-kullanici-adi',
    pypi: 'paket1, paket2',
  },
  cta: 'Oluştur',
  loading: 'Hazırlanıyor...',
  dropTitle: 'Dosyayı buraya bırak veya seç',
  dropHint: 'WhatsApp .txt · AI Chat .zip/.json · Discogs, Spotify, Strava, Letterboxd CSV',
  cliHint: 'Yerel Claude Code ve Codex günlüklerini cihazdan çıkarmadan tara:',
  copied: 'Kopyalandı',
  watchDemo: 'Demo izle',
  openEditor: 'Stüdyo editörü',
  examplesKicker: 'ÖRNEKLER',
  examplesTitle: 'Öne çıkan profiller ve hazır hikayeler',
  examplesSubtitle: 'Birine tıkla, tam 9:16 hikayeyi hemen izle.',
  liveBadge: 'Canlı GitHub',
  sampleBadge: 'Hazır Örnek',
  galleryKicker: '9:16 SAHNELER',
  galleryTitle: 'Tek hikayede 8 farklı sahne',
  gallerySubtitle: 'Tıkla, önizlemeyi değiştir veya stüdyoda canlı oynat.',
  sourcesTitle: '15+ Kaynak',
  sourcesList: [
    'GitHub (REST & GraphQL)',
    'WhatsApp .txt sohbet dışa aktarımı',
    'Claude Code & Codex .jsonl (npx onewrap-cli)',
    'ChatGPT, Claude & Gemini .zip / .json',
    'Discogs plak CSV, npm, PyPI, Dev.to, Medium',
    'Spotify, Strava, Letterboxd, Goodreads, Apple Health',
  ],
  outputsTitle: 'Çıktılar & Gizlilik',
  outputsList: [
    'WebCodecs ile 1080×1920 60fps MP4',
    'QR kodlu 4:5 LinkedIn PDF karuseli',
    '20 slayta kadar 32KB #wrap= URL hash paylaşımı',
    'Share-Safe gizlilik maskelemesi ve çevrimdışı PWA',
    'Toplu PNG ZIP, 1200×630 OG kartı ve ?embed=1',
  ],
  footerNote: 'OneWrap · MIT · Tarayıcıda çalışır',
};

const EN_COPY: LandingCopy = {
  openStudio: 'Open Studio',
  kicker: '100% CLIENT-SIDE · ZERO BACKEND',
  headlineLine1: 'Your year in data.',
  headlineLine2: 'One link.',
  subtitle:
    'Type a GitHub username or drop WhatsApp, Claude Code, or Discogs exports. 9:16 stories, 60fps MP4, and #wrap= links — entirely in your browser.',
  tabs: {
    github: 'GitHub',
    npm: 'npm',
    pypi: 'PyPI',
    file: 'Drop File',
    cli: 'CLI',
  },
  placeholders: {
    github: 'username',
    npm: 'npm-handle',
    pypi: 'package1, package2',
  },
  cta: 'Unwrap',
  loading: 'Loading...',
  dropTitle: 'Drop a file here or browse',
  dropHint: 'WhatsApp .txt · AI Chat .zip/.json · Discogs, Spotify, Strava, Letterboxd CSV',
  cliHint: 'Scan local Claude Code & Codex logs offline with zero uploads:',
  copied: 'Copied',
  watchDemo: 'Watch a demo',
  openEditor: 'Open studio editor',
  examplesKicker: 'EXAMPLES',
  examplesTitle: 'Featured profiles & sample stories',
  examplesSubtitle: 'Tap any card to watch the full 9:16 story.',
  liveBadge: 'Live GitHub',
  sampleBadge: 'Sample Story',
  galleryKicker: '9:16 SCENES',
  galleryTitle: '8 scene archetypes in one story',
  gallerySubtitle: 'Click to preview or launch live in the studio.',
  sourcesTitle: '15+ Sources',
  sourcesList: [
    'GitHub (REST & GraphQL)',
    'WhatsApp .txt chat exports',
    'Claude Code & Codex .jsonl (npx onewrap-cli)',
    'ChatGPT, Claude & Gemini .zip / .json',
    'Discogs vinyl CSV, npm, PyPI, Dev.to, Medium',
    'Spotify, Strava, Letterboxd, Goodreads, Apple Health',
  ],
  outputsTitle: 'Exports & Privacy',
  outputsList: [
    '1080×1920 60fps MP4 via WebCodecs',
    '4:5 LinkedIn PDF carousel with QR code',
    'Up to 20 slides in a 32KB #wrap= URL hash',
    'Share-Safe privacy masking & offline PWA',
    'Batch PNG ZIP, 1200×630 OG card & ?embed=1',
  ],
  footerNote: 'OneWrap · MIT · Runs in your browser',
};

export function getLandingCopy(locale: Locale): LandingCopy {
  return locale === 'tr' ? TR_COPY : EN_COPY;
}
