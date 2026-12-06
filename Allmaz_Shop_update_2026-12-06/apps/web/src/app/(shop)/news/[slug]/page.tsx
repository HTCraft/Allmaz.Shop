import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import JsonLd from '../../../../components/JsonLd';
import { formatNewsDate, getNewsItem } from '../../../../lib/news-api';
import { getSiteName, getSiteUrl } from '../../../../lib/seo';

interface NewsItemPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: NewsItemPageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = await getNewsItem(slug);
  if (!item) return { title: 'Новость не найдена', robots: { index: false, follow: false } };

  return {
    title: item.title,
    description: item.summary || undefined,
    alternates: { canonical: `/news/${item.slug}` },
    openGraph: {
      type: 'article',
      title: item.title,
      description: item.summary || undefined,
      publishedTime: item.publishedAt,
      images: item.imageUrl ? [item.imageUrl] : undefined,
    },
  };
}

/** Страница новости из раздела «Новости» админки. HTML готовит API, текст в нём экранирован */
export default async function NewsItemPage({ params }: NewsItemPageProps) {
  const { slug } = await params;
  const item = await getNewsItem(slug);
  if (!item) notFound();

  const siteUrl = await getSiteUrl();

  return (
    <main className="py-4" style={{ maxWidth: 860 }}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: item.title,
          datePublished: item.publishedAt,
          dateModified: item.updatedAt,
          mainEntityOfPage: `${siteUrl}/news/${item.slug}`,
          ...(item.imageUrl ? { image: [item.imageUrl] } : {}),
          ...(item.summary ? { description: item.summary } : {}),
          publisher: { '@type': 'Organization', name: getSiteName(), url: siteUrl },
        }}
      />

      <p className="mb-2">
        <Link href="/news" className="text-decoration-none">
          ← Все новости
        </Link>
      </p>
      <h1 className="mb-2">{item.title}</h1>
      <time className="text-muted" dateTime={item.publishedAt}>
        {formatNewsDate(item.publishedAt)}
      </time>

      {item.imageUrl && (
        <img src={item.imageUrl} alt="" className="img-fluid rounded shadow-sm w-100 mt-3" />
      )}

      <article className="mt-4" dangerouslySetInnerHTML={{ __html: item.html }} />
    </main>
  );
}
