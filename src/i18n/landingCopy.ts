import type { Locale } from './types';

export type SceneId =
  | 'hero'
  | 'big-stat'
  | 'heatmap'
  | 'comparison'
  | 'top-list'
  | 'sparkline'
  | 'quiz'
  | 'persona'
  | 'summary';

export interface LandingCopy {
  pageTitle: string;
  openStudio: string;
  nav: { scenes: string; sources: string; exports: string; faq: string };
  headlineLine1: string;
  headlineLine2: string;
  subtitle: string;
  tabsLabel: string;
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
  yearLabel: string;
  cta: string;
  loading: string;
  requestError: string;
  importError: string;
  dropTitle: string;
  dropHint: string;
  cliHint: string;
  copy: string;
  copied: string;
  watchDemo: string;
  openEditor: string;
  examplesTitle: string;
  examplesSubtitle: string;
  profilesTitle: string;
  profileRoles: { torvalds: string; sindresorhus: string; gaearon: string };
  samplesTitle: string;
  slideCount: string;
  scenesTitle: string;
  scenesSubtitle: string;
  scenes: Record<SceneId, { name: string; use: string }>;
  sourcesTitle: string;
  sourcesSubtitle: string;
  sourceColumns: { source: string; input: string; path: string };
  sources: Array<{ name: string; input: string; path: string }>;
  exportsTitle: string;
  exportsSubtitle: string;
  exports: Array<{ name: string; detail: string }>;
  faqTitle: string;
  faq: Array<{ question: string; answer: string }>;
  footerNote: string;
  footerLinks: {
    docs: string;
    changelog: string;
    security: string;
    license: string;
  };
}

