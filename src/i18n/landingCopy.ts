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
  bento: Array<{ title: string; desc: string }>;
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
  bento: [
    {
      title: '15+ Kaynak',
      desc: 'GitHub, WhatsApp .txt, Claude Code .jsonl, Discogs CSV, npm, PyPI, AI Chat .zip, Strava ve Spotify.',
    },
    {
      title: '%100 Tarayıcı İçi',
      desc: 'Ham dosyalar cihazdan çıkmaz; çevrimdışı PWA ve Share-Safe gizlilik maskelemesi.',
    },
    {
      title: '60fps MP4 & 4:5 PDF',
      desc: 'WebCodecs ile 1080×1920 60fps video, QR kodlu LinkedIn PDF, toplu PNG ZIP ve OG kartı.',
    },
    {
      title: '#wrap= URL & CLI',
      desc: '20 slayta kadar 32KB URL hash paylaşımı, npx onewrap-cli ve Agent Skill desteği.',
    },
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
  bento: [
    {
      title: '15+ Sources',
      desc: 'GitHub, WhatsApp .txt, Claude Code .jsonl, Discogs CSV, npm, PyPI, AI Chat .zip, Strava & Spotify.',
    },
    {
      title: '100% Client-Side',
      desc: 'Raw files never leave your device; offline PWA and Share-Safe privacy masking.',
    },
    {
      title: '60fps MP4 & 4:5 PDF',
      desc: 'WebCodecs 1080×1920 60fps video, QR-coded LinkedIn PDF, batch PNG ZIP & OG card.',
    },
    {
      title: '#wrap= URL & CLI',
      desc: 'Up to 20 slides in a 32KB URL hash, npx onewrap-cli, and Agent Skill support.',
    },
  ],
  footerNote: 'OneWrap · MIT · Runs in your browser',
};

export function getLandingCopy(locale: Locale): LandingCopy {
  return locale === 'tr' ? TR_COPY : EN_COPY;
}
