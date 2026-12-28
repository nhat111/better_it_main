import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { vi } from '../i18n/vi';
import { BrandMark } from './BrandMark';
import { Icon, type IconName } from './Icon';
import { UpdateBanner } from './UpdateBanner';

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: vi.nav.home, icon: 'home' },
  { to: '/kegel', label: vi.nav.kegel, icon: 'pulse' },
  { to: '/xa-don', label: vi.nav.bars, icon: 'bar' },
  { to: '/tien-do', label: vi.nav.progress, icon: 'chart' },
];

export function Layout() {
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  // 'default' is the first page of the visit: there is nothing to go back to.
  const closeSettings = () => void (key === 'default' ? navigate('/') : navigate(-1));
  return (
    <div className="shell">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <BrandMark />
          <span>Man<b>Fit</b></span>
        </NavLink>
        {pathname === '/cai-dat' ? (
          <button type="button" className="icon-btn" aria-label={vi.nav.closeSettings} onClick={closeSettings}>
            <Icon name="close" />
          </button>
        ) : (
          <NavLink to="/cai-dat" className="icon-btn" aria-label={vi.nav.settings}>
            <Icon name="gear" />
          </NavLink>
        )}
      </header>
      <main className="content">
        <UpdateBanner />
        <Outlet />
      </main>
      <nav className="tabbar" aria-label="Điều hướng chính">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.to === '/'} className={({ isActive }) => `tab${isActive || (t.to === '/xa-don' && pathname === '/xa-kep') ? ' active' : ''}`}>
            <Icon name={t.icon} />
            <span>{t.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
