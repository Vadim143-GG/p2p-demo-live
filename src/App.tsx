import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft, ArrowDownToLine, ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUpRight,
  ArrowUpFromLine, Bell, Check, CheckCheck, ChevronDown, ChevronRight, CircleHelp,
  Clock3, Copy, Eye, EyeOff, Filter, Gift, Headphones, Home, LockKeyhole, MessageCircle,
  MoreHorizontal, Plus, Receipt, Search, Send, Settings, ShieldCheck, Sparkles, User,
  Wallet, X, Zap,
} from 'lucide-react';

type Tab = 'Главная' | 'P2P' | 'Сделки' | 'Кошелёк' | 'Профиль';
type Asset = 'USDT' | 'TON' | 'BTC' | 'RUB';
type DealStatus = 'Ожидает подтверждения' | 'В процессе' | 'Завершена' | 'Отменена';
type Activity = { id: string; title: string; subtitle: string; amount: number; asset: Asset; date: string; incoming: boolean };
type Deal = { id: string; trader: string; side: 'Покупка' | 'Продажа'; asset: Asset; amount: number; rub: number; price: number; status: DealStatus; date: string; messages: string[] };
type Store = { balances: Record<Asset, number>; activities: Activity[]; deals: Deal[]; username: string };
type SuccessInfo = { title: string; subtitle: string; amount?: number; asset?: Asset; action: string; destination?: Tab; kind: 'transfer' | 'deal' | 'credit' | 'return' };

const STORAGE_KEY = 'p2p-demo-live-v2';
const assetOrder: Asset[] = ['USDT', 'TON', 'BTC', 'RUB'];
const prices: Record<Asset, number> = { USDT: 95, TON: 300, BTC: 8_500_000, RUB: 1 };
const initialStore: Store = {
  username: 'vadim',
  balances: { RUB: 50_000, USDT: 250, TON: 100, BTC: 0.01 },
  activities: [
    { id: 'tx-1', title: 'Демо-начисление', subtitle: 'Стартовый демо-баланс', amount: 50_000, asset: 'RUB', date: 'Сегодня, 12:40', incoming: true },
    { id: 'tx-2', title: 'Демо-начисление', subtitle: 'Стартовый демо-баланс', amount: 250, asset: 'USDT', date: 'Сегодня, 12:40', incoming: true },
    { id: 'tx-3', title: 'Демо-начисление', subtitle: 'Стартовый демо-баланс', amount: 100, asset: 'TON', date: 'Сегодня, 12:40', incoming: true },
  ],
  deals: [],
};

const offers = [
  { name: 'CryptoPro', initials: 'C', rating: '95%', completed: 1290, price: 95.43, min: 500, max: 150_000, available: 3157.89, color: 'violet' },
  { name: 'Алексей К.', initials: 'А', rating: '98%', completed: 412, price: 96.33, min: 500, max: 150_000, available: 3157.89, color: 'orange' },
  { name: 'Мария В.', initials: 'М', rating: '100%', completed: 87, price: 96.39, min: 500, max: 150_000, available: 3157.89, color: 'blue' },
  { name: 'Trader_77', initials: 'T', rating: '97%', completed: 640, price: 96.82, min: 500, max: 150_000, available: 3157.89, color: 'green' },
];

const rub = (value: number) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(value);
const qty = (value: number, asset: Asset) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: asset === 'BTC' ? 6 : 2 }).format(value);
const dateNow = () => new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date());
const readStore = (): Store => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return initialStore;
  const parsed: unknown = JSON.parse(saved);
  if (!parsed || typeof parsed !== 'object' || !('balances' in parsed) || !('activities' in parsed) || !('deals' in parsed)) {
    throw new Error('Локальные данные демо повреждены. Очистите данные сайта в настройках браузера.');
  }
  return parsed as Store;
};

function SwipeToConfirm({ onConfirm, label }: { onConfirm: () => void; label: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const updatePosition = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return;
    const bounds = track.getBoundingClientRect();
    const max = Math.max(1, bounds.width - 54);
    setProgress(Math.max(0, Math.min(1, (clientX - bounds.left - 27) / max)));
  };
  const finish = () => {
    setDragging(false);
    if (progress >= 0.82) {
      setProgress(1);
      onConfirm();
    } else {
      setProgress(0);
    }
  };
  return (
    <div
      className={`swipe-control ${dragging ? 'dragging' : ''}`}
      ref={trackRef}
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      aria-valuetext={progress >= 0.82 ? 'Готово к подтверждению' : 'Смахните вправо для подтверждения'}
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') setProgress((value) => Math.min(1, value + 0.12));
        if (event.key === 'ArrowLeft') setProgress((value) => Math.max(0, value - 0.12));
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onConfirm();
        }
      }}
      onPointerDown={(event) => {
        setDragging(true);
        event.currentTarget.setPointerCapture(event.pointerId);
        updatePosition(event.clientX);
      }}
      onPointerMove={(event) => { if (dragging || event.buttons === 1) updatePosition(event.clientX); }}
      onPointerUp={finish}
      onPointerCancel={() => { setDragging(false); setProgress(0); }}
    >
      <span className="swipe-track-fill" style={{ transform: `scaleX(${progress})` }} />
      <span className="swipe-label">{progress >= 0.82 ? 'Отпустите, чтобы подтвердить' : label}</span>
      <span className="swipe-arrows" aria-hidden="true"><ArrowRight size={17} /><ArrowRight size={17} /></span>
      <span className="swipe-endpoint" aria-hidden="true" />
      <span className="swipe-thumb" style={{ transform: `translateX(${progress * Math.max(0, (trackRef.current?.getBoundingClientRect().width ?? 0) - 54)}px)` }}><ArrowRight size={19} /></span>
    </div>
  );
}

