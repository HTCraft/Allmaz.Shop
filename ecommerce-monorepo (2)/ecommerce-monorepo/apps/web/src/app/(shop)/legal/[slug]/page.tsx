import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSitePage } from '../../../../lib/site-api';

interface LegalPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: LegalPageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getSitePage(slug);
  if (!page) return { title: 'Страница не найдена', robots: { index: false, follow: false } };
  return { title: page.title, alternates: { canonical: `/legal/${page.slug}` } };
}

/** Страница из раздела «Страницы» админки (оферта, политика, доставка...). HTML готовит API, текст в нём экранирован */
export default async function LegalPage({ params }: LegalPageProps) {
  const { slug } = await params;
  const page = await getSitePage(slug);
  if (!page) notFound();

  return (
    <main className="py-4" style={{ maxWidth: 860 }}>
      <h1 className="mb-4">{page.title}</h1>
      <article dangerouslySetInnerHTML={{ __html: page.html }} />
      <p className="text-muted small mt-4">
        Редакция от {new Date(page.updatedAt).toLocaleDateString('ru-RU')}
      </p>
    </main>
  );
}
