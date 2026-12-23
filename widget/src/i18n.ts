export type WidgetLang = 'en' | 'tr';

export interface WidgetStrings {
  launcher: string;
  titleFallback: string;
  changelogTab: string;
  feedbackTab: string;
  emptyChangelog: string;
  titleLabel: string;
  titlePlaceholder: string;
  descLabel: string;
  descPlaceholder: string;
  categoryLabel: string;
  catFeature: string;
  catBug: string;
  catImprovement: string;
  catIntegration: string;
  emailLabel: string;
  emailPlaceholder: string;
  submit: string;
  submitting: string;
  success: string;
  error: string;
  close: string;
  poweredBy: string;
  labelNew: string;
  labelImproved: string;
  labelFixed: string;
}

export const WIDGET_DICT: Record<WidgetLang, WidgetStrings> = {
  en: {
    launcher: 'Feedback',
    titleFallback: 'Product Updates',
    changelogTab: 'Updates',
    feedbackTab: 'Feedback',
    emptyChangelog: 'No releases published yet.',
    titleLabel: 'Title',
    titlePlaceholder: 'What should we improve?',
    descLabel: 'Details',
    descPlaceholder: 'Share context or steps to reproduce...',
    categoryLabel: 'Category',
    catFeature: 'Feature',
    catBug: 'Bug',
    catImprovement: 'Improvement',
    catIntegration: 'Integration',
    emailLabel: 'Email (optional)',
    emailPlaceholder: 'you@company.com',
    submit: 'Send feedback',
    submitting: 'Sending...',
    success: 'Thanks! Your feedback was received.',
    error: 'Could not send feedback. Please try again.',
    close: 'Close',
    poweredBy: 'Powered by Rota',
    labelNew: 'New',
    labelImproved: 'Improved',
    labelFixed: 'Fixed',
  },
  tr: {
    launcher: 'Geri Bildirim',
    titleFallback: 'Ürün Güncellemeleri',
    changelogTab: 'Yenilikler',
    feedbackTab: 'Geri Bildirim',
    emptyChangelog: 'Henüz yayınlanmış sürüm yok.',
    titleLabel: 'Başlık',
    titlePlaceholder: 'Neyi geliştirmeliyiz?',
    descLabel: 'Detaylar',
    descPlaceholder: 'Bağlamı veya adımları paylaş...',
    categoryLabel: 'Kategori',
    catFeature: 'Özellik',
    catBug: 'Hata',
    catImprovement: 'İyileştirme',
    catIntegration: 'Entegrasyon',
    emailLabel: 'E-posta (opsiyonel)',
    emailPlaceholder: 'sen@sirket.com',
    submit: 'Gönder',
    submitting: 'Gönderiliyor...',
    success: 'Teşekkürler! Geri bildirimin iletildi.',
    error: 'Gönderilemedi. Lütfen tekrar dene.',
    close: 'Kapat',
    poweredBy: 'Rota ile güçlendirildi',
    labelNew: 'Yeni',
    labelImproved: 'İyileştirildi',
    labelFixed: 'Düzeltildi',
  },
};

export function resolveWidgetLang(attr: string | null | undefined): WidgetLang {
  if (attr === 'tr') return 'tr';
  if (attr === 'en') return 'en';
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('tr')) {
    return 'tr';
  }
  return 'en';
}
