'use client';

import { useEffect, useState } from 'react';
import { SitePageSummary, getSitePages } from './site-api';

/** Опубликованные юридические страницы (для согласия на оформлении заказа и регистрации) */
export function useLegalPages() {
  const [pages, setPages] = useState<SitePageSummary[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getSitePages()
      .then(setPages)
      .finally(() => setLoaded(true));
  }, []);

  return {
    loaded,
    offer: pages.find((p) => p.slug === 'offer'),
    privacy: pages.find((p) => p.slug === 'privacy'),
  };
}
