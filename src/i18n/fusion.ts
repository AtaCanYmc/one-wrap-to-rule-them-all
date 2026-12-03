import type { Locale } from './types';

interface FusionCopy {
  heroKicker: string;
  heroSubtitle: string;
  summaryKicker: string;
  summaryTitle: string;
  summarySources: string;
  summarySlides: string;
}

export const FUSION_COPY: Record<Locale, FusionCopy> = {
  tr: {
    heroKicker: 'KAYNAK BİRLEŞİMİ',
    heroSubtitle: '{sources} kaynaklarından bir araya getirildi.',
    summaryKicker: 'BİRLEŞİK ÖZET',
    summaryTitle: 'Öne çıkanlar',
    summarySources: 'Kaynak',
    summarySlides: 'Slayt',
  },
  en: {
    heroKicker: 'SOURCE FUSION',
    heroSubtitle: 'Combined from {sources}.',
    summaryKicker: 'COMBINED SUMMARY',
    summaryTitle: 'Highlights',
    summarySources: 'Sources',
    summarySlides: 'Slides',
  },
  de: {
    heroKicker: 'QUELLEN-MIX',
    heroSubtitle: 'Zusammengestellt aus {sources}.',
    summaryKicker: 'GEMEINSAME ZUSAMMENFASSUNG',
    summaryTitle: 'Höhepunkte',
    summarySources: 'Quellen',
    summarySlides: 'Folien',
  },
  fr: {
    heroKicker: 'FUSION DES SOURCES',
    heroSubtitle: 'Réuni à partir de {sources}.',
    summaryKicker: 'RÉCAPITULATIF COMMUN',
    summaryTitle: 'À retenir',
    summarySources: 'Sources',
    summarySlides: 'Diapositives',
  },
  es: {
    heroKicker: 'FUSIÓN DE FUENTES',
    heroSubtitle: 'Combinado a partir de {sources}.',
    summaryKicker: 'RESUMEN CONJUNTO',
    summaryTitle: 'Lo más destacado',
    summarySources: 'Fuentes',
    summarySlides: 'Diapositivas',
  },
  it: {
    heroKicker: 'FUSIONE DELLE FONTI',
    heroSubtitle: 'Combinato da {sources}.',
    summaryKicker: 'RIEPILOGO UNIFICATO',
    summaryTitle: 'In evidenza',
    summarySources: 'Fonti',
    summarySlides: 'Diapositive',
  },
  ru: {
    heroKicker: 'ОБЪЕДИНЕНИЕ ИСТОЧНИКОВ',
    heroSubtitle: 'Объединено из источников: {sources}.',
    summaryKicker: 'ОБЩИЕ ИТОГИ',
    summaryTitle: 'Главное',
    summarySources: 'Источники',
    summarySlides: 'Слайды',
  },
  zh: {
    heroKicker: '多源融合',
    heroSubtitle: '整合自以下来源：{sources}。',
    summaryKicker: '综合摘要',
    summaryTitle: '重点内容',
    summarySources: '数据来源',
    summarySlides: '幻灯片',
  },
  ja: {
    heroKicker: 'ソースの統合',
    heroSubtitle: '{sources} のデータをまとめました。',
    summaryKicker: '統合サマリー',
    summaryTitle: 'ハイライト',
    summarySources: 'ソース',
    summarySlides: 'スライド',
  },
};
