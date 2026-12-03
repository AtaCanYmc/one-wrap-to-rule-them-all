export type Locale = 'en' | 'tr' | 'de' | 'fr' | 'es' | 'it' | 'ru' | 'zh' | 'ja';

export const LOCALES: Array<{ id: Locale; label: string }> = [
  { id: 'tr', label: 'Türkçe' },
  { id: 'en', label: 'English' },
  { id: 'de', label: 'Deutsch' },
  { id: 'fr', label: 'Français' },
  { id: 'es', label: 'Español' },
  { id: 'it', label: 'Italiano' },
  { id: 'ru', label: 'Русский' },
  { id: 'zh', label: '中文' },
  { id: 'ja', label: '日本語' },
];

export interface Messages {
  selectSample: string;
  customProject: string;
  selectTheme: string;
  selectLanguage: string;
  mp4: string;
  mp4Error: string;
  share: string;
  copied: string;
  edit: string;
  paused: string;
  pause: string;
  play: string;
  mute: string;
  unmute: string;
  goToSlide: string;
  editorTitle: string;
  closeEditor: string;
  aiSection: string;
  aiPlaceholder: string;
  aiGenerate: string;
  aiGenerating: string;
  aiRemoteSuccess: string;
  aiLocalSuccess: string;
  aiError: string;
  samplesLabel: string;
  themeLabel: string;
  slidesLabel: string;
  addComparison: string;
  addStat: string;
  deleteSlide: string;
  jsonLabel: string;
  applyJson: string;
  jsonSyntaxError: string;
  schemaError: string;
  tapToContinue: string;
  downloadPng: string;
  preparing: string;
  downloaded: string;
  importLabel: string;
  importButton: string;
  importSuccess: string;
  importError: string;
  customThemeLabel: string;
  bgLabel: string;
  accentLabel: string;
  resetTheme: string;
  brandKitLabel: string;
  brandNamePlaceholder: string;
  brandLogoButton: string;
  ogCardButton: string;
  ogCardError: string;
  stepSource: string;
  stepDesign: string;
  stepSlides: string;
  stepExport: string;
  stepPrev: string;
  stepNext: string;
  githubLabel: string;
  githubPlaceholder: string;
  githubButton: string;
  githubLoading: string;
  githubModalHint: string;
  githubPatCreate: string;
  replace: string;
  smartMerge: string;
  append: string;
  importTarget: string;
  slideBudget: string;
  hashCapWarning: string;
  undoMergeHint: string;
  fusionSources: string;
  applyFusion: string;
  cancelFusion: string;
  droppedSlides: string;
  whatsappButton: string;
  whatsappModalTitle: string;
  whatsappStep1: string;
  whatsappStep2: string;
  whatsappStep3: string;
  whatsappDropzone: string;
  byokHint: string;
  byokBaseUrl: string;
  byokModel: string;
  byokApiKey: string;
  seoDescription: string;
  importModalTitle: string;
  importCsvHint: string;
  importJsonHint: string;
  importDropzone: string;
  undoLabel: string;
  redoLabel: string;
  durationLabel: string;
  moveUpLabel: string;
  moveDownLabel: string;
  editSlideLabel: string;
  githubPatPlaceholder: string;
  sourceSpotify: string;
  sourceReading: string;
  sourceFitness: string;
  spotifyHint: string;
  readingHint: string;
  fitnessHint: string;
  exportZipButton: string;
  exportAudioLabel: string;
  exportAudioNone: string;
  exportAudioSfx: string;
  exportAudioFile: string;
  exportAudioPick: string;
  copyEmbedButton: string;
  exportPackButton: string;
  safeZoneLabel: string;
  safeZoneOff: string;
  safeZoneUniversal: string;
  safeZoneWarning: string;
  soundtrackLabel: string;
  soundtrackAuto: string;
  soundtrackOff: string;
}