const TR_COPY: LandingCopy = {
  pageTitle: 'OneWrap: Verinden 9:16 yıl özeti',
  openStudio: "Stüdyo'yu Aç",
  nav: { scenes: 'Sahneler', sources: 'Kaynaklar', exports: 'Çıktılar', faq: 'Sorular' },
  headlineLine1: 'Verinin yılı.',
  headlineLine2: 'Tek bağlantıda.',
  subtitle:
    'GitHub kullanıcı adını yaz ya da WhatsApp, Spotify veya yapay zeka sohbet dosyanı bırak. OneWrap bunu 9:16 hikayeye çevirir. Dosyaların tarayıcıda kalır.',
  tabsLabel: 'Veri kaynağı',
  tabs: {
    github: 'GitHub',
    npm: 'npm',
    pypi: 'PyPI',
    file: 'Dosya',
    cli: 'CLI',
  },
  placeholders: {
    github: 'kullanici-adi',
    npm: 'npm-kullanici-adi',
    pypi: 'paket1, paket2',
  },
  yearLabel: 'Yıl',
  cta: 'Oluştur',
  loading: 'Hazırlanıyor',
  requestError: 'Veri alınamadı. Bağlantını kontrol edip yeniden dene.',
  importError: 'Dosya okunamadı. Desteklenen bir dışa aktarım dosyası seç.',
  dropTitle: 'Dosyayı bırak veya seç',
  dropHint: 'WhatsApp .txt · AI sohbeti .zip/.json · Discogs, Spotify, Strava, Letterboxd',
  cliHint: 'Yerel Claude Code ve Codex günlüklerini kendi bilgisayarında tarar:',
  copy: 'Kopyala',
  copied: 'Kopyalandı',
  watchDemo: 'Demoyu izle',
  openEditor: 'Editörü aç',
  examplesTitle: 'Önce bir örnek izle',
  examplesSubtitle: 'Herhangi birini seç, hikaye hemen stüdyoda açılsın.',
  profilesTitle: "GitHub'dan canlı",
  profileRoles: {
    torvalds: "Linux ve Git'in yaratıcısı",
    sindresorhus: 'Açık kaynak npm geliştiricisi',
    gaearon: 'Redux ortak yazarı',
  },
  samplesTitle: 'Hazır hikayeler',
  slideCount: 'slayt',
  scenesTitle: 'Dokuz sahne',
  scenesSubtitle: 'Kaynağın verisine uyanlar seçilir. Hepsini stüdyoda düzenleyebilirsin.',
  scenes: {
    hero: { name: 'Giriş', use: 'Hikayeyi açar' },
    'big-stat': { name: 'Büyük sayı', use: 'Tek bir rakam' },
    heatmap: { name: 'Isı haritası', use: 'Gün ve saat ritmi' },
    comparison: { name: 'Karşılaştırma', use: 'Önce ve sonra' },
    'top-list': { name: 'Liste', use: 'En çok beş öğe' },
    sparkline: { name: 'Eğilim', use: 'Zamanla değişim' },
    quiz: { name: 'Tahmin', use: 'Cevaptan önce soru' },
    persona: { name: 'Arketip', use: 'Özellik puanları' },
    summary: { name: 'Özet', use: 'Paylaşım kartı' },
  },
  sourcesTitle: 'Ne verirsin, veri nereye gider',
  sourcesSubtitle:
    'Dosyalar tarayıcıda okunur. Herkese açık profiller doğrudan kendi sağlayıcısından istenir.',
  sourceColumns: { source: 'Kaynak', input: 'Girdi', path: 'Verinin yolu' },
  sources: [
    { name: 'GitHub', input: 'Kullanıcı adı, isteğe bağlı token', path: 'Tarayıcıdan GitHub API' },
    { name: 'npm, PyPI', input: 'Kullanıcı veya paket adı', path: 'Tarayıcıdan paket kayıtları' },
    { name: 'Dev.to', input: 'Kullanıcı adı', path: 'Tarayıcıdan dev.to API' },
    { name: 'Discogs', input: 'Kullanıcı adı veya koleksiyon CSV', path: 'Discogs API veya yalnızca tarayıcı' },
    { name: 'WhatsApp', input: 'Sohbet .txt dosyası', path: 'Yalnızca tarayıcı' },
    { name: 'ChatGPT, Claude, Gemini', input: '.zip veya .json dışa aktarımı', path: 'Yalnızca tarayıcı' },
    { name: 'Claude Code, Codex', input: 'npx onewrap-cli', path: 'Yalnızca bilgisayarın' },
    { name: 'Spotify, Strava, Apple Health', input: '.json, .csv veya .xml', path: 'Yalnızca tarayıcı' },
    { name: 'Goodreads, Letterboxd, Medium', input: '.csv veya .html', path: 'Yalnızca tarayıcı' },
  ],
  exportsTitle: 'Paylaşmaya hazır çıktılar',
  exportsSubtitle:
    'Share-Safe modu e-posta, bağlantı, tutar ve kullanıcı adlarını çıktı almadan önce maskeler.',
  exports: [
    { name: 'Video', detail: '1080×1920, 60 fps MP4. WebCodecs yoksa WebM.' },
    { name: 'Bağlantı', detail: 'Hikaye #wrap= parçasında taşınır. Hesap gerekmez.' },
    { name: 'PDF karusel', detail: 'LinkedIn için 4:5 sayfalar, sonda QR kod.' },
    { name: 'Görseller', detail: 'Tüm slaytlar PNG ZIP olarak, ayrıca 1200×630 OG kartı.' },
    { name: 'Gömme', detail: '?embed=1 ile yalnızca oynatıcı.' },
  ],
  faqTitle: 'Sık sorulanlar',
  faq: [
    {
      question: 'Verilerim bir sunucuya gidiyor mu?',
      answer:
        'Yüklediğin dosyalar tarayıcıda okunur ve OneWrap sunucusuna gönderilmez. GitHub, npm, PyPI, Dev.to ve Discogs kullanıcı adları ilgili hizmete doğrudan sorulur. Metinden hikaye üretirken bir model adresi ayarlarsan istemin o adrese gider.',
    },
    {
      question: 'Paylaşım bağlantısını kimler görebilir?',
      answer:
        'Bağlantıya sahip olan herkes. Hikaye bağlantının içinde sıkıştırılmış olarak durur, şifrelenmez. Kişisel bilgi içeriyorsa önce Share-Safe modunu aç.',
    },
    {
      question: 'Çevrimdışı çalışır mı?',
      answer:
        'Evet. İlk ziyaretten sonra oynatıcı, editör ve dosya içe aktarma internet olmadan çalışır. Canlı profil kaynakları bağlantı ister.',
    },
  ],
  footerNote: 'OneWrap, MIT lisanslı açık kaynak bir projedir.',
  footerLinks: {
    docs: 'Belgeler',
    changelog: 'Sürüm notları',
    security: 'Güvenlik',
    license: 'Lisans',
  },
};

