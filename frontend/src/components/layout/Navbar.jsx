import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { supabase } from '../../supabase';
import { useLang } from '../../context/LanguageContext';
import Avatar from '../common/Avatar';
import NotificationBell from './NotificationBell';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, toggleLang, lang, darkMode, toggleDark } = useLang();

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [showNotif, setShowNotif] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [lastRead, setLastRead] = useState(() => {
    try { return localStorage.getItem('notif_last_read'); } catch { return null; }
  });
  const [readIds, setReadIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('notif_read_ids') || '[]'); } catch { return []; }
  });

  // الإشعار مقروء إذا فُتح بمفرده أو سبق وقت "تعليم الكل كمقروء"
  const isRead = (n) =>
    readIds.includes(n.id) ||
    (lastRead && new Date(n.created_at) <= new Date(lastRead));
  const unread = notifications.filter((n) => !isRead(n)).length;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const searchInputRef = useRef(null);

  // إغلاق القوائم عند تغيّر الصفحة
  useEffect(() => {
    setMenuOpen(false);
    setShowProfile(false);
    setShowNotif(false);
    setSearchOpen(false);
  }, [location.pathname]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    navigate(q ? `/courses?q=${encodeURIComponent(q)}` : '/courses');
    setSearchOpen(false);
    setMenuOpen(false);
  };

  // إغلاق قائمة البروفايل عند الضغط خارجها
  useEffect(() => {
    if (!showProfile) return;
    const onDown = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfile(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [showProfile]);

  // تمييز الرابط الحالي
  const navCls = (path) =>
    location.pathname === path || location.pathname.startsWith(path + '/')
      ? 'active'
      : '';

  // ── تتبع حالة تسجيل الدخول ──────────────────────────────────────
  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();
      setUser(currentUser || null);
      setAuthLoading(false);
    };

    getUser();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user || null);
      }
    );

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  // ── جلب بيانات البروفايل (الصورة والاسم) ────────────────────────
  useEffect(() => {
    if (!user) {
      setProfile(null);
      return;
    }

    const fetchProfile = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('username, avatar_url, type')
        .eq('id', user.id)
        .maybeSingle();

      if (data) setProfile(data);
    };

    fetchProfile();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- depends on the user id only, not the whole user object
  }, [user?.id]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/home');
  };

  // ── جلب الإشعارات (للمسجلين دخول فقط) ──────────────────────────
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    const fetchNotifications = async () => {
      try {
        setLoading(true);
        setError(null);

        // جلب جميع الإشعارات العامة
        const { data, error: fetchError } = await supabase
          .from('notifications')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50);

        if (fetchError) throw fetchError;

        if (data) {
          setNotifications(data);
        }
      } catch (err) {
        setError(true);
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchNotifications();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- depends on the user id only, not the whole user object
  }, [user?.id, authLoading]);

  // ── Realtime Notifications (للمسجلين دخول فقط) ──────────────────
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('notifications-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
        },
        (payload) => {
          // إضافة الإشعار الجديد مباشرة في أعلى القائمة
          setNotifications((current) => [
            payload.new,
            ...current,
          ]);
        }
      )
      .subscribe();

    // تنظيف الاتصال عند مغادرة الصفحة
    return () => {
      supabase.removeChannel(channel);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- depends on the user id only, not the whole user object
  }, [user?.id]);
  useEffect(() => {
    if (!showNotif) return;

    const handleClickOutside = (e) => {
      if (
        notifRef.current &&
        !notifRef.current.contains(e.target)
      ) {
        setShowNotif(false);
      }
    };

    document.addEventListener(
      'mousedown',
      handleClickOutside
    );

    return () =>
      document.removeEventListener(
        'mousedown',
        handleClickOutside
      );
  }, [showNotif]);

  // ── فتح / إغلاق قائمة الإشعارات ────────────────────────────────
  const handleNotif = () => setShowNotif((v) => !v);
  const closeNotif = useCallback(() => setShowNotif(false), []);

  // ── تعليم الكل كمقروء ───────────────────────────────────────────
  const markAllRead = () => {
    const now = new Date().toISOString();
    setLastRead(now);
    try { localStorage.setItem('notif_last_read', now); } catch { /* ignore */ }
  };

  // ── تعليم إشعار واحد كمقروء ─────────────────────────────────────
  const markOneRead = (id) => {
    if (readIds.includes(id)) return;
    const next = [...readIds, id].slice(-200);
    setReadIds(next);
    try { localStorage.setItem('notif_read_ids', JSON.stringify(next)); } catch { /* ignore */ }
  };


  // ── الواجهة ──────────────────────────────────────────────────────
  return (
    <nav style={{ position: 'relative' }}>

      {/* اللوجو */}
      <h2
        onClick={() => navigate('/home')}
        style={{
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <img
          src="/logo-v2-160.webp" width="60" height="60"
          alt="CompassPro"
          className="cp-logo-hover"
          style={{
            height: '60px',
            width: '60px',
            objectFit: 'contain',
          }}
        />
      </h2>

      <button
        type="button"
        className="cp-hamburger"
        aria-label="Menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((v) => !v)}
      >
        <i className={menuOpen ? 'fas fa-times' : 'fas fa-bars'}></i>
      </button>

      <div
        className={`cp-nav-links${menuOpen ? ' open' : ''}`}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '5px',
          flexWrap: 'wrap',
        }}
      >

        <form
          className={`cp-search${searchOpen ? ' open' : ''}`}
          onSubmit={handleSearch}
          role="search"
        >
          <input
            ref={searchInputRef}
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={t.searchCourses}
            aria-label={t.searchCourses}
          />
          <button
            type={searchOpen || searchText ? 'submit' : 'button'}
            aria-label={t.searchCourses}
            onClick={(e) => {
              if (!searchOpen) {
                e.preventDefault();
                setSearchOpen(true);
                setTimeout(() => searchInputRef.current?.focus(), 50);
              }
            }}
          >
            <i className="fas fa-search"></i>
          </button>
        </form>

        <Link to="/home" className={navCls('/home')}>
          <i className="fas fa-home"></i>{' '}
          {t.home}
        </Link>

        <Link to="/courses" className={navCls('/courses')}>
          <i className="fas fa-book"></i>{' '}
          {t.courses}
        </Link>

        <Link to="/about" className={navCls('/about')}>
          <i className="fas fa-info-circle"></i>{' '}
          {t.about}
        </Link>

        <Link to="/services" className={navCls('/services')}>
          <i className="fas fa-concierge-bell"></i>{' '}
          {t.services}
        </Link>

        {user && (
          <Link to="/dashboard" className={navCls('/dashboard')}>
            <i className="fas fa-chart-bar"></i>{' '}
            {t.dashboard}
          </Link>
        )}

        <Link to="/sessions" className={navCls('/sessions')}>
          <i className="fas fa-video"></i>{' '}
          {t.sessions}
        </Link>

        <Link to="/contact" className={navCls('/contact')}>
          <i className="fas fa-headset"></i>{' '}
          {t.contact}
        </Link>

        {user && (
          <div ref={profileRef} style={{ position: 'relative', marginLeft: '8px' }}>
            <button
              type="button"
              className="cp-profile-btn"
              aria-haspopup="menu"
              aria-expanded={showProfile}
              onClick={() => setShowProfile((v) => !v)}
            >
              <Avatar
                src={profile?.avatar_url}
                name={profile?.username}
                email={user.email}
                size={30}
              />
              <i className="fas fa-chevron-down" style={{ fontSize: '0.7rem' }}></i>
            </button>

            {showProfile && (
              <div className={`cp-dropdown${darkMode ? ' dark' : ''}`} role="menu">
                <div className="cp-dropdown-head">
                  <strong>{profile?.username || user.email?.split('@')[0]}</strong>
                  <span>{user.email}</span>
                </div>
                <button type="button" className="cp-dd-item" onClick={() => navigate('/profile')}>
                  <i className="fas fa-user"></i> {t.profile}
                </button>
                {(profile?.type === 'instructor' || profile?.type === 'admin') && (
                  <button type="button" className="cp-dd-item" onClick={() => navigate('/instructor')}>
                    <i className="fas fa-chalkboard-teacher"></i> {lang === 'ar' ? 'لوحة المدرب' : 'Instructor Dashboard'}
                  </button>
                )}
                <button type="button" className="cp-dd-item" onClick={() => navigate('/dashboard')}>
                  <i className="fas fa-chart-bar"></i> {t.dashboard}
                </button>
                <button type="button" className="cp-dd-item danger" onClick={handleLogout}>
                  <i className="fas fa-sign-out-alt"></i> {lang === 'ar' ? 'تسجيل الخروج' : 'Logout'}
                </button>
              </div>
            )}
          </div>
        )}

        {!authLoading && !user && (
          <>
            <Link to="/login">
              <i className="fas fa-sign-in-alt"></i>{' '}
              {lang === 'ar' ? 'تسجيل الدخول' : 'Login'}
            </Link>

            <button
              onClick={() => navigate('/signup')}
              style={{
                background: '#f0a500',
                border: 'none',
                color: '#003366',
                padding: '8px 16px',
                borderRadius: '20px',
                cursor: 'pointer',
                fontWeight: '700',
                fontSize: '0.85rem',
              }}
            >
              <i className="fas fa-user-plus"></i>{' '}
              {lang === 'ar' ? 'إنشاء حساب' : 'Sign Up'}
            </button>
          </>
        )}

        {/* زر الوضع الليلي */}
        <button
          onClick={toggleDark}
          style={{
            background:
              'var(--cp-chip)',
            border: 'none',
            color: 'var(--cp-nav-fg)',
            padding: '6px 12px',
            borderRadius: '20px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '0.85rem',
            marginLeft: '5px',
          }}
        >
          {darkMode ? '☀️' : '🌙'}
        </button>

        {/* زر اللغة */}
        <button
          onClick={toggleLang}
          style={{
            background:
              'var(--cp-chip)',
            border: 'none',
            color: 'var(--cp-nav-fg)',
            padding: '6px 12px',
            borderRadius: '20px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '0.85rem',
            marginLeft: '5px',
          }}
        >
          {lang === 'en'
            ? '🌐 العربية'
            : '🌐 English'}
        </button>

        {/* جرس الإشعارات (للمسجلين دخول فقط) */}
        {user && (
          <NotificationBell
            rootRef={notifRef}
            lang={lang}
            open={showNotif}
            onToggle={handleNotif}
            onClose={closeNotif}
            notifications={notifications}
            unread={unread}
            isRead={isRead}
            loading={loading}
            error={error}
            onMarkAll={markAllRead}
            onMarkOne={markOneRead}
          />
        )}
      </div>
    </nav>
  );
};

export default Navbar;
