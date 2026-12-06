'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { adminApi, AdminSitePage, SitePageList, SitePagePreview } from '../../../lib/admin-api';

interface FormState {
  title: string;
  slug: string;
  content: string;
  isPublished: boolean;
  sortOrder: string;
}

const EMPTY: FormState = { title: '', slug: '', content: '', isPublished: false, sortOrder: '100' };

export default function AdminSitePagesPage() {
  const [data, setData] = useState<SitePageList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [preview, setPreview] = useState<SitePagePreview | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function load() {
    return adminApi
      .listSitePages()
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'Не удалось загрузить страницы'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  const labelOf = (key: string) => data?.placeholders.find((p) => p.key === key)?.label ?? key;

  function startNew() {
    setForm(EMPTY);
    setPreview(null);
    setFormError(null);
    setEditingId('new');
  }

  function startEdit(p: AdminSitePage) {
    setForm({ title: p.title, slug: p.slug, content: p.content, isPublished: p.isPublished, sortOrder: String(p.sortOrder) });
    setPreview(null);
    setFormError(null);
    setEditingId(p.id);
  }

  function insertPlaceholder(key: string) {
    const el = textareaRef.current;
    const token = `{{${key}}}`;
    if (!el) {
      setForm((f) => ({ ...f, content: f.content + token }));
      return;
    }
    const start = el.selectionStart ?? form.content.length;
    const end = el.selectionEnd ?? start;
    const next = form.content.slice(0, start) + token + form.content.slice(end);
    setForm({ ...form, content: next });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  }

  async function handlePreview() {
    setPreviewing(true);
    setFormError(null);
    try {
      setPreview(await adminApi.previewSitePage(form.content));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Не удалось построить предпросмотр');
    } finally {
      setPreviewing(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    const payload = {
      title: form.title,
      slug: form.slug,
      content: form.content,
      isPublished: form.isPublished,
      sortOrder: Number(form.sortOrder) || 0,
    };
    try {
      if (editingId === 'new') await adminApi.createSitePage(payload);
      else if (editingId) await adminApi.updateSitePage(editingId, payload);
      setEditingId(null);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Не удалось сохранить страницу');
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(p: AdminSitePage) {
    try {
      await adminApi.updateSitePage(p.id, { isPublished: !p.isPublished });
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Не удалось изменить статус');
    }
  }

  async function handleDelete(p: AdminSitePage) {
    if (!confirm(`Удалить страницу «${p.title}»? Ссылки на неё перестанут работать.`)) return;
    try {
      await adminApi.deleteSitePage(p.id);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Не удалось удалить страницу');
    }
  }

  if (loading) return <p className="text-muted">Загрузка...</p>;
  if (!data) return <div className="alert alert-danger">{error ?? 'Страницы недоступны'}</div>;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Страницы</h1>
        {editingId === null && (
          <button className="btn btn-primary" onClick={startNew}>
            Новая страница
          </button>
        )}
      </div>

      <div className="alert alert-info">
        Стандартные страницы (оферта, политика конфиденциальности, доставка, возврат) созданы как <b>шаблоны-черновики</b>:
        они не показываются на сайте, пока вы их не проверите и не опубликуете. Места, которые нужно заполнить,
        помечены <code>[УКАЖИТЕ …]</code> — пока пометки остаются, публикация невозможна. Шаблоны — отправная
        точка, а не юридическая консультация: сверьте их с юристом.
      </div>

      {editingId !== null && (
        <div className="card mb-4">
          <div className="card-body">
            <h2 className="h5 mb-3">{editingId === 'new' ? 'Новая страница' : 'Редактирование страницы'}</h2>
            <form onSubmit={handleSave}>
              <div className="row g-3">
                <div className="col-md-5">
                  <label className="form-label">Заголовок</label>
                  <input className="form-control" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={200} />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Адрес страницы</label>
                  <div className="input-group">
                    <span className="input-group-text">/legal/</span>
                    <input className="form-control" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Латиница в нижнем регистре, цифры, дефисы" />
                  </div>
                </div>
                <div className="col-md-3">
                  <label className="form-label">Порядок в подвале</label>
                  <input className="form-control" inputMode="numeric" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
                </div>

                <div className="col-12">
                  <label className="form-label">Текст</label>
                  <div className="mb-2 d-flex flex-wrap gap-1 align-items-center">
                    <span className="small text-muted me-1">Вставить из настроек:</span>
                    {data.placeholders.map((ph) => (
                      <button key={ph.key} type="button" className="btn btn-outline-secondary btn-sm py-0" title={ph.label} onClick={() => insertPlaceholder(ph.key)}>
                        {ph.label}
                      </button>
                    ))}
                  </div>
                  <textarea
                    ref={textareaRef}
                    className="form-control font-monospace"
                    rows={18}
                    value={form.content}
                    onChange={(e) => setForm({ ...form, content: e.target.value })}
                    required
                  />
                  <details className="form-text mt-1">
                    <summary>Как оформлять текст</summary>
                    <pre className="mb-0 small">{`# Заголовок раздела
## Подраздел
Абзацы разделяйте пустой строкой.
- пункт списка
1. нумерованный пункт
**жирный**, *курсив*, [ссылка](https://example.com), [другая страница](/legal/offer)
---  (горизонтальная линия)
{{phone}} — подстановка из «Настройки сайта»`}</pre>
                  </details>
                </div>

                <div className="col-12">
                  <div className="form-check">
                    <input type="checkbox" className="form-check-input" id="page-published" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />
                    <label className="form-check-label" htmlFor="page-published">Опубликована (видна на сайте и в подвале)</label>
                  </div>
                </div>
              </div>

              {formError && <div className="alert alert-danger py-2 mt-3 mb-0">{formError}</div>}

              {preview && (
                <div className="card mt-3">
                  <div className="card-header d-flex justify-content-between">
                    <span>Предпросмотр</span>
                    <button type="button" className="btn-close" aria-label="Закрыть" onClick={() => setPreview(null)} />
                  </div>
                  <div className="card-body">
                    {preview.hasTodo && (
                      <div className="alert alert-warning py-2">Остались пометки «[УКАЖИТЕ …]» — такую страницу нельзя опубликовать.</div>
                    )}
                    {preview.missingSettings.length > 0 && (
                      <div className="alert alert-warning py-2">
                        Не заполнено в <Link href="/admin/settings">настройках сайта</Link> (на странице будет «—»):{' '}
                        {preview.missingSettings.map(labelOf).join(', ')}.
                      </div>
                    )}
                    <article dangerouslySetInnerHTML={{ __html: preview.html }} />
                  </div>
                </div>
              )}

              <div className="mt-3 d-flex gap-2">
                <button className="btn btn-success" disabled={saving}>{saving ? 'Сохраняем...' : 'Сохранить'}</button>
                <button type="button" className="btn btn-outline-primary" onClick={handlePreview} disabled={previewing || !form.content}>
                  {previewing ? 'Строим...' : 'Предпросмотр'}
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setEditingId(null)}>Отмена</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-body table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Страница</th>
                <th>Статус</th>
                <th>Что нужно сделать</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.items.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="fw-bold">{p.title}</div>
                    <div className="small text-muted">
                      {p.isPublished ? <a href={`/legal/${p.slug}`} target="_blank" rel="noreferrer">/legal/{p.slug}</a> : <>/legal/{p.slug}</>}
                    </div>
                  </td>
                  <td>
                    {p.isPublished ? <span className="badge text-bg-success">Опубликована</span> : <span className="badge text-bg-secondary">Черновик</span>}
                  </td>
                  <td className="small">
                    {p.hasTodo && <div className="text-warning-emphasis">Заполнить места «[УКАЖИТЕ …]» в тексте</div>}
                    {p.missingSettings.length > 0 && (
                      <div className="text-muted">
                        Нет в <Link href="/admin/settings">настройках</Link>: {p.missingSettings.map(labelOf).join(', ')}
                      </div>
                    )}
                    {!p.hasTodo && p.missingSettings.length === 0 && <span className="text-success">Готова</span>}
                  </td>
                  <td className="text-end text-nowrap">
                    <button className="btn btn-sm btn-outline-secondary me-2" onClick={() => togglePublish(p)} disabled={!p.isPublished && p.hasTodo} title={!p.isPublished && p.hasTodo ? 'Сначала заполните пометки «[УКАЖИТЕ …]»' : undefined}>
                      {p.isPublished ? 'Скрыть' : 'Опубликовать'}
                    </button>
                    <button className="btn btn-sm btn-outline-secondary me-2" onClick={() => startEdit(p)}>Изменить</button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(p)}>Удалить</button>
                  </td>
                </tr>
              ))}
              {data.items.length === 0 && (
                <tr><td colSpan={4} className="text-center text-muted py-4">Страниц пока нет</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
