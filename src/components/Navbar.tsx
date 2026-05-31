import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const links = [
    { to: '/', label: 'Home' },
    { to: '/about', label: 'About' },
    { to: '/programs', label: 'Programs' },
    { to: '/admission', label: 'Admission' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <>
      <nav className={`floating-nav ${scrolled ? 'scrolled' : ''}`} style={!scrolled ? { background: 'rgba(11,26,51,0.7)', backdropFilter: 'blur(12px)' } : {}}>
        <div className="nav-inner">
          <Link to="/" className="nav-brand">
            <img src="/images/logo.png" alt="BBES Logo" loading="lazy" />
            <span>Bishnu Bhagawati English School</span>
          </Link>
          <div className="nav-links">
            {links.map(l => (
              <Link key={l.to} to={l.to} className={`nav-link ${location.pathname === l.to ? 'active' : ''}`}>
                {l.label}
              </Link>
            ))}
            <Link to="/login" className="nav-link nav-login">Login</Link>
          </div>
          <button className="hamburger" onClick={() => setMobileOpen(true)}>
            <i className="fas fa-bars"></i>
          </button>
        </div>
      </nav>
      {mobileOpen && (
        <div className="mobile-menu-overlay">
          <button className="mobile-menu-close" onClick={() => setMobileOpen(false)}>
            <i className="fas fa-times"></i>
          </button>
          {links.map(l => (
            <Link key={l.to} to={l.to} onClick={() => setMobileOpen(false)}>{l.label}</Link>
          ))}
          <Link to="/login" onClick={() => setMobileOpen(false)} style={{ color: '#D4AF37' }}>Login</Link>
        </div>
      )}
    </>
  );
}
