'use client';

import { useEffect, useRef, useState } from 'react';
import { adminApi, AdminNews, AdminNewsStatus, NewsInput, Pagination } from '../../../lib/admin-api';
import AdminPagination from '../../../components/AdminPagination';

interface FormState {
  title: string;
  slug: string;
  summary: string;
  content: string;
  imageUrl: string; // значение для сохранения (ссылка или /uploads/...)
  imageSrc: string; // адрес для предпросмотра
  isPublished: boolean;
  publishedAt: string; // значение для <input type="datetime-local">, местное время
}

/** ISO → «2026-12-06T15:30» в часовом поясе браузера */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const emptyForm = (): FormState => ({
  title: '',
  slug: '',
  summary: '',
  content: '',
  imageUrl: '',
  imageSrc: '',
  isPublished: true,
  publishedAt: toLocalInput(new Date().toISOString()),
});

function toForm(n: AdminNews): FormState {
  return {
    title: n.title,
    slug: n.slug,
    summary: n.summary ?? '',
    content: n.content,
    imageUrl: n.imageUrl ?? '',
    imageSrc: n.imageSrc ?? '',
    isPublished: n.isPublished,
    publishedAt: toLocalInput(n.publishedAt),
  };
}

const STATUS: Record<AdminNewsStatus, { label: string; className: string }> = {
  published: { label: 'Опубликована', className: 'text-bg-success' },
  scheduled: { label: 'Отложена', className: 'text-bg-info' },
  draft: { label: 'Черновик', className: 'text-bg-secondary' },
};

