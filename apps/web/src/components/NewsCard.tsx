import Link from 'next/link';
import { NewsCardData, formatNewsDate } from '../lib/news-api';

/**
 * Карточка новости. `large` — крупная (две свежие новости на главной),
 * `tile` — компактная (плитка по три в ряд и страница «Все новости»).
 */
export default function NewsCard({
  item,
  variant = 'tile',
}: {
  item: NewsCardData;
  variant?: 'large' | 'tile';
}) {
  const large = variant === 'large';

  return (
    <article className="card h-100 shadow-sm position-relative">
      {item.imageUrl ? (
        <img
          src={item.imageUrl}
          alt=""
          className="card-img-top"
          loading="lazy"
          style={{ aspectRatio: large ? '16 / 8' : '16 / 9', objectFit: 'cover' }}
        />
      ) : (
        <div
          className="card-img-top bg-light d-flex align-items-center justify-content-center text-muted"
          style={{ aspectRatio: large ? '16 / 8' : '16 / 9' }}
          aria-hidden="true"
        >
          Новости
        </div>
      )}
      <div className="card-body">
        <time className="text-muted small" dateTime={item.publishedAt}>
          {formatNewsDate(item.publishedAt)}
        </time>
        <h3 className={`${large ? 'h4' : 'h6'} mt-1 mb-2`}>
          <Link href={`/news/${item.slug}`} className="text-decoration-none text-reset stretched-link">
            {item.title}
          </Link>
        </h3>
        {item.summary && (
          <p
            className={`text-muted mb-0 ${large ? '' : 'small'}`}
            style={{
              display: '-webkit-box',
              WebkitLineClamp: large ? 4 : 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {item.summary}
          </p>
        )}
      </div>
    </article>
  );
}