function App() {
  const [store, setStore] = useState<Store>(readStore);
  const [tab, setTab] = useState<Tab>('Главная');
  const [hidden, setHidden] = useState(false);
  const [screen, setScreen] = useState('');
  const [toast, setToast] = useState('');
  const [mode, setMode] = useState<'Купить' | 'Продать'>('Купить');
  const [asset, setAsset] = useState<Asset>('USDT');
  const [filterOpen, setFilterOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [amount, setAmount] = useState('5000');
  const [recipient, setRecipient] = useState('');
  const [memo, setMemo] = useState('');
  const [selectedOffer, setSelectedOffer] = useState(0);
  const [selectedDeal, setSelectedDeal] = useState('');
  const [chatText, setChatText] = useState('');
  const [profileName, setProfileName] = useState(store.username);
  const [profileExpanded, setProfileExpanded] = useState(false);
  const [adminSearch, setAdminSearch] = useState('');
  const [dealFilter, setDealFilter] = useState<'Все' | 'Активные' | 'Завершённые'>('Все');
  const [copied, setCopied] = useState(false);
  const [success, setSuccess] = useState<SuccessInfo | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (error) {
      console.error('Не удалось сохранить демо-данные', error);
      setToast('Не удалось сохранить изменения на устройстве');
    }
  }, [store]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(''), 2800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tab, screen]);

  useEffect(() => {
    if (tab === 'P2P' && asset === 'RUB') setAsset('USDT');
  }, [asset, tab]);

  const priceFor = (offer: (typeof offers)[number], item: Asset = asset) => offer.price * prices[item] / prices.USDT;
  const totalRub = useMemo(() => assetOrder.reduce((sum, item) => sum + store.balances[item] * prices[item], 0), [store.balances]);
  const activeDeals = store.deals.filter((deal) => deal.status === 'В процессе' || deal.status === 'Ожидает подтверждения');
  const currentDeal = store.deals.find((deal) => deal.id === selectedDeal);
  const setScreenWithAmount = (next: string) => { setAmount('5000'); setRecipient(''); setMemo(''); setScreen(next); };
  const addActivity = (activity: Omit<Activity, 'id' | 'date'>) => {
    setStore((current) => ({ ...current, activities: [{ ...activity, id: `tx-${Date.now()}`, date: `Сегодня, ${dateNow()}` }, ...current.activities] }));
  };
  const changeBalance = (item: Asset, delta: number) => setStore((current) => ({ ...current, balances: { ...current.balances, [item]: current.balances[item] + delta } }));
  const finishScreen = (message: string) => { setScreen(''); setToast(message); };
  const submitTransfer = () => {
    const value = Number(amount);
    if (!recipient.trim()) return setToast('Введите ID получателя');
    if (!Number.isFinite(value) || value <= 0) return setToast('Укажите корректную сумму');
    if (value > store.balances[asset]) return setToast(`Недостаточно ${asset} на балансе`);
    changeBalance(asset, -value);
    addActivity({ title: 'Внутренний перевод', subtitle: `Получатель · ${recipient.trim()}${memo.trim() ? ` · ${memo.trim()}` : ''}`, amount: value, asset, incoming: false });
    setScreen('');
    setSuccess({ title: 'Перевод выполнен', subtitle: `Получатель · ID ${recipient.trim()}`, amount: value, asset, action: 'Открыть кошелёк', destination: 'Кошелёк', kind: 'transfer' });
  };
  const reviewTransfer = () => {
    const value = Number(amount);
    if (!recipient.trim()) return setToast('Введите ID получателя');
    if (!Number.isFinite(value) || value <= 0) return setToast('Укажите корректную сумму');
    if (value > store.balances[asset]) return setToast(`Недостаточно ${asset} на балансе`);
    setScreen('Проверка перевода');
  };
  const submitDemoCredit = () => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0 || value > 1_000_000) return setToast('Введите сумму от 1 до 1 000 000');
    changeBalance(asset, value);
    addActivity({ title: 'Демо-пополнение', subtitle: 'Тестовое начисление внутри приложения', amount: value, asset, incoming: true });
    setScreen('');
    setSuccess({ title: 'Баланс пополнен', subtitle: 'Тестовое начисление добавлено', amount: value, asset, action: 'Открыть кошелёк', destination: 'Кошелёк', kind: 'credit' });
  };
  const createDeal = () => {
    const value = Number(amount);
    const offer = offers[selectedOffer];
    if (!Number.isFinite(value) || value < offer.min || value > offer.max) return setToast(`Сумма должна быть от ${rub(offer.min)} до ${rub(offer.max)} ₽`);
    const currentPrice = priceFor(offer);
    const units = value / currentPrice;
    if (mode === 'Продать' && units > store.balances[asset]) return setToast(`Недостаточно ${asset} для сделки`);
    if (mode === 'Купить' && value > store.balances.RUB) return setToast('Недостаточно рублей во внутреннем балансе');
    const deal: Deal = { id: `D${Math.floor(10000 + Math.random() * 89999)}`, trader: offer.name, side: mode === 'Купить' ? 'Покупка' : 'Продажа', asset, amount: units, rub: value, price: currentPrice, status: 'В процессе', date: `Сегодня, ${dateNow()}`, messages: ['Здравствуйте! Сделка создана. Общайтесь здесь — это демонстрационный чат.'] };
    if (mode === 'Продать') {
      changeBalance(asset, -units);
      addActivity({ title: 'Резерв в P2P-сделке', subtitle: `${deal.id} · ${offer.name}`, amount: units, asset, incoming: false });
    } else {
      changeBalance('RUB', -value);
      addActivity({ title: 'Резерв рублей в P2P-сделке', subtitle: `${deal.id} · ${offer.name}`, amount: value, asset: 'RUB', incoming: false });
    }
    setStore((current) => ({ ...current, deals: [deal, ...current.deals] }));
    setSelectedDeal(deal.id);
    setScreen('Сделка');
  };
  const completeDeal = (deal: Deal) => {
    if (deal.side === 'Покупка') {
      changeBalance(deal.asset, deal.amount);
      addActivity({ title: 'Покупка по P2P', subtitle: `${deal.id} · ${deal.trader}`, amount: deal.amount, asset: deal.asset, incoming: true });
    } else {
      changeBalance('RUB', deal.rub);
      addActivity({ title: 'Продажа по P2P', subtitle: `${deal.id} · ${deal.trader}`, amount: deal.rub, asset: 'RUB', incoming: true });
    }
    setStore((current) => ({ ...current, deals: current.deals.map((item) => item.id === deal.id ? { ...item, status: 'Завершена' } : item) }));
    setSuccess({ title: 'Сделка завершена', subtitle: `${deal.id} · ${deal.trader}`, amount: deal.side === 'Покупка' ? deal.amount : deal.rub, asset: deal.side === 'Покупка' ? deal.asset : 'RUB', action: 'Вернуться к сделке', kind: 'deal' });
  };
  const cancelDeal = (deal: Deal) => {
    if (deal.side === 'Покупка') {
      changeBalance('RUB', deal.rub);
      addActivity({ title: 'Возврат резерва сделки', subtitle: `${deal.id} · ${deal.trader}`, amount: deal.rub, asset: 'RUB', incoming: true });
    } else {
      changeBalance(deal.asset, deal.amount);
      addActivity({ title: 'Возврат резерва сделки', subtitle: `${deal.id} · ${deal.trader}`, amount: deal.amount, asset: deal.asset, incoming: true });
    }
    setStore((current) => ({ ...current, deals: current.deals.map((item) => item.id === deal.id ? { ...item, status: 'Отменена' } : item) }));
    setSuccess({ title: 'Сделка отменена', subtitle: `${deal.id} · резерв возвращён`, amount: deal.side === 'Покупка' ? deal.rub : deal.amount, asset: deal.side === 'Покупка' ? 'RUB' : deal.asset, action: 'Вернуться к сделке', kind: 'return' });
  };
  const sendMessage = () => {
    if (!currentDeal || !chatText.trim()) return;
    const text = chatText.trim();
    setStore((current) => ({ ...current, deals: current.deals.map((item) => item.id === currentDeal.id ? { ...item, messages: [...item.messages, text] } : item) }));
    setChatText('');
  };
  const copyId = async () => {
    try {
      await navigator.clipboard.writeText('35194836');
      setCopied(true);
      setToast('ID скопирован');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setToast('Не удалось скопировать ID — 1024581');
    }
  };
  const closeScreen = () => setScreen('');

  const Nav = () => (
    <nav className="bottom-nav" aria-label="Основная навигация">
      {([
        ['Главная', Home], ['P2P', ArrowLeftRight], ['Сделки', Receipt], ['Кошелёк', Wallet], ['Профиль', User],
      ] as const).map(([name, Icon]) => (
        <button key={name} className={`nav-item ${tab === name && (!screen || (name === 'Профиль' && ['Поддержка', 'Админ-панель', 'Настройки'].includes(screen)) || (name === 'Кошелёк' && screen === 'Актив')) ? 'active' : ''}`} onClick={() => { setTab(name); closeScreen(); }}>
          <span className="nav-icon"><Icon size={19} strokeWidth={1.9} />{name === 'Сделки' && activeDeals.length > 0 && <i className="nav-badge" />}</span>
          <span>{name}</span>
        </button>
      ))}
    </nav>
  );

  const Header = ({ title, back = true }: { title: string; back?: boolean }) => (
    <header className="screen-header">
      <button className="icon-button" aria-label="Назад" onClick={closeScreen}>{back ? <ArrowLeft size={20} /> : <span className="brand-mark">V</span>}</button>
      <h1>{title}</h1>
      <button className="icon-button" aria-label="Дополнительная информация" onClick={() => setToast('Все операции выполняются только в демо-режиме')}><MoreHorizontal size={21} /></button>
    </header>
  );

  const AssetRow = ({ item }: { item: Asset }) => (
    <button className="asset-row" onClick={() => { setAsset(item); setTab('Кошелёк'); setScreen('Актив'); }}>
      <span className={`coin-icon coin-${item.toLowerCase()}`}>{item === 'BTC' ? '₿' : item === 'TON' ? '◆' : item === 'RUB' ? '₽' : '₮'}</span>
      <span className="asset-name"><b>{item === 'RUB' ? 'Рубли' : item}</b><small>{item === 'RUB' ? 'Внутренний баланс' : item === 'USDT' ? 'Tether · демо-токен' : item === 'TON' ? 'Toncoin · демо-токен' : 'Bitcoin · демо-токен'}</small></span>
      <span className="asset-amount"><b>{hidden ? '••••' : qty(store.balances[item], item)}</b><small>{hidden ? '•••• ₽' : `≈ ${rub(store.balances[item] * prices[item])} ₽`}</small></span>
      <ChevronRight size={17} className="muted-icon" />
    </button>
  );

  const ActivityList = ({ limit, filterAsset }: { limit?: number; filterAsset?: Asset }) => {
    const items = filterAsset ? store.activities.filter((item) => item.asset === filterAsset) : store.activities;
    const list = limit ? items.slice(0, limit) : items;
    if (!list.length) return <div className="empty-state"><span className="empty-icon"><Receipt size={21} /></span><b>Пока нет операций</b><small>Здесь появится история переводов и сделок</small></div>;
    return <div className="activity-list">{list.map((item) => (
      <div className="activity-row" key={item.id}>
        <span className={`activity-icon ${item.incoming ? 'incoming' : ''}`}>{item.incoming ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}</span>
        <span className="activity-text"><b>{item.title}</b><small>{item.subtitle} · {item.date}</small></span>
        <b className={`activity-amount ${item.incoming ? 'positive' : ''}`}>{item.incoming ? '+' : '−'}{qty(item.amount, item.asset)} <small>{item.asset}</small></b>
      </div>
    ))}</div>;
  };

  const DealCard = ({ deal }: { deal: Deal }) => (
    <button className="deal-list-card" onClick={() => { setSelectedDeal(deal.id); setScreen('Сделка'); }}>
      <span className="deal-card-top"><span className="deal-id">{deal.id}</span><span className={`status-pill status-${deal.status === 'Завершена' ? 'done' : deal.status === 'Отменена' ? 'cancelled' : 'active'}`}><i />{deal.status}</span></span>
      <span className="deal-card-bottom"><span><b>{deal.side} {deal.asset}</b><small>{deal.trader} · {deal.date}</small></span><b className="deal-value">{qty(deal.amount, deal.asset)} {deal.asset}<small>{rub(deal.rub)} ₽</small></b></span>
      <ChevronRight className="deal-chevron" size={16} />
    </button>
  );

  const HomePage = () => (
    <>
      <div className="home-user-row"><span className="home-avatar">V</span><button className="icon-button" onClick={() => setToast('Новых уведомлений нет')} aria-label="Уведомления"><Bell size={19} /></button></div>
      <section className="home-total-card">
        <div><span>Общая стоимость активов</span><button onClick={() => setHidden(!hidden)} aria-label={hidden ? 'Показать баланс' : 'Скрыть баланс'}>{hidden ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
        <b>{hidden ? '••••••••' : `${rub(totalRub)} ₽`}</b>
        <footer><span>Доступно {hidden ? '••••' : `${rub(totalRub)} ₽`}</span><span>В сделках 0 ₽</span></footer>
      </section>
      <section className="home-active-deals">
        <h2>Активные сделки</h2>
        {activeDeals.length ? <div className="deal-list">{activeDeals.map((deal) => <DealCard deal={deal} key={deal.id} />)}</div> : <div>Активных сделок нет</div>}
      </section>
      <p className="disclaimer"><ShieldCheck size={14} /> Демо-приложение: балансы и операции ненастоящие</p>
    </>
  );

  const P2PPage = () => (
    <>
      <div className="page-heading"><div><span className="eyebrow">ДЕМО-МАРКЕТ</span><h1>P2P</h1></div><button className="icon-button filter-button" onClick={() => setToast('Все предложения — демонстрационные')} aria-label="Информация"><Filter size={18} /></button></div>
      <div className="trade-switch"><button className={mode === 'Купить' ? 'selected buy' : ''} onClick={() => setMode('Купить')}>Купить</button><button className={mode === 'Продать' ? 'selected sell' : ''} onClick={() => setMode('Продать')}>Продать</button></div>
      <div className="market-toolbar">
        <button className="asset-select" onClick={() => setFilterOpen(!filterOpen)}><span className={`coin-icon coin-${asset.toLowerCase()}`}>{asset === 'BTC' ? '₿' : asset === 'TON' ? '◆' : '₮'}</span>{asset}<ChevronDown size={15} /></button>
        <label className="search-box"><Search size={16} /><input aria-label="Поиск по объявлениям" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Поиск" /></label>
      </div>
      {filterOpen && <div className="asset-filter">{(['USDT', 'TON', 'BTC'] as Asset[]).map((item) => <button key={item} className={asset === item ? 'chosen' : ''} onClick={() => { setAsset(item); setFilterOpen(false); }}>{item}</button>)}</div>}
      <div className="market-caption"><span>{mode === 'Купить' ? 'Предложения продавцов' : 'Предложения покупателей'}</span><span>Демо-курс · {rub(prices[asset])} ₽</span></div>
      <div className="offer-list">{offers.filter((offer) => offer.name.toLowerCase().includes(search.toLowerCase())).map((offer) => (
        <article className="offer-card" key={offer.name}>
          <div className="offer-reference-top"><b>{offer.name} ›</b><span>{offer.rating} · {offer.completed} сделок</span></div>
          <div className="offer-price-row"><div><strong>{rub(priceFor(offer))} ₽</strong><small>{qty(offer.available * offer.price / priceFor(offer), asset)} {asset} · {rub(offer.min)} – {rub(offer.max)} ₽</small></div></div>
          <button className={`offer-button ${mode === 'Продать' ? 'sell-button' : ''}`} onClick={() => { setSelectedOffer(offers.indexOf(offer)); setAmount('5000'); setScreen('Создать сделку'); }}>{mode} {asset}</button>
        </article>
      ))}</div>
      <button className="create-listing-button" onClick={() => setToast('Создание объявлений пока доступно только в макете')}>＋ Создать объявление</button>
      <section className="my-listings"><h2>Мои объявления</h2><div>У вас нет объявлений.</div></section>
      <p className="disclaimer market-disclaimer"><ShieldCheck size={14} /> Только симуляция. Внешние платежи не подключены.</p>
    </>
  );

  const DealsPage = () => {
    const visible = store.deals.filter((deal) => dealFilter === 'Все' || (dealFilter === 'Активные' ? deal.status === 'В процессе' || deal.status === 'Ожидает подтверждения' : deal.status === 'Завершена' || deal.status === 'Отменена'));
    const doneVolume = store.deals.filter((deal) => deal.status === 'Завершена').reduce((sum, deal) => sum + deal.rub, 0);
    return <>
      <div className="deal-analytics">
        <div className="analytics-controls"><button>Все активы <ChevronDown size={13} /></button><button>Всё время <ChevronDown size={13} /></button></div>
        <div className="analytics-total">{doneVolume ? `${rub(doneVolume)} ₽` : '+0 ₽'}</div><div className="analytics-growth">+0,00% <span>(+0 ₽)</span></div>
        <svg viewBox="0 0 360 90" preserveAspectRatio="none" role="img" aria-label="Демо-график сделок"><defs><linearGradient id="deal-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#29d984" stopOpacity=".28" /><stop offset="100%" stopColor="#29d984" stopOpacity="0" /></linearGradient></defs><path d="M0 68 C28 66 35 48 63 55 S101 50 121 37 S154 46 181 34 S214 41 238 27 S272 40 296 26 S334 20 360 12 L360 90 L0 90Z" fill="url(#deal-area)" /><path d="M0 68 C28 66 35 48 63 55 S101 50 121 37 S154 46 181 34 S214 41 238 27 S272 40 296 26 S334 20 360 12" fill="none" stroke="#29d984" strokeWidth="2" /></svg>
      </div>
      <div className="deal-quick-actions"><button onClick={() => { setTab('P2P'); setMode('Купить'); }}>↓ Купить</button><button onClick={() => { setTab('P2P'); setMode('Продать'); }}>↑ Продать</button><button onClick={() => setScreenWithAmount('Перевод')}>⇄ Перевод</button></div>
      <div className="deal-activity-ticker"><b>Действия:</b> <span>◉ USDT</span> → <strong>Продать</strong> · <span>◉ USDC</span> → <strong>Купить</strong></div>
      <div className="filter-tabs">{(['Все', 'Активные', 'Завершённые'] as const).map((item) => <button key={item} className={dealFilter === item ? 'selected' : ''} onClick={() => setDealFilter(item)}>{item === 'Все' ? 'Сделки' : item}{item === 'Активные' && activeDeals.length > 0 && <span>{activeDeals.length}</span>}</button>)}</div>
      {visible.length ? <div className="deal-list">{visible.map((deal) => <DealCard deal={deal} key={deal.id} />)}</div> : <div className="deals-empty">Сделок пока нет</div>}
      <p className="disclaimer"><ShieldCheck size={14} /> Сделки не создают настоящих денежных обязательств</p>
    </>;
  };

  const WalletPage = () => (
    <>
      <div className="page-heading wallet-heading"><div><span className="eyebrow">ВАШИ СРЕДСТВА · ДЕМО</span><h1>Wallet</h1></div></div>
      <div className="wallet-stack" aria-label="Активы кошелька">
        {(['BTC', 'RUB', 'TON', 'USDT'] as Asset[]).map((item, index) => (
          <button className={`wallet-stack-card wallet-stack-${item.toLowerCase()}`} style={{ top: `${index * 25}px`, zIndex: index + 1 }} key={item} onClick={() => { setAsset(item); setScreen('Актив'); }} aria-label={`Открыть ${item}`}>
            <span><b>{item}</b><small>{item === 'RUB' ? 'Российский рубль' : item === 'USDT' ? 'Tether' : item === 'TON' ? 'Toncoin' : 'Bitcoin'}</small></span>
            <span><b>{hidden ? '••••' : qty(store.balances[item], item)}</b><small>{hidden ? '•••• ₽' : `≈ ${rub(store.balances[item] * prices[item])} ₽`}</small></span>
          </button>
        ))}
        <button className="wallet-stack-total" onClick={() => setHidden(!hidden)} aria-label={hidden ? 'Показать баланс' : 'Скрыть баланс'}>
          <span>Общий баланс</span><b>{hidden ? '••••••••' : `${rub(totalRub)} ₽`}</b><small>Нажмите, чтобы {hidden ? 'раскрыть' : 'скрыть'}</small>{hidden ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      <div className="wallet-shortcuts"><button onClick={() => setScreenWithAmount('Пополнение')}>Пополнить / вывести</button><button onClick={() => setScreenWithAmount('Перевод')}>Перевод по ID</button></div>
      <div className="section-title wallet-history-title"><div><h2>История операций</h2></div></div>
      <ActivityList filterAsset={asset} />
      <p className="disclaimer"><ShieldCheck size={14} /> Демо-баланс хранится только в этом браузере</p>
    </>
  );

  const ProfilePage = () => (
    <>
      <div className="profile-reference-card">
        <div className="profile-reference-user">        <span className="profile-reference-avatar">{store.username.slice(0, 1).toUpperCase()}</span><div><b>{store.username}</b><button onClick={copyId}>ID 35194836 {copied ? '✓' : <Copy size={13} />}</button><small>Статус: активен</small></div><button className="icon-button" aria-label="Настройки" onClick={() => setScreen('Настройки')}><Settings size={19} /></button></div>
        <div className="profile-metrics">
          <div><span>Завершено сделок</span><b>{store.deals.filter((deal) => deal.status === 'Завершена').length}</b></div>
          <div><span>Отмен</span><b>{store.deals.filter((deal) => deal.status === 'Отменена').length}</b></div>
          <div><span>Рейтинг</span><b>100%</b></div>
          {profileExpanded && <>
            <div><span>Исполненные сделки за 30 дней</span><b>{store.deals.filter((deal) => deal.status === 'Завершена').length}</b></div>
            <div><span>Высокий рейтинг</span><b>100%</b></div>
            <div><span>Исполнение за 30 дней</span><b>{store.deals.length ? '100%' : '0%'}</b></div>
            <div><span>Среднее время перевода</span><b>0 мин.</b></div>
            <div><span>Подтверждённое имя</span><b>••••</b></div>
            <div><span>Общий объём</span><b>0 USDT</b></div>
            <div><span>Активная сессия</span><b>Это устройство</b></div>
          </>}
        </div>
        <button className="profile-expand" onClick={() => setProfileExpanded(!profileExpanded)} aria-label={profileExpanded ? 'Свернуть статистику' : 'Показать статистику'}><ChevronDown size={18} className={profileExpanded ? 'expanded' : ''} /></button>
      </div>
      <div className="profile-actions"><button onClick={() => setScreen('Поддержка')}>Поддержка</button><button onClick={() => setScreen('Админ-панель')}>Админ-панель</button><button onClick={() => setToast('В демо-версии нет авторизации')}>Выйти</button></div>
      <p className="disclaimer"><ShieldCheck size={14} /> Не вводите реальные пароли и платёжные данные</p>
    </>
  );

  const AssetDetailScreen = () => (
    <>
      <Header title={asset} />
      <div className={`asset-detail-card asset-detail-${asset.toLowerCase()}`}><span className="asset-detail-symbol">{asset === 'BTC' ? '₿' : asset === 'TON' ? '◆' : asset === 'RUB' ? '₽' : '₮'}</span><b>{hidden ? '••••' : qty(store.balances[asset], asset)} <small>{asset}</small></b><span>≈ {hidden ? '•••• ₽' : `${rub(store.balances[asset] * prices[asset])} ₽`}</span><small>VADIM · ДЕМО</small></div>
      <div className="asset-detail-facts"><div><span>Доступно</span><b>{hidden ? '••••' : `${qty(store.balances[asset], asset)} ${asset}`}</b></div><div><span>В сделках</span><b>0 {asset}</b></div><div><span>Курс</span><b>{rub(prices[asset])} ₽</b></div><div><span>Доля в портфеле</span><b>{totalRub ? `${rub(store.balances[asset] * prices[asset] / totalRub * 100)}%` : '0%'}</b></div></div>
      <div className="wallet-shortcuts"><button onClick={() => setScreenWithAmount('Пополнение')}>Пополнить</button><button onClick={() => setScreenWithAmount('Перевод')}>Перевод</button></div>
      <div className="section-title wallet-history-title"><div><h2>История</h2></div></div>
      <ActivityList />
    </>
  );

  const SupportScreen = () => <><Header title="Поддержка" /><div className="support-panel"><button className="primary-button" onClick={() => setToast('Создание обращения появится в следующих версиях')}>Новое обращение</button><h2>Мои обращения</h2><div>Обращений нет.</div></div></>;

  const AdminScreen = () => <><Header title="Админ-панель" /><h2 className="admin-heading">Админ-панель (тестовые данные)</h2><div className="admin-stats">{[['Пользователей', '1'], ['Сделок всего', String(store.deals.length)], ['Завершённых', String(store.deals.filter((deal) => deal.status === 'Завершена').length)], ['Отменённых', String(store.deals.filter((deal) => deal.status === 'Отменена').length)], ['Открытых споров', '0'], ['Обращений', '0'], ['Сверка журнала операций', 'сходится']].map(([label, value]) => <div key={label}><span>{label}</span><b>{value}</b></div>)}</div><input className="admin-search" value={adminSearch} onChange={(event) => setAdminSearch(event.target.value)} placeholder="Найти пользователя по ID" aria-label="Найти пользователя по ID" />{adminSearch && <div className="admin-search-result">{adminSearch === '35194836' ? `${store.username} · ID 35194836 · активен` : 'Пользователь не найден'}</div>}<h2 className="admin-heading">Споры</h2><div className="admin-empty">Споров нет.</div><h2 className="admin-heading">Журнал действий</h2><div className="admin-log">{store.activities.slice(0, 5).map((activity) => <div key={activity.id}><span>{activity.title}</span><small>{activity.date}</small></div>)}</div><button className="profile-action-button" onClick={() => { setStore({ ...initialStore, balances: { ...initialStore.balances }, activities: [...initialStore.activities], deals: [] }); setToast('Демо-данные сброшены'); }}>Сбросить демо-данные</button></>;

  const TradeForm = () => {
    const offer = offers[selectedOffer];
    const currentPrice = priceFor(offer);
    const value = Number(amount) || 0;
    const units = value / currentPrice;
    const valid = value >= offer.min && value <= offer.max;
    return <><Header title="Новая сделка" />
      <div className="form-intro"><span className={`trader-avatar trader-${offer.color}`}>{offer.initials}</span><span><b>{offer.name}</b><small><span className="star">★</span> {offer.rating} · {offer.completed} сделок</small></span><span className="status-pill status-active"><i />Онлайн</span></div>
      <div className="trade-quote"><span>{mode} {asset}</span><b>{rub(currentPrice)} ₽ <small>/ {asset}</small></b><span className="quote-rate">Курс зафиксируется для демо-сделки</span></div>
      <label className="field-label" htmlFor="trade-amount">Сумма в рублях</label>
      <div className="amount-input-wrap"><input id="trade-amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value.replace(',', '.'))} /><span>₽</span><button onClick={() => setAmount(mode === 'Продать' ? String(Math.min(offer.max, store.balances[asset] * currentPrice)) : '5000')}>Макс.</button></div>
      <div className="amount-presets">{['1 000', '5 000', '10 000', '25 000'].map((preset) => <button key={preset} onClick={() => setAmount(preset.replace(' ', ''))}>{preset} ₽</button>)}</div>
      <div className="trade-details"><div><span>{mode === 'Купить' ? 'Вы получите' : 'Вы отдаёте'}</span><b>{qty(units, asset)} {asset}</b></div><div><span>{mode === 'Купить' ? 'Внутренний баланс' : 'Получите на баланс'}</span><b>{mode === 'Купить' ? 'Демо-рубли' : `${rub(value)} ₽`}</b></div><div><span>Комиссия</span><b className="positive">0 ₽</b></div><div><span>Лимит продавца</span><b>{rub(offer.min)} – {rub(offer.max)} ₽</b></div></div>
      {mode === 'Продать' && <div className="inline-note"><LockKeyhole size={15} /> {qty(units, asset)} {asset} будут временно зарезервированы в демо-сделке.</div>}
      {!valid && <div className="form-error">Сумма должна быть от {rub(offer.min)} до {rub(offer.max)} ₽</div>}
      <button className="primary-button wide-button" onClick={createDeal} disabled={!valid}>{mode} {asset} <ArrowRight size={17} /></button>
      <p className="form-disclaimer"><ShieldCheck size={14} /> Симуляция сделки. Перевод денег не выполняется.</p>
    </>;
  };

  const DealScreen = () => currentDeal ? <><Header title={`Сделка ${currentDeal.id}`} />
    <div className="deal-status-card"><div className="deal-status-icon">{currentDeal.status === 'Завершена' ? <CheckCheck size={22} /> : <Clock3 size={22} />}</div><div><b>{currentDeal.status}</b><span>{currentDeal.status === 'Завершена' ? 'Демо-сделка завершена' : 'Общайтесь в чате и завершите демо-сделку'}</span></div><span className={`status-pill status-${currentDeal.status === 'Завершена' ? 'done' : 'active'}`}><i />{currentDeal.status}</span></div>
    <div className="deal-detail-card"><div className="detail-trader"><span className="trader-avatar trader-violet">{currentDeal.trader.slice(0, 1).toUpperCase()}</span><span><b>{currentDeal.trader}</b><small>Рейтинг 99,8% · демо-профиль</small></span><button className="icon-button" onClick={() => setToast('Профиль демо-контрагента')} aria-label="Профиль контрагента"><ChevronRight size={17} /></button></div>
      <div className="deal-big-amount"><span>{currentDeal.side} {currentDeal.asset}</span><b>{qty(currentDeal.amount, currentDeal.asset)} <small>{currentDeal.asset}</small></b><strong>{rub(currentDeal.rub)} ₽</strong></div>
      <div className="detail-grid"><span>Номер сделки</span><b>{currentDeal.id}</b><span>Курс</span><b>{rub(currentDeal.price)} ₽ / {currentDeal.asset}</b><span>Создана</span><b>{currentDeal.date}</b><span>Способ расчёта</span><b>Внутренний демо-баланс</b><span>Комиссия</span><b>0 ₽</b></div>
    </div>
    {currentDeal.status !== 'Завершена' && <div className="escrow-note"><LockKeyhole size={16} /><span><b>Безопасная демо-сделка</b><small>Состояние и перевод средств существуют только в этом прототипе.</small></span></div>}
    <div className="chat-heading"><div><h2>Чат сделки</h2><span>Сообщения видны только вам в этом демо</span></div><MessageCircle size={19} /></div>
    <div className="chat-messages">{currentDeal.messages.map((message, index) => <div className={`chat-bubble ${index > 0 ? 'mine' : ''}`} key={`${currentDeal.id}-${index}`}><p>{message}</p><small>{index === 0 ? currentDeal.trader : 'Вы'} · {currentDeal.date.split(', ')[1]}</small></div>)}</div>
    {currentDeal.status === 'В процессе' || currentDeal.status === 'Ожидает подтверждения' ? <><div className="chat-input-wrap"><input value={chatText} onChange={(event) => setChatText(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') sendMessage(); }} placeholder="Написать сообщение…" aria-label="Сообщение в чате" /><button onClick={sendMessage} aria-label="Отправить сообщение" disabled={!chatText.trim()}><Send size={17} /></button></div><button className="primary-button wide-button complete-deal-button" onClick={() => completeDeal(currentDeal)}><Check size={17} /> Завершить демо-сделку</button><button className="cancel-deal-button" onClick={() => cancelDeal(currentDeal)}>Отменить и вернуть резерв</button></> : <div className="completed-banner"><CheckCheck size={17} /> {currentDeal.status === 'Отменена' ? 'Сделка отменена — резерв возвращён' : 'Сделка отмечена завершённой в демо'}</div>}
  </> : <><Header title="Сделка" /><div className="empty-state large-empty"><b>Сделка не найдена</b><button className="primary-button" onClick={closeScreen}>Вернуться</button></div></>;

  const TransferScreen = () => <><Header title="Внутренний перевод" /><div className="form-lead"><span className="form-lead-icon"><ArrowLeftRight size={21} /></span><h2>Перевод без границ</h2><p>Отправьте демо-актив другому пользователю по ID. Банки и карты не используются.</p></div>
    <label className="field-label" htmlFor="recipient-id">ID получателя</label><div className="text-input-wrap"><User size={17} /><input id="recipient-id" value={recipient} onChange={(event) => setRecipient(event.target.value)} placeholder="Например, 1024581" autoComplete="off" /></div>
    <label className="field-label">Актив для перевода</label><div className="asset-picker">{assetOrder.map((item) => <button key={item} className={asset === item ? 'selected' : ''} onClick={() => setAsset(item)}><span className={`coin-icon coin-${item.toLowerCase()}`}>{item === 'BTC' ? '₿' : item === 'TON' ? '◆' : item === 'RUB' ? '₽' : '₮'}</span>{item}</button>)}</div>
    <label className="field-label" htmlFor="transfer-amount">Сумма перевода <span>Доступно: {qty(store.balances[asset], asset)} {asset}</span></label>
    <div className="amount-input-wrap"><input id="transfer-amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value.replace(',', '.'))} /><span>{asset}</span><button onClick={() => setAmount(String(store.balances[asset]))}>Макс.</button></div>
    <label className="field-label" htmlFor="transfer-note">Комментарий <span>Необязательно</span></label><div className="text-input-wrap"><input id="transfer-note" value={memo} onChange={(event) => setMemo(event.target.value)} placeholder="Напишите сообщение" maxLength={80} /></div>
    <div className="transfer-summary"><span><LockKeyhole size={15} /> Внутренний перевод</span><span>Комиссия <b>0 {asset}</b></span></div>
    <button className="primary-button wide-button" onClick={reviewTransfer}>Проверить перевод <ArrowRight size={17} /></button><p className="form-disclaimer">Демо-операция изменит баланс только на этом устройстве. Реальная отправка не выполняется.</p>
  </>;

  const TransferReviewScreen = () => <><Header title="Подтверждение" /><div className="review-recipient"><span className="review-avatar">{recipient.trim().slice(0, 1).toUpperCase() || '?'}</span><span className="eyebrow">ПЕРЕВОД ПОЛЬЗОВАТЕЛЮ</span><b>ID {recipient.trim()}</b></div><div className="review-amount"><span>Вы отправляете</span><b>{qty(Number(amount), asset)} <small>{asset}</small></b><span>≈ {rub(Number(amount) * prices[asset])} ₽</span></div>  <div className="review-summary"><div><span>Получатель</span><b>ID {recipient.trim()}</b></div><div><span>Актив</span><b>{asset}</b></div><div><span>Комиссия</span><b className="positive">0 {asset}</b></div><div><span>Списать с баланса</span><b>{qty(Number(amount), asset)} {asset}</b></div><div className="review-divider" /><div><span>Способ</span><b>Внутренний перевод</b></div></div><div className="inline-note"><ShieldCheck size={15} /> Проверьте данные перед подтверждением. Тестовые средства останутся внутри демо-приложения.</div><SwipeToConfirm onConfirm={submitTransfer} label="Смахните, чтобы отправить" /><button className="cancel-deal-button" onClick={() => setScreen('Перевод')}>Изменить данные</button><p className="form-disclaimer">Перевод нельзя отменить после выполнения, даже в демо.</p></>;

  const CreditScreen = () => <><Header title="Демо-пополнение" /><div className="form-lead"><span className="form-lead-icon credit-icon"><Gift size={21} /></span><h2>Пополните тестовый баланс</h2><p>Начисление создаётся внутри демо-приложения. Карты, банковские реквизиты и реальные платежи не нужны.</p></div>
    <label className="field-label">Выберите актив</label><div className="asset-picker">{assetOrder.map((item) => <button key={item} className={asset === item ? 'selected' : ''} onClick={() => setAsset(item)}><span className={`coin-icon coin-${item.toLowerCase()}`}>{item === 'BTC' ? '₿' : item === 'TON' ? '◆' : item === 'RUB' ? '₽' : '₮'}</span>{item}</button>)}</div>
    <label className="field-label" htmlFor="credit-amount">Сумма начисления <span>Демо-функция</span></label><div className="amount-input-wrap"><input id="credit-amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value.replace(',', '.'))} /><span>{asset}</span></div>
    <div className="amount-presets">{(asset === 'RUB' ? ['1 000', '5 000', '10 000'] : ['10', '50', '100']).map((preset) => <button key={preset} onClick={() => setAmount(preset.replace(' ', ''))}>{preset} {asset}</button>)}</div>
    <div className="inline-note"><Sparkles size={15} /> Это только виртуальное пополнение для тестирования интерфейса.</div>
    <button className="primary-button wide-button" onClick={submitDemoCredit}>Начислить в демо <ArrowRight size={17} /></button><p className="form-disclaimer">Начисление видно только в этом браузере и не имеет реальной стоимости.</p>
  </>;

  const SettingsScreen = () => <><Header title={screen} /><div className="settings-form"><div className="form-lead"><span className="form-lead-icon"><Settings size={20} /></span><h2>Настройки профиля</h2><p>Настоящая авторизация в демо-версии отсутствует.</p></div><label className="field-label" htmlFor="profile-name">Отображаемое имя</label><div className="text-input-wrap"><User size={17} /><input id="profile-name" value={profileName} onChange={(event) => setProfileName(event.target.value.replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 20))} maxLength={20} /></div><button className="primary-button wide-button" onClick={() => { if (!profileName.trim()) return setToast('Имя не должно быть пустым'); setStore((current) => ({ ...current, username: profileName.trim() })); finishScreen('Имя профиля сохранено'); }}>Сохранить изменения <Check size={17} /></button><div className="about-card"><ShieldCheck size={17} /><span><b>Прототип для тестирования</b><small>Без бэкенда, реальных средств и платёжных данных. Настройки хранятся локально.</small></span></div></div></>;

  const AboutScreen = () => <><Header title="О приложении" /><div className="about-screen"><div className="about-logo">V</div><h2>Vesta P2P</h2><span className="version-pill">ДЕМО · версия 1.0</span><p>Концепт приложения для P2P-обмена с внутренними переводами между пользователями.</p><div className="about-card"><ShieldCheck size={18} /><span><b>Никаких реальных платежей</b><small>Все балансы, сделки и переводы — только симуляция в браузере.</small></span></div><div className="about-card"><Zap size={18} /><span><b>Данные на устройстве</b><small>Демо-состояние сохраняется локально в этом браузере.</small></span></div><span className="about-footer">Создано как интерактивный прототип интерфейса.</span></div></>;

  const content = () => {
    if (screen === 'Создать сделку') return <TradeForm />;
    if (screen === 'Сделка') return <DealScreen />;
    if (screen === 'Перевод') return <TransferScreen />;
    if (screen === 'Проверка перевода') return <TransferReviewScreen />;
    if (screen === 'Пополнение') return <CreditScreen />;
    if (screen === 'Настройки') return <SettingsScreen />;
    if (screen === 'О приложении') return <AboutScreen />;
    if (screen === 'Актив') return <AssetDetailScreen />;
    if (screen === 'Поддержка') return <SupportScreen />;
    if (screen === 'Админ-панель') return <AdminScreen />;
    if (screen) return <><Header title={screen} /><div className="empty-state large-empty"><span className="empty-icon"><CircleHelp size={21} /></span><b>Раздел появится позже</b><button className="primary-button" onClick={closeScreen}>Понятно <Check size={16} /></button></div></>;
    if (tab === 'Главная') return <HomePage />;
    if (tab === 'P2P') return <P2PPage />;
    if (tab === 'Сделки') return <DealsPage />;
    if (tab === 'Кошелёк') return <WalletPage />;
    return <ProfilePage />;
  };

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      <div className="app-content">
        <div className="system-bar"><span>9:41</span><span className="system-symbols"><i className="signal-icon" /><i className="wifi-icon" /><i className="battery-icon" /></span></div>
        <main key={screen || tab} className={`main-content ${screen ? 'screen-content' : ''}`}>{content()}</main>
        {(!screen || ['Поддержка', 'Админ-панель', 'Актив', 'Настройки'].includes(screen)) && <Nav />}
        {success && <div className="success-overlay"><section className={`success-sheet success-${success.kind}`} role="dialog" aria-modal="true" aria-labelledby="success-title">
          <button className="success-close" aria-label="Закрыть сообщение" onClick={() => setSuccess(null)}><X size={17} /></button>
          <div className="success-visual"><span className="success-orbit orbit-one" /><span className="success-orbit orbit-two" /><span className="success-check"><CheckCheck size={30} /></span><span className="success-spark spark-one" /><span className="success-spark spark-two" /><span className="success-spark spark-three" /><span className="success-spark spark-four" /></div>
          <span className="success-caption"><i /> ДЕМО-ОПЕРАЦИЯ</span>
          <h2 id="success-title">{success.title}</h2>
          <p className="success-subtitle">{success.subtitle}</p>
          {success.amount !== undefined && success.asset && <div className="success-amount">{success.kind === 'transfer' ? '−' : '+'}{qty(success.amount, success.asset)} <small>{success.asset}</small><span>≈ {rub(success.amount * prices[success.asset])} ₽</span></div>}
          <div className="success-motion"><span className="motion-node motion-user"><User size={17} /></span><span className="motion-path"><i /><ArrowRight size={14} /></span><span className="motion-node motion-wallet"><Wallet size={17} /></span><span className="motion-note">{success.kind === 'transfer' ? 'Внутренний перевод без комиссии' : success.kind === 'deal' ? 'Баланс обновлён по итогам сделки' : success.kind === 'return' ? 'Резерв вернулся во внутренний баланс' : 'Демо-баланс обновлён'}</span></div>
          <button className="primary-button success-action" onClick={() => { if (success.destination) setTab(success.destination); setScreen(''); setSuccess(null); }}>{success.action}<ArrowRight size={17} /></button>
          <p className="success-footnote"><ShieldCheck size={13} /> Средства и операции существуют только в демо</p>
        </section></div>}
        {toast && <div className="toast" role="status"><span><Check size={15} /></span>{toast}<button aria-label="Закрыть" onClick={() => setToast('')}><X size={15} /></button></div>}
      </div>
    </div>
  );
}

export default App;