export default function AdminNewsPage() {
  const [items, setItems] = useState<AdminNews[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  function load() {
    setLoading(true);
    adminApi
      .listNews({ page, search: search || undefined })
      .then((res) => {
        setItems(res.items);
        setPagination(res.pagination);
        setError(null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, [page, search]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function startCreate() {
    setForm(emptyForm());
    setFormError(null);
    setEditingId('new');
  }

  function startEdit(n: AdminNews) {
    setForm(toForm(n));
    setFormError(null);
    setEditingId(n.id);
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setFormError(null);
    try {
      const res = await adminApi.uploadNewsImage(file);
      setForm((f) => ({ ...f, imageUrl: res.url, imageSrc: res.src ?? res.url }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Не удалось загрузить картинку');
    } finally {
      setUploading(false);
    }
  }

  function handleImageUrlChange(value: string) {
    // Ссылку вставили вручную — предпросмотр берём прямо из неё
    setForm((f) => ({ ...f, imageUrl: value, imageSrc: /^https?:\/\//.test(value.trim()) ? value.trim() : '' }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const when = new Date(form.publishedAt);
    if (Number.isNaN(when.getTime())) {
      setFormError('Укажите дату публикации');
      return;
    }

    const input: NewsInput = {
      title: form.title.trim(),
      summary: form.summary.trim() || null,
      content: form.content,
      imageUrl: form.imageUrl.trim() || null,
      isPublished: form.isPublished,
      publishedAt: when.toISOString(),
    };
    // Адрес пустой — API построит его из заголовка (для существующей новости оставляем прежний)
    if (form.slug.trim()) input.slug = form.slug.trim();

    setSaving(true);
    try {
      if (editingId === 'new') {
        await adminApi.createNews(input);
      } else if (editingId) {
        await adminApi.updateNews(editingId, input);
      }
      setEditingId(null);
      load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Не удалось сохранить');
    } finally {
      setSaving(false);
    }
  }

  async function togglePublished(n: AdminNews) {
    try {
      await adminApi.updateNews(n.id, { isPublished: !n.isPublished });
      load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Не удалось изменить');
    }
  }

  async function handleDelete(n: AdminNews) {
    if (!confirm(`Удалить новость «${n.title}»? Это действие нельзя отменить.`)) return;
    try {
      await adminApi.deleteNews(n.id);
      load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Не удалось удалить');
    }
  }

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h3 mb-0">Новости</h1>
        {editingId === null && (
          <button className="btn btn-primary" onClick={startCreate}>
            Новая новость
          </button>
        )}
      </div>

      {editingId !== null && (
        <div className="card mb-4">
          <div className="card-body">
            <h2 className="h5 mb-3">{editingId === 'new' ? 'Новая новость' : 'Редактирование'}</h2>
            <form onSubmit={handleSave}>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label">Заголовок</label>
                  <input
                    className="form-control"
                    value={form.title}
                    onChange={(e) => update('title', e.target.value)}
                    required
                    maxLength={200}
                  />
                </div>

                <div className="col-12">
                  <label className="form-label">Краткий анонс</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={form.summary}
                    onChange={(e) => update('summary', e.target.value)}
                    maxLength={500}
                    placeholder="Показывается в карточке. Если пусто — берётся начало текста"
                  />
                </div>

                <div className="col-12">
                  <label className="form-label">Текст</label>
                  <textarea
                    className="form-control font-monospace"
                    rows={12}
                    value={form.content}
                    onChange={(e) => update('content', e.target.value)}
                    required
                  />
                  <div className="form-text">
                    Разметка: <code># Заголовок</code>, <code>## Подзаголовок</code>, <code>**жирный**</code>,{' '}
                    <code>*курсив*</code>, <code>[ссылка](https://…)</code>, списки (<code>- пункт</code> или{' '}
                    <code>1. пункт</code>), <code>---</code> — разделитель. HTML не поддерживается.
                  </div>
                </div>

                <div className="col-12">
                  <label className="form-label">Обложка</label>
                  <div className="d-flex flex-wrap gap-3 align-items-start">
                    {form.imageSrc && (
                      <img
                        src={form.imageSrc}
                        alt=""
                        className="rounded border"
                        style={{ width: 200, height: 112, objectFit: 'cover' }}
                      />
                    )}
                    <div className="flex-grow-1" style={{ minWidth: 260 }}>
                      <div className="d-flex gap-2 mb-2">
                        <input
                          ref={fileInput}
                          type="file"
                          accept="image/*"
                          className="d-none"
                          onChange={handleImageFile}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm"
                          disabled={uploading}
                          onClick={() => fileInput.current?.click()}
                        >
                          {uploading ? 'Загружаем...' : 'Загрузить файл'}
                        </button>
                        {form.imageUrl && (
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => setForm((f) => ({ ...f, imageUrl: '', imageSrc: '' }))}
                          >
                            Убрать
                          </button>
                        )}
                      </div>
                      <input
                        className="form-control form-control-sm"
                        value={form.imageUrl}
                        onChange={(e) => handleImageUrlChange(e.target.value)}
                        placeholder="…или вставьте ссылку на картинку (https://…)"
                      />
                      <div className="form-text">Лучше всего подходит горизонтальное изображение (16:9), до 10 МБ.</div>
                    </div>
                  </div>
                </div>

                <div className="col-md-4">
                  <label className="form-label">Дата публикации</label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    value={form.publishedAt}
                    onChange={(e) => update('publishedAt', e.target.value)}
                    required
                  />
                  <div className="form-text">Дата в будущем — новость появится на сайте в этот момент.</div>
                </div>

                <div className="col-md-4">
                  <label className="form-label">Адрес страницы</label>
                  <input
                    className="form-control"
                    value={form.slug}
                    onChange={(e) => update('slug', e.target.value)}
                    placeholder="Из заголовка"
                    maxLength={60}
                  />
                  <div className="form-text">
                    Латиница, цифры и дефисы: <code>/news/{form.slug || 'adres-novosti'}</code>
                  </div>
                </div>

                <div className="col-md-4 d-flex align-items-end">
                  <div className="form-check mb-2">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="news-published"
                      checked={form.isPublished}
                      onChange={(e) => update('isPublished', e.target.checked)}
                    />
                    <label className="form-check-label" htmlFor="news-published">
                      Опубликована (без галочки — черновик)
                    </label>
                  </div>
                </div>
              </div>

              {formError && <div className="alert alert-danger py-2 mt-3 mb-0">{formError}</div>}

              <div className="mt-3 d-flex gap-2">
                <button className="btn btn-success" disabled={saving || uploading}>
                  {saving ? 'Сохраняем...' : 'Сохранить'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setEditingId(null)}
                >
                  Отмена
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <form onSubmit={handleSearchSubmit} className="d-flex gap-2 mb-3" style={{ maxWidth: 360 }}>
        <input
          type="text"
          className="form-control form-control-sm"
          placeholder="Поиск по заголовку..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <button type="submit" className="btn btn-sm btn-outline-secondary text-nowrap">
          Найти
        </button>
      </form>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="card">
        <div className="card-body table-responsive">
          {loading ? (
            <p className="text-muted">Загрузка...</p>
          ) : (
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th style={{ width: 90 }}></th>
                  <th>Заголовок</th>
                  <th>Дата</th>
                  <th>Статус</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((n) => (
                  <tr key={n.id}>
                    <td>
                      {n.imageSrc ? (
                        <img
                          src={n.imageSrc}
                          alt=""
                          className="rounded"
                          style={{ width: 72, height: 40, objectFit: 'cover' }}
                        />
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td>
                      <div className="fw-bold">{n.title}</div>
                      <div className="text-muted small">/news/{n.slug}</div>
                    </td>
                    <td className="text-nowrap">{new Date(n.publishedAt).toLocaleString('ru-RU')}</td>
                    <td>
                      <span className={`badge ${STATUS[n.status].className}`}>{STATUS[n.status].label}</span>
                    </td>
                    <td className="text-end text-nowrap">
                      {n.status === 'published' && (
                        <a
                          className="btn btn-sm btn-outline-secondary me-2"
                          href={`/news/${n.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Открыть
                        </a>
                      )}
                      <button
                        className="btn btn-sm btn-outline-secondary me-2"
                        onClick={() => togglePublished(n)}
                      >
                        {n.isPublished ? 'Снять с публикации' : 'Опубликовать'}
                      </button>
                      <button className="btn btn-sm btn-outline-secondary me-2" onClick={() => startEdit(n)}>
                        Изменить
                      </button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(n)}>
                        Удалить
                      </button>
                    </td>
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center text-muted py-4">
                      Новостей не найдено
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {pagination && <AdminPagination pagination={pagination} onPageChange={setPage} />}
        </div>
      </div>
    </>
  );
}