const EN_COPY: LandingCopy = {
  pageTitle: 'OneWrap: Turn your data into a 9:16 year in review',
  openStudio: 'Open Studio',
  nav: { scenes: 'Scenes', sources: 'Sources', exports: 'Exports', faq: 'FAQ' },
  headlineLine1: 'Your year in data.',
  headlineLine2: 'One link.',
  subtitle:
    'Type a GitHub username, or drop a WhatsApp, Spotify, or AI chat export. OneWrap turns it into a 9:16 story. Your files stay in the browser.',
  tabsLabel: 'Data source',
  tabs: {
    github: 'GitHub',
    npm: 'npm',
    pypi: 'PyPI',
    file: 'File',
    cli: 'CLI',
  },
  placeholders: {
    github: 'username',
    npm: 'npm-handle',
    pypi: 'package1, package2',
  },
  yearLabel: 'Year',
  cta: 'Unwrap',
  loading: 'Loading',
  requestError: 'Could not fetch the data. Check your connection and try again.',
  importError: 'Could not read the file. Choose a supported export.',
  dropTitle: 'Drop a file or browse',
  dropHint: 'WhatsApp .txt · AI chat .zip/.json · Discogs, Spotify, Strava, Letterboxd',
  cliHint: 'Scans local Claude Code and Codex logs on your own machine:',
  copy: 'Copy',
  copied: 'Copied',
  watchDemo: 'Watch a demo',
  openEditor: 'Open the editor',
  examplesTitle: 'Watch one first',
  examplesSubtitle: 'Pick any of these and the story opens in the studio.',
  profilesTitle: 'Live from GitHub',
  profileRoles: {
    torvalds: 'Creator of Linux and Git',
    sindresorhus: 'Open source npm maintainer',
    gaearon: 'Co-author of Redux',
  },
  samplesTitle: 'Ready-made stories',
  slideCount: 'slides',
  scenesTitle: 'Nine scenes',
  scenesSubtitle: 'Each source uses the ones that fit its data. Edit all of them in the studio.',
  scenes: {
    hero: { name: 'Hero', use: 'Opens the story' },
    'big-stat': { name: 'Big stat', use: 'One number' },
    heatmap: { name: 'Heatmap', use: 'Day and hour rhythm' },
    comparison: { name: 'Comparison', use: 'Before and after' },
    'top-list': { name: 'Top list', use: 'Up to five items' },
    sparkline: { name: 'Sparkline', use: 'Change over time' },
    quiz: { name: 'Quiz', use: 'A guess, then the answer' },
    persona: { name: 'Persona', use: 'Trait scores' },
    summary: { name: 'Summary', use: 'The card you share' },
  },
  sourcesTitle: 'What you provide, where it goes',
  sourcesSubtitle:
    'Files are read in the browser. Public profiles are requested straight from their provider.',
  sourceColumns: { source: 'Source', input: 'Input', path: 'Data path' },
  sources: [
    { name: 'GitHub', input: 'Username, optional token', path: 'Browser to GitHub API' },
    { name: 'npm, PyPI', input: 'Handle or package names', path: 'Browser to package registries' },
    { name: 'Dev.to', input: 'Username', path: 'Browser to dev.to API' },
    { name: 'Discogs', input: 'Username or collection CSV', path: 'Discogs API, or browser only' },
    { name: 'WhatsApp', input: 'Chat .txt export', path: 'Browser only' },
    { name: 'ChatGPT, Claude, Gemini', input: '.zip or .json export', path: 'Browser only' },
    { name: 'Claude Code, Codex', input: 'npx onewrap-cli', path: 'Your machine only' },
    { name: 'Spotify, Strava, Apple Health', input: '.json, .csv, or .xml', path: 'Browser only' },
    { name: 'Goodreads, Letterboxd, Medium', input: '.csv or .html', path: 'Browser only' },
  ],
  exportsTitle: 'Exports ready to post',
  exportsSubtitle:
    'Share-Safe mode masks emails, links, amounts, and handles before anything is exported.',
  exports: [
    { name: 'Video', detail: '1080×1920 MP4 at 60 fps. WebM when WebCodecs is missing.' },
    { name: 'Link', detail: 'The story travels in the #wrap= fragment. No account.' },
    { name: 'PDF carousel', detail: '4:5 pages for LinkedIn with a QR code at the end.' },
    { name: 'Images', detail: 'Every slide in a PNG ZIP, plus a 1200×630 OG card.' },
    { name: 'Embed', detail: 'Add ?embed=1 to show the player alone.' },
  ],
  faqTitle: 'Questions',
  faq: [
    {
      question: 'Does my data go to a server?',
      answer:
        'Files you upload are read in the browser and are not sent to a OneWrap server. GitHub, npm, PyPI, Dev.to, and Discogs usernames are looked up directly with that service. If you configure a model endpoint for Prompt-to-Wrap, your prompt goes to that endpoint.',
    },
    {
      question: 'Who can see a share link?',
      answer:
        'Anyone who has it. The story is compressed inside the link, not encrypted. Turn on Share-Safe mode first if it contains personal details.',
    },
    {
      question: 'Does it work offline?',
      answer:
        'Yes. After the first visit the player, editor, and file imports work without a connection. Live profile sources still need one.',
    },
  ],
  footerNote: 'OneWrap is open source under the MIT license.',
  footerLinks: {
    docs: 'Docs',
    changelog: 'Changelog',
    security: 'Security',
    license: 'License',
  },
};

export function getLandingCopy(locale: Locale): LandingCopy {
  return locale === 'tr' ? TR_COPY : EN_COPY;
}
