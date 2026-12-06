import type { Metadata } from 'next';
import { getSiteSettings, telHref } from '../../../lib/site-api';

export const metadata: Metadata = {
  title: 'Контакты',
  description: 'Адрес магазина, телефоны, email и время работы.',
  alternates: { canonical: '/contacts' },
};

/** Все данные — из раздела «Настройки сайта» админки; пустые поля на странице не показываются */
export default async function ContactsPage() {
  const s = await getSiteSettings();

  const socials = [
    { url: s?.vkUrl, icon: 'bi-vk', label: 'VK' },
    { url: s?.telegramUrl, icon: 'bi-telegram', label: 'Telegram' },
    { url: s?.whatsappUrl, icon: 'bi-whatsapp', label: 'WhatsApp' },
    { url: s?.youtubeUrl, icon: 'bi-youtube', label: 'YouTube' },
  ].filter((x): x is { url: string; icon: string; label: string } => Boolean(x.url));

  const hasPhones = Boolean(s?.phone || s?.phone2);
  const hasRequisites = Boolean(s?.legalName || s?.inn || s?.ogrn || s?.legalAddress || s?.requisites);
  const hasAnything = Boolean(s?.storeAddress || hasPhones || s?.email || socials.length || hasRequisites);

  if (!hasAnything) {
    return (
      <main className="py-4">
        <h1 className="mb-4">Контакты</h1>
        <p className="text-muted">Контактная информация скоро появится.</p>
      </main>
    );
  }

  return (
    <main className="py-4">
      <h1 className="mb-4">Контакты</h1>

      <div className="row g-4">
        <div className="col-md-6">
          <div className="card h-100 shadow-sm">
            <div className="card-body">
              <h2 className="h5 mb-4">Как с нами связаться</h2>

              {s?.storeAddress && (
                <div className="d-flex mb-3">
                  <i className="bi bi-geo-alt fs-4 text-primary me-3" />
                  <div>
                    <div className="fw-semibold">Адрес магазина</div>
                    <div className="text-muted">{s.storeAddress}</div>
                    {s.workingHours && (
                      <div className="text-muted small" style={{ whiteSpace: 'pre-line' }}>
                        {s.workingHours}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {hasPhones && (
                <div className="d-flex mb-3">
                  <i className="bi bi-telephone fs-4 text-primary me-3" />
                  <div>
                    <div className="fw-semibold">Телефоны</div>
                    {s?.phone && (
                      <div className="text-muted">
                        <a href={telHref(s.phone)} className="text-reset text-decoration-none">
                          {s.phone}
                        </a>
                        {s.phoneNote && <> — {s.phoneNote}</>}
                      </div>
                    )}
                    {s?.phone2 && (
                      <div className="text-muted">
                        <a href={telHref(s.phone2)} className="text-reset text-decoration-none">
                          {s.phone2}
                        </a>
                        {s.phone2Note && <> — {s.phone2Note}</>}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {s?.email && (
                <div className="d-flex mb-4">
                  <i className="bi bi-envelope fs-4 text-primary me-3" />
                  <div>
                    <div className="fw-semibold">Email</div>
                    <div className="text-muted">
                      <a href={`mailto:${s.email}`} className="text-reset text-decoration-none">
                        {s.email}
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {socials.length > 0 && (
                <>
                  <h2 className="h5 mb-3">Мы в соцсетях</h2>
                  <div className="d-flex flex-wrap gap-2">
                    {socials.map((x) => (
                      <a
                        key={x.label}
                        href={x.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline-primary btn-sm d-flex align-items-center gap-1"
                      >
                        <i className={`bi ${x.icon}`} /> {x.label}
                      </a>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="col-md-6">
          {s?.storeAddress ? (
            <div className="card h-100 shadow-sm">
              <div className="card-body p-0 d-flex flex-column h-100">
                <iframe
                  title="Карта расположения магазина"
                  src={`https://yandex.ru/map-widget/v1/?text=${encodeURIComponent(s.storeAddress)}`}
                  width="100%"
                  height="100%"
                  style={{ border: 0, minHeight: 320 }}
                  loading="lazy"
                />
              </div>
            </div>
          ) : null}
        </div>

        {hasRequisites && (
          <div className="col-12">
            <div className="card shadow-sm">
              <div className="card-body">
                <h2 className="h5 mb-3">Реквизиты</h2>
                <dl className="row mb-0">
                  {s?.legalName && (
                    <>
                      <dt className="col-sm-3">Наименование</dt>
                      <dd className="col-sm-9">{s.legalName}</dd>
                    </>
                  )}
                  {s?.inn && (
                    <>
                      <dt className="col-sm-3">ИНН</dt>
                      <dd className="col-sm-9">{s.inn}</dd>
                    </>
                  )}
                  {s?.ogrn && (
                    <>
                      <dt className="col-sm-3">ОГРН / ОГРНИП</dt>
                      <dd className="col-sm-9">{s.ogrn}</dd>
                    </>
                  )}
                  {s?.legalAddress && (
                    <>
                      <dt className="col-sm-3">Юридический адрес</dt>
                      <dd className="col-sm-9">{s.legalAddress}</dd>
                    </>
                  )}
                  {s?.requisites && (
                    <>
                      <dt className="col-sm-3">Банковские реквизиты</dt>
                      <dd className="col-sm-9" style={{ whiteSpace: 'pre-line' }}>
                        {s.requisites}
                      </dd>
                    </>
                  )}
                </dl>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
