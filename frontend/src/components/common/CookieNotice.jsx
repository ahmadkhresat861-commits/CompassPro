import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../../context/LanguageContext';

const KEY = 'cp_cookie_notice';

const read = () => {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
};
const write = () => {
  try { localStorage.setItem(KEY, '1'); } catch { /* storage unavailable */ }
};

// Informational notice: the site only uses essential browser storage
// (session, language, theme, notifications, login-attempt counter) and no tracking.
const CookieNotice = () => {
  const { isAr, darkMode } = useLang();
  const [dismissed, setDismissed] = useState(read);
  if (dismissed) return null;

  const text = isAr
    ? 'نستخدم تخزين المتصفح الضروري فقط (الجلسة واللغة والوضع الداكن) لتشغيل الموقع. لا نستخدم كوكيز إعلانية أو تتبّع.'
    : 'We only use essential browser storage (your session, language and theme) to run the site. No advertising or tracking cookies.';

  const accept = () => { write(); setDismissed(true); };

  return (
    <div
      role="region"
      aria-label={isAr ? 'إشعار الخصوصية' : 'Privacy notice'}
      style={{
        position: 'fixed',
        bottom: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 32px)',
        maxWidth: 640,
        zIndex: 10000,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 12,
        padding: '14px 18px',
        borderRadius: 14,
        background: darkMode ? '#1b1b1b' : '#ffffff',
        color: darkMode ? '#f0f0f0' : '#1a1a1a',
        border: `1px solid ${darkMode ? '#333' : '#D5E1F0'}`,
        boxShadow: '0 10px 30px rgba(0,51,102,0.18)',
        fontSize: 14,
        lineHeight: 1.6,
      }}
    >
      <p style={{ margin: 0, flex: '1 1 260px' }}>
        {text}{' '}
        <Link to="/privacy" style={{ color: darkMode ? '#F0A500' : '#003366', fontWeight: 700 }}>
          {isAr ? 'سياسة الخصوصية' : 'Privacy policy'}
        </Link>
      </p>
      <button
        type="button"
        onClick={accept}
        style={{
          background: '#003366',
          color: '#fff',
          border: 'none',
          borderRadius: 999,
          padding: '10px 22px',
          minHeight: 44,
          fontWeight: 700,
          fontSize: 14,
          cursor: 'pointer',
        }}
      >
        {isAr ? 'حسناً' : 'Got it'}
      </button>
    </div>
  );
};

export default CookieNotice;
