import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import DualOrbitLoader from '../common/DualOrbitLoader';
import './notifications.css';

const T = {
  en: {
    title: 'Notifications',
    bell: 'Notifications',
    unreadSuffix: 'unread',
    markAll: 'Mark all as read',
    loading: 'Loading notifications…',
    error: 'We couldn’t load your notifications. Refresh the page to try again.',
    emptyTitle: 'No notifications yet',
    emptyBody: 'Course updates and live session reminders will show up here.',
    emptyCta: 'Browse courses',
    unread: 'Unread',
    now: 'Just now',
  },
  ar: {
    title: 'الإشعارات',
    bell: 'الإشعارات',
    unreadSuffix: 'غير مقروء',
    markAll: 'تعليم الكل كمقروء',
    loading: 'جاري تحميل الإشعارات…',
    error: 'تعذّر تحميل إشعاراتك. حدّث الصفحة وحاول مرة أخرى.',
    emptyTitle: 'لا توجد إشعارات بعد',
    emptyBody: 'ستظهر هنا تحديثات دوراتك وتذكيرات الجلسات المباشرة.',
    emptyCta: 'تصفّح الكورسات',
    unread: 'غير مقروء',
    now: 'الآن',
  },
};

const ICONS = {
  bell: (
    <>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </>
  ),
  video: (
    <>
      <path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5" />
      <rect x="2" y="6" width="14" height="12" rx="2" />
    </>
  ),
  cap: (
    <>
      <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
      <path d="M22 10v6" />
      <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
};

// Pick an icon from the notification text (titles are stored in the DB).
const iconFor = (n) => {
  const s = `${n.title || ''} ${n.message || ''}`;
  if (/session|live|zoom|جلسة|مباشر/i.test(s)) return 'video';
  if (/complet|certificate|congrat|أكمل|شهادة/i.test(s)) return 'cap';
  if (/enrol|تسجيل/i.test(s)) return 'check';
  return 'bell';
};

const Icon = ({ name, size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {ICONS[name]}
  </svg>
);

const timeAgo = (dateStr, lang, nowLabel) => {
  const d = new Date(dateStr);
  const secs = Math.round((d.getTime() - Date.now()) / 1000);
  const abs = Math.abs(secs);
  const locale = lang === 'ar' ? 'ar-SA' : 'en-US';
  if (abs < 60) return nowLabel;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  if (abs < 3600) return rtf.format(Math.round(secs / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(secs / 3600), 'hour');
  if (abs < 7 * 86400) return rtf.format(Math.round(secs / 86400), 'day');
  return d.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });
};

const NotificationBell = ({
  rootRef,
  lang,
  open,
  onToggle,
  onClose,
  notifications,
  unread,
  isRead,
  loading,
  error,
  onMarkAll,
  onMarkOne,
}) => {
  const tx = T[lang] || T.en;
  const btnRef = useRef(null);
  const [prevUnread, setPrevUnread] = useState(0);
  const [ringKey, setRingKey] = useState(0);

  // Ring once when the page loads with unread items and whenever a new one arrives.
  if (!loading && unread !== prevUnread) {
    setPrevUnread(unread);
    if (unread > prevUnread) setRingKey(ringKey + 1);
  }

  // Esc closes the panel and returns focus to the bell.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose();
        btnRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const label = unread > 0 ? `${tx.bell}, ${unread} ${tx.unreadSuffix}` : tx.bell;
  const showEmpty = !loading && !error && notifications.length === 0;
  const showList = !loading && !error && notifications.length > 0;

  return (
    <div className="cp-notif" ref={rootRef}>
      <button
        ref={btnRef}
        type="button"
        className="cp-bell-btn"
        onClick={onToggle}
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="cp-notif-panel"
      >
        <svg
          className="cp-bell-svg"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <g key={ringKey} className={ringKey > 0 ? 'cp-bell-swing is-ringing' : 'cp-bell-swing'}>
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <path className="cp-bell-clapper" d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          </g>
        </svg>
        {unread > 0 && (
          <span className="cp-bell-badge" aria-hidden="true">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          id="cp-notif-panel"
          className="cp-notif-panel"
          role="region"
          aria-label={tx.title}
        >
          <div className="cp-notif-head">
            <h3 className="cp-notif-title">
              {tx.title}
              {unread > 0 && <span className="cp-notif-count">{unread}</span>}
            </h3>
            {unread > 0 && (
              <button type="button" className="cp-notif-markall" onClick={onMarkAll}>
                {tx.markAll}
              </button>
            )}
          </div>

          {loading && (
            <div className="cp-notif-state" role="status">
              <DualOrbitLoader size={28} />
              <p>{tx.loading}</p>
            </div>
          )}

          {!loading && error && (
            <div className="cp-notif-state" role="alert">
              <p>{tx.error}</p>
            </div>
          )}

          {showEmpty && (
            <div className="cp-notif-state cp-notif-empty">
              <span className="cp-notif-empty-icon" aria-hidden="true">
                <Icon name="bell" size={24} />
              </span>
              <h4>{tx.emptyTitle}</h4>
              <p>{tx.emptyBody}</p>
              <Link to="/courses" className="cp-notif-cta" onClick={onClose}>
                {tx.emptyCta}
              </Link>
            </div>
          )}

          {showList && (
            <ul className="cp-notif-list">
              {notifications.map((n) => {
                const read = isRead(n);
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      className={read ? 'cp-notif-item' : 'cp-notif-item is-unread'}
                      onClick={() => onMarkOne(n.id)}
                    >
                      <span className="cp-notif-ico" aria-hidden="true">
                        <Icon name={iconFor(n)} />
                      </span>
                      <span className="cp-notif-body">
                        <span className="cp-notif-item-title" dir="auto">
                          {!read && <span className="cp-sr">{tx.unread}: </span>}
                          {n.title}
                        </span>
                        {n.message && <span className="cp-notif-msg" dir="auto">{n.message}</span>}
                        <time
                          className="cp-notif-time"
                          dateTime={n.created_at}
                          title={new Date(n.created_at).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US')}
                        >
                          {timeAgo(n.created_at, lang, tx.now)}
                        </time>
                      </span>
                      {!read && <span className="cp-notif-dot" aria-hidden="true" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
