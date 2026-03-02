import { NextIntlClientProvider, hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { getMessages } from "next-intl/server";
import { locales, localeConfig } from "@/i18n/config";
import { Toaster } from "@/components/ui/toaster";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) notFound();

  const messages = await getMessages();
  const dir = localeConfig[locale as keyof typeof localeConfig]?.dir ?? "ltr";

  return (
    <NextIntlClientProvider messages={messages} locale={locale}>
      <div dir={dir} lang={locale} className="contents">
        {children}
        <Toaster />
      </div>
    </NextIntlClientProvider>
  );
}
