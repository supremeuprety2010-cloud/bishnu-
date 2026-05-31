import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout, type UserRole } from '../lib/auth';

interface SidebarItem {
  icon: string;
  label: string;
  key: string;
}

interface SidebarProps {
  items: SidebarItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  userName: string;
  userRole: UserRole;
}

export default function Sidebar({ items, activeKey, onSelect, userName, userRole }: SidebarProps) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const roleLabels: Record<string, string> = {
    it: 'IT Administrator',
    principal: 'Principal',
    accountant: 'Accountant',
    teacher: 'Teacher',
    student: 'Student',
    parent: 'Parent',
  };

  return (
    <>
      {/* Mobile top bar */}
      <div className="no-print" style={{
        display: 'none',
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 101,
        background: 'var(--color-navy)', padding: '12px 16px',
        alignItems: 'center', justifyContent: 'space-between',
      }} id="mobile-topbar">
        <button onClick={() => setOpen(!open)} style={{ background: 'none', border: 'none', color: 'white', fontSize: 20, cursor: 'pointer', minWidth: 44, minHeight: 44 }}>
          <i className="fas fa-bars"></i>
        </button>
        <span style={{ color: 'white', fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: 14 }}>BBES</span>
        <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: '#D4AF37', fontSize: 14, cursor: 'pointer', minWidth: 44, minHeight: 44 }}>
          <i className="fas fa-sign-out-alt"></i>
        </button>
      </div>
      <style>{`@media(max-width:768px){#mobile-topbar{display:flex!important;}}`}</style>

      {/* Sidebar */}
      <aside className={`sidebar no-print ${open ? 'open' : ''}`}>
        <div className="sidebar-header">
          <img src="/images/logo.png" alt="Logo" loading="lazy" />
          <div className="school-name">Bishnu Bhagawati<br />English School</div>
        </div>
        <nav className="sidebar-nav">
          {items.map(item => (
            <button
              key={item.key}
              className={`sidebar-link ${activeKey === item.key ? 'active' : ''}`}
              onClick={() => { onSelect(item.key); setOpen(false); }}
            >
              <i className={item.icon}></i>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{userName}</div>
              <div className="sidebar-user-role">{roleLabels[userRole]}</div>
            </div>
          </div>
          <button className="sidebar-link" onClick={handleLogout} style={{ marginTop: 8, color: '#EF4444' }}>
            <i className="fas fa-sign-out-alt"></i>
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {open && <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 99 }}></div>}

      {/* Mobile bottom nav */}
      <div className="mobile-nav no-print">
        <div className="mobile-nav-items">
          {items.slice(0, 5).map(item => (
            <button
              key={item.key}
              className={`mobile-nav-item ${activeKey === item.key ? 'active' : ''}`}
              onClick={() => onSelect(item.key)}
            >
              <i className={item.icon}></i>
              <span>{item.label.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
