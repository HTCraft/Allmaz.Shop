'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { cartApi, Cart } from '../../../lib/cart-api';
import { ordersApi, promoApi, PaymentMethod, PromoValidation } from '../../../lib/orders-api';
import { formatPrice } from '../../../lib/catalog-api';
import { SavedAddress, addressesApi, MAX_SAVED_ADDRESSES } from '../../../lib/addresses-api';
import { useLegalPages } from '../../../lib/use-legal-pages';

export default function CheckoutPage() {
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);

  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [comment, setComment] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Согласие с условиями требуется, только если администратор опубликовал оферту или политику
  const legal = useLegalPages();
  const consentRequired = Boolean(legal.offer || legal.privacy);
  const [agree, setAgree] = useState(false);

  // Сохранённые адреса из личного кабинета: 'new' — ввести другой адрес
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
  const [saveAddress, setSaveAddress] = useState(false);

  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<PromoValidation | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoChecking, setPromoChecking] = useState(false);

  useEffect(() => {
    cartApi
      .get()
      .then(setCart)
      .catch((err) => {
        if (err instanceof Error && err.message.toLowerCase().includes('unauthor')) {
          router.push('/login');
          return;
        }
        setError('Не удалось загрузить корзину');
      })
      .finally(() => setLoading(false));
  }, [router]);

  // Основной адрес подставляется один раз при открытии страницы; ошибки загрузки не мешают оформлению
  useEffect(() => {
    addressesApi
      .list()
      .then((list) => {
        setSavedAddresses(list);
        const preferred = list.find((a) => a.isDefault) ?? list[0];
        if (preferred) {
          setSelectedAddressId(preferred.id);
          setAddress(preferred.address);
          setPhone(preferred.phone);
        }
      })
      .catch(() => undefined);
  }, []);

  function handleSelectAddress(id: string) {
    setSelectedAddressId(id);
    const found = savedAddresses.find((a) => a.id === id);
    if (found) {
      setAddress(found.address);
      setPhone(found.phone);
    } else {
      setAddress('');
      setPhone('');
    }
  }

  async function applyPromo() {
    if (!promoInput.trim()) return;
    setPromoChecking(true);
    setPromoError(null);
    try {
      setPromo(await promoApi.validate(promoInput.trim()));
    } catch (err) {
      setPromo(null);
      setPromoError(err instanceof Error ? err.message : 'Не удалось проверить промокод');
    } finally {
      setPromoChecking(false);
    }
  }

  function removePromo() {
    setPromo(null);
    setPromoInput('');
    setPromoError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (consentRequired && !agree) {
      setError('Подтвердите согласие с условиями оферты и политикой конфиденциальности');
      return;
    }
    setSubmitting(true);
    try {
      const order = await ordersApi.create({
        shippingAddress: address,
        phone,
        comment: comment || undefined,
        paymentMethod,
        promoCode: promo?.code,
      });

      // Новый адрес сохраняем в кабинет (необязательно: сбой не должен ломать оформленный заказ)
      if (saveAddress && selectedAddressId === 'new') {
        await addressesApi
          .create({ address: address.trim(), phone: phone.trim() })
          .catch(() => undefined);
      }

      if (paymentMethod === 'CARD' && order.paymentUrl) {
        // Полный переход на хостед-страницу оплаты ЮKassa — не через router.push,
        // это внешний домен
        window.location.href = order.paymentUrl;
        return;
      }

      router.push(`/orders/${order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось оформить заказ');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="py-4">
        <p className="text-muted">Загрузка...</p>
      </main>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <main className="py-5 text-center">
        <h1 className="h3 mb-3">Корзина пуста</h1>
        <p className="text-muted mb-4">Нечего оформлять — сначала добавьте товары.</p>
        <Link href="/catalog" className="btn btn-primary">
          В каталог
        </Link>
      </main>
    );
  }

  const payableCents = promo ? promo.totalCents : cart.totalCents;

  return (
    <main className="py-4">
      <h1 className="mb-4">Оформление заказа</h1>

      <div className="row g-4">
        <div className="col-md-7">
          <div className="card shadow-sm">
            <div className="card-body">
              <h2 className="h5 mb-3">Данные доставки</h2>
              <form onSubmit={handleSubmit}>
                {savedAddresses.length > 0 && (
                  <div className="mb-3">
                    <label className="form-label">Сохранённые адреса</label>
                    <select
                      className="form-select"
                      value={selectedAddressId}
                      onChange={(e) => handleSelectAddress(e.target.value)}
                    >
                      {savedAddresses.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label ? `${a.label} — ` : ''}
                          {a.address.length > 60 ? `${a.address.slice(0, 60)}…` : a.address}
                          {a.isDefault ? ' (основной)' : ''}
                        </option>
                      ))}
                      <option value="new">Другой адрес…</option>
                    </select>
                  </div>
                )}
                <div className="mb-3">
                  <label className="form-label">Адрес доставки</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Город, улица, дом, квартира"
                    required
                    minLength={5}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Телефон</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+7 (___) ___-__-__"
                    required
                    minLength={5}
                  />
                </div>
                {selectedAddressId === 'new' && savedAddresses.length < MAX_SAVED_ADDRESSES && (
                  <div className="form-check mb-3">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="save-address"
                      checked={saveAddress}
                      onChange={(e) => setSaveAddress(e.target.checked)}
                    />
                    <label className="form-check-label" htmlFor="save-address">
                      Сохранить адрес в личном кабинете
                    </label>
                  </div>
                )}
                <div className="mb-3">
                  <label className="form-label">Комментарий к заказу (необязательно)</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Например, удобное время для звонка"
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label d-block">Способ оплаты</label>
                  <div className="form-check">
                    <input
                      type="radio"
                      className="form-check-input"
                      id="pm-cod"
                      checked={paymentMethod === 'COD'}
                      onChange={() => setPaymentMethod('COD')}
                    />
                    <label className="form-check-label" htmlFor="pm-cod">
                      Оплата при получении
                    </label>
                  </div>
                  <div className="form-check">
                    <input
                      type="radio"
                      className="form-check-input"
                      id="pm-card"
                      checked={paymentMethod === 'CARD'}
                      onChange={() => setPaymentMethod('CARD')}
                    />
                    <label className="form-check-label" htmlFor="pm-card">
                      Картой онлайн (ЮKassa)
                    </label>
                  </div>
                </div>

                {paymentMethod === 'COD' ? (
                  <div className="alert alert-secondary small">
                    Оплата производится наличными или картой курьеру при получении.
                  </div>
                ) : (
                  <div className="alert alert-info small">
                    После нажатия кнопки ниже откроется защищённая страница оплаты ЮKassa.
                  </div>
                )}

                {error && <div className="alert alert-danger py-2">{error}</div>}

                {consentRequired && (
                  <div className="form-check mb-3">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="agree-terms"
                      checked={agree}
                      onChange={(e) => setAgree(e.target.checked)}
                    />
                    <label className="form-check-label" htmlFor="agree-terms">
                      Я принимаю{' '}
                      {legal.offer && (
                        <Link href={`/legal/${legal.offer.slug}`} target="_blank">
                          условия оферты
                        </Link>
                      )}
                      {legal.offer && legal.privacy && ' и '}
                      {legal.privacy && (
                        <Link href={`/legal/${legal.privacy.slug}`} target="_blank">
                          политику конфиденциальности
                        </Link>
                      )}
                    </label>
                  </div>
                )}
                <button
                  type="submit"
                  className="btn btn-success btn-lg w-100"
                  disabled={submitting || (consentRequired && !agree)}
                >
                  {submitting
                    ? 'Оформляем...'
                    : paymentMethod === 'CARD'
                      ? `Перейти к оплате ${formatPrice(payableCents)}`
                      : `Подтвердить заказ на ${formatPrice(payableCents)}`}
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-md-5">
          <div className="card shadow-sm">
            <div className="card-body">
              <h2 className="h5 mb-3">Ваш заказ</h2>
              <ul className="list-group list-group-flush mb-3">
                {cart.items.map((item) => (
                  <li
                    key={item.id}
                    className="list-group-item d-flex justify-content-between align-items-center px-0"
                  >
                    <div>
                      <div>{item.product.title}</div>
                      <div className="text-muted small">
                        {item.quantity} × {formatPrice(item.product.priceCents)}
                      </div>
                    </div>
                    <div className="fw-bold">{formatPrice(item.subtotalCents)}</div>
                  </li>
                ))}
              </ul>
              <div className="mb-3">
                {promo ? (
                  <div className="alert alert-success py-2 d-flex justify-content-between align-items-center mb-0">
                    <span>
                      Промокод <strong>{promo.code}</strong> применён
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      onClick={removePromo}
                    >
                      Убрать
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="input-group">
                      <input
                        className="form-control"
                        placeholder="Промокод"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            applyPromo();
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={applyPromo}
                        disabled={promoChecking || !promoInput.trim()}
                      >
                        {promoChecking ? '...' : 'Применить'}
                      </button>
                    </div>
                    {promoError && <div className="text-danger small mt-1">{promoError}</div>}
                  </>
                )}
              </div>

              {promo && (
                <>
                  <div className="d-flex justify-content-between text-muted">
                    <span>Товары</span>
                    <span>{formatPrice(promo.subtotalCents)}</span>
                  </div>
                  <div className="d-flex justify-content-between text-success">
                    <span>Скидка</span>
                    <span>−{formatPrice(promo.discountCents)}</span>
                  </div>
                </>
              )}
              <div className="d-flex justify-content-between fs-5 fw-bold">
                <span>Итого</span>
                <span>{formatPrice(payableCents)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
