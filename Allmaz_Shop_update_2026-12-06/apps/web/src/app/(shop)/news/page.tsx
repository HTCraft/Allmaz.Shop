import type { Metadata } from 'next';
import Link from 'next/link';
import NewsCard from '../../../components/NewsCard';
import { getNewsPage } from '../../../lib/news-api';

interface NewsPageProps {
  searchParams: Promise<{ page?: string }>;
}

const PAGE_SIZE = 12;

const pageNumber = (raw?: string) => Math.max(Number(raw ?? '1') || 1, 1);

export async function generateMetadata({ searchParams }: NewsPageProps): Promise<Metadata> {
  const page = pageNumber((await searchParams).page);
  return {
    title: page > 1 ? `Новости — страница ${page}` : 'Новости',
    description: 'Новости магазина: новинки, акции и события.',
    alternates: { canonical: page > 1 ? `/news?page=${page}` : '/news' },
  };
}

export default async function NewsListPage({ searchParams }: NewsPageProps) {
  const page = pageNumber((await searchParams).page);
  const data = await getNewsPage(page, PAGE_SIZE);

  return (
    <main className="py-4">
      <h1 className="mb-4">Новости</h1>

      {!data ? (
        <div className="alert alert-warning">Не удалось загрузить новости. Попробуйте позже.</div>
      ) : data.items.length === 0 ? (
        <p className="text-muted">Новостей пока нет.</p>
      ) : (
        <div className="row g-4">
          {data.items.map((item) => (
            <div className="col-12 col-sm-6 col-lg-4" key={item.id}>
              <NewsCard item={item} />
            </div>
          ))}
        </div>
      )}

      {data && data.pagination.totalPages > 1 && (
        <nav className="d-flex justify-content-between align-items-center mt-4" aria-label="Страницы новостей">
          {page > 1 ? (
            <Link
              className="btn btn-outline-secondary"
              href={page - 1 === 1 ? '/news' : `/news?page=${page - 1}`}
            >
              ← Новее
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted small">
            Страница {data.pagination.page} из {data.pagination.totalPages}
          </span>
          {page < data.pagination.totalPages ? (
            <Link className="btn btn-outline-secondary" href={`/news?page=${page + 1}`}>
              Старее →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </main>
  );
}
