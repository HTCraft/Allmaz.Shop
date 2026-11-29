'use client';

import { useEffect, useState } from 'react';
import { adminApi, AdminSiteSettings } from '../../../lib/admin-api';

type FormState = Record<
  | 'shopName' | 'legalName' | 'inn' | 'ogrn' | 'legalAddress' | 'storeAddress'
  | 'phone' | 'phoneNote' | 'phone2' | 'phone2Note' | 'email' | 'workingHours'
  | 'vkUrl' | 'telegramUrl' | 'whatsappUrl' | 'youtubeUrl' | 'requisites',
  string
>;

const toForm = (s: AdminSiteSettings): FormState => ({
  shopName: s.shopName,
  legalName: s.legalName ?? '',
  inn: s.inn ?? '',
  ogrn: s.ogrn ?? '',
  legalAddress: s.legalAddress ?? '',
  storeAddress: s.storeAddress ?? '',
  phone: s.phone ?? '',
  phoneNote: s.phoneNote ?? '',
  phone2: s.phone2 ?? '',
  phone2Note: s.phone2Note ?? '',
  email: s.email ?? '',
  workingHours: s.workingHours ?? '',
  vkUrl: s.vkUrl ?? '',
  telegramUrl: s.telegramUrl ?? '',
  whatsappUrl: s.whatsappUrl ?? '',
  youtubeUrl: s.youtubeUrl ?? '',
  requisites: s.requisites ?? '',
});

function Field({
  label, hint, value, onChange, textarea, type = 'text', placeholder,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  textarea?: boolean;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div className="mb-3">
      <label className="form-label">{label}</label>
      {textarea ? (
        <textarea className="form-control" rows={3} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
      ) : (
        <input type={type} className="form-control" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
      )}
      {hint && <div className="form-text">{hint}</div>}
    </div>
  );
}

export default function AdminSiteSettingsPage() {
  const [form, setForm] = useState<FormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    adminApi
      .getSiteSettings()
      .then((s) => setForm(toForm(s)))
      .catch((e) => setError(e instanceof Error ? e.message : 'Не удалось загрузить настройки'))
      .finally(() => setLoading(false));
  }, []);

  const set = (key: keyof FormState) => (value: string) => {
    setSaved(false);
    setForm((f) => (f ? { ...f, [key]: value } : f));
  };

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      // Пустые поля сервер сохраняет как «не задано» — такие блоки на сайте не показываются
      const updated = await adminApi.updateSiteSettings(form);
      setForm(toForm(updated));
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-muted">Загрузка...</p>;
  if (!form) return <div className="alert alert-danger">{error ?? 'Настройки недоступны'}</div>;

  return (
    <>
      <h1 className="h3 mb-2">Настройки сайта</h1>
      <p className="text-muted">
        Эти данные используются на странице «Контакты», в подвале сайта, в микроразметке для поисковиков и
        подставляются в тексты страниц (оферта, политика) вместо вставок вида <code>{'{{phone}}'}</code>.
        Пустые поля на сайте не показываются. Изменения видны на сайте в течение полуминуты.
      </p>

      <form onSubmit={handleSave}>
        <div className="row g-4">
          <div className="col-lg-6">
            <div className="card shadow-sm h-100">
              <div className="card-body">
                <h2 className="h5 mb-3">Магазин и реквизиты</h2>
                <Field label="Название магазина" value={form.shopName} onChange={set('shopName')} />
                <Field label="Юридическое лицо / ИП" value={form.legalName} onChange={set('legalName')} placeholder="ИП Иванов Иван Иванович" />
                <div className="row">
                  <div className="col-sm-6"><Field label="ИНН" value={form.inn} onChange={set('inn')} /></div>
                  <div className="col-sm-6"><Field label="ОГРН / ОГРНИП" value={form.ogrn} onChange={set('ogrn')} /></div>
                </div>
                <Field label="Юридический адрес" value={form.legalAddress} onChange={set('legalAddress')} textarea />
                <Field label="Банковские реквизиты" hint="Банк, расчётный счёт, БИК, корр. счёт — как должны выглядеть на сайте" value={form.requisites} onChange={set('requisites')} textarea />
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="card shadow-sm h-100">
              <div className="card-body">
                <h2 className="h5 mb-3">Контакты</h2>
                <Field label="Адрес магазина / пункта выдачи" hint="По нему строится карта на странице «Контакты»" value={form.storeAddress} onChange={set('storeAddress')} textarea />
                <Field label="Часы работы" value={form.workingHours} onChange={set('workingHours')} textarea placeholder={'Ежедневно с 10:00 до 21:00'} />
                <div className="row">
                  <div className="col-sm-6"><Field label="Телефон" type="tel" value={form.phone} onChange={set('phone')} placeholder="+7 (495) 000-00-00" /></div>
                  <div className="col-sm-6"><Field label="Подпись к телефону" value={form.phoneNote} onChange={set('phoneNote')} placeholder="отдел продаж" /></div>
                  <div className="col-sm-6"><Field label="Второй телефон" type="tel" value={form.phone2} onChange={set('phone2')} /></div>
                  <div className="col-sm-6"><Field label="Подпись ко второму" value={form.phone2Note} onChange={set('phone2Note')} placeholder="служба поддержки" /></div>
                </div>
                <Field label="Email" type="email" value={form.email} onChange={set('email')} />
              </div>
            </div>
          </div>

          <div className="col-12">
            <div className="card shadow-sm">
              <div className="card-body">
                <h2 className="h5 mb-3">Соцсети</h2>
                <div className="row">
                  <div className="col-md-6"><Field label="VK" type="url" value={form.vkUrl} onChange={set('vkUrl')} placeholder="https://vk.com/..." /></div>
                  <div className="col-md-6"><Field label="Telegram" type="url" value={form.telegramUrl} onChange={set('telegramUrl')} placeholder="https://t.me/..." /></div>
                  <div className="col-md-6"><Field label="WhatsApp" type="url" value={form.whatsappUrl} onChange={set('whatsappUrl')} placeholder="https://wa.me/..." /></div>
                  <div className="col-md-6"><Field label="YouTube" type="url" value={form.youtubeUrl} onChange={set('youtubeUrl')} placeholder="https://youtube.com/..." /></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {error && <div className="alert alert-danger mt-3 mb-0">{error}</div>}
        {saved && <div className="alert alert-success mt-3 mb-0">Сохранено</div>}

        <div className="mt-3">
          <button className="btn btn-primary" disabled={saving}>
            {saving ? 'Сохраняем...' : 'Сохранить'}
          </button>
        </div>
      </form>
    </>
  );
}
