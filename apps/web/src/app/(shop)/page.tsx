import type { Metadata } from 'next';
import Link from 'next/link';
import { getCarousel } from '../../lib/carousel-api';
import { getHomeNews } from '../../lib/news-api';
import NewsCard from '../../components/NewsCard';
import ProductCarousel from '../../components/ProductCarousel';
import JsonLd from '../../components/JsonLd';
import { getSiteName, getSiteUrl } from '../../lib/seo';
import { getSiteSettings } from '../../lib/site-api';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default async function HomePage() {
  const carousel = await getCarousel().catch(() => null);
  const news = await getHomeNews();
  const settings = await getSiteSettings();
  const siteName = settings?.shopName || getSiteName();
  const siteUrl = await getSiteUrl();

  return (
    <main className="py-4">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Organization',
              '@id': `${siteUrl}/#organization`,
              name: siteName,
              url: siteUrl,
              ...(settings?.legalName ? { legalName: settings.legalName } : {}),
              ...(settings?.phone ? { telephone: settings.phone } : {}),
              ...(settings?.email ? { email: settings.email } : {}),
              ...(settings?.storeAddress
                ? { address: { '@type': 'PostalAddress', streetAddress: settings.storeAddress } }
                : {}),
            },
            {
              '@type': 'WebSite',
              '@id': `${siteUrl}/#website`,
              url: siteUrl,
              name: siteName,
              inLanguage: 'ru-RU',
              publisher: { '@id': `${siteUrl}/#organization` },
              // Поисковая строка сайта в выдаче
              potentialAction: {
                '@type': 'SearchAction',
                target: `${siteUrl}/catalog?search={search_term_string}`,
                'query-input': 'required name=search_term_string',
              },
            },
          ],
        }}
      />
      {/* Единственный h1 страницы остаётся для поисковиков и экранных дикторов, но не занимает место */}
      <h1 className="visually-hidden">{siteName}</h1>

      {carousel && <ProductCarousel data={carousel} />}

      {news && news.latest.length > 0 && (
        <section className="mb-4" aria-labelledby="home-news-heading">
          <div className="d-flex justify-content-between align-items-baseline mb-3">
            <h2 id="home-news-heading" className="h3 mb-0">
              Новости
            </h2>
            <Link href="/news">Все новости</Link>
          </div>

          {/* Две самые свежие — крупно, в две колонки */}
          <div className="row g-4 mb-4">
            {news.latest.map((item) => (
              <div className="col-12 col-md-6" key={item.id}>
                <NewsCard item={item} variant="large" />
              </div>
            ))}
          </div>

          {/* Более старые — плиткой в три колонки (на узких экранах колонок меньше) */}
          {news.older.length > 0 && (
            <div className="row g-4">
              {news.older.map((item) => (
                <div className="col-12 col-sm-6 col-lg-4" key={item.id}>
                  <NewsCard item={item} />
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
