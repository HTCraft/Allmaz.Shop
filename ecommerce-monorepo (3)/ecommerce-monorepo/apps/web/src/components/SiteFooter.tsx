import Link from 'next/link';
import { getSitePages, getSiteSettings, telHref } from '../lib/site-api';
import { getSiteName } from '../lib/seo';

/** Подвал сайта: контакты, реквизиты и ссылки на опубликованные страницы — всё из настроек сайта */
export default async function SiteFooter() {
  const [settings, pages] = await Promise.all([getSiteSettings(), getSitePages()]);
  const shopName = settings?.shopName || getSiteName();
  const hasContacts = Boolean(
    settings?.phone || settings?.phone2 || settings?.email || settings?.storeAddress,
  );
  const hasRequisites = Boolean(settings?.legalName || settings?.inn || settings?.ogrn);

  return (
    <footer className="bg-dark text-light mt-5 py-4">
      <div className="container">
        <div className="row g-4">
          <div className="col-md-4">
            <div className="h5 mb-2">{shopName}</div>
            {hasRequisites && (
              <div className="small text-secondary">
                {settings?.legalName && <div>{settings.legalName}</div>}
                {settings?.inn && <div>ИНН {settings.inn}</div>}
                {settings?.ogrn && <div>ОГРН {settings.ogrn}</div>}
              </div>
            )}
          </div>

          {hasContacts && (
            <div className="col-md-4">
              <div className="fw-semibold mb-2">Контакты</div>
              <ul className="list-unstyled small mb-0">
                {settings?.phone && (
                  <li>
                    <a href={telHref(settings.phone)} className="text-light text-decoration-none">
                      {settings.phone}
                    </a>
                    {settings.phoneNote && <span className="text-secondary"> — {settings.phoneNote}</span>}
                  </li>
                )}
                {settings?.phone2 && (
                  <li>
                    <a href={telHref(settings.phone2)} className="text-light text-decoration-none">
                      {settings.phone2}
                    </a>
                    {settings.phone2Note && <span className="text-secondary"> — {settings.phone2Note}</span>}
                  </li>
                )}
                {settings?.email && (
                  <li>
                    <a href={`mailto:${settings.email}`} className="text-light text-decoration-none">
                      {settings.email}
                    </a>
                  </li>
                )}
                {settings?.storeAddress && <li className="text-secondary">{settings.storeAddress}</li>}
                {settings?.workingHours && (
                  <li className="text-secondary" style={{ whiteSpace: 'pre-line' }}>
                    {settings.workingHours}
                  </li>
                )}
              </ul>
            </div>
          )}

          <div className="col-md-4">
            <div className="fw-semibold mb-2">Информация</div>
            <ul className="list-unstyled small mb-0">
              <li>
                <Link href="/contacts" className="text-light text-decoration-none">
                  Контакты
                </Link>
              </li>
              {pages.map((p) => (
                <li key={p.slug}>
                  <Link href={`/legal/${p.slug}`} className="text-light text-decoration-none">
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <hr className="border-secondary my-3" />
        <div className="small text-secondary">
          © {new Date().getFullYear()} {settings?.legalName || shopName}
        </div>
      </div>
    </footer>
  );
}
