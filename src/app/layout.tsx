import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import { getDictionary, getLocale } from '@/i18n/server';
import { I18nProvider } from '@/i18n/provider';
import { getTheme } from '@/lib/theme/server';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { getServerAppOrigin } from '@/lib/http/origin';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafaf9' },
    { media: '(prefers-color-scheme: dark)', color: '#0c0c0e' },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const origin = getServerAppOrigin();
  return {
    metadataBase: new URL(origin),
    title: {
      default: dict.meta.title,
      template: '%s · Rota',
    },
    description: dict.meta.description,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      siteName: 'Rota',
      title: dict.meta.title,
      description: dict.meta.description,
      url: '/',
      locale: locale === 'tr' ? 'tr_TR' : 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title: dict.meta.title,
      description: dict.meta.description,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [locale, theme] = await Promise.all([getLocale(), getTheme()]);

  return (
    <html
      lang={locale}
      data-theme={theme}
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} h-full ${theme === 'dark' ? 'dark' : ''}`}
    >
      <body className="min-h-full flex flex-col bg-[var(--bg)] text-[var(--ink)] antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-[var(--btn-primary-bg)] focus:px-3.5 focus:py-2 focus:text-xs focus:font-semibold focus:text-[var(--btn-primary-ink)] focus:shadow-lg"
        >
          {locale === 'tr' ? 'Ana içeriğe geç' : 'Skip to main content'}
        </a>
        <ThemeProvider initialTheme={theme}>
          <I18nProvider initialLocale={locale}>{children}</I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
