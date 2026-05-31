import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <img src="/images/logo.png" alt="Logo" style={{ width: 48, height: 48, borderRadius: '50%' }} loading="lazy" />
            <div>
              <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 16 }}>Bishnu Bhagawati</div>
              <div style={{ fontSize: 13, opacity: .7 }}>English School</div>
            </div>
          </div>
          <p style={{ fontSize: 14, opacity: .7, lineHeight: 1.7 }}>
            Nurturing minds and building futures since 2009. Providing quality education from Pre-school to Class 10.
          </p>
          <div className="footer-social">
            <a href="#" aria-label="Facebook"><i className="fab fa-facebook-f"></i></a>
            <a href="#" aria-label="Instagram"><i className="fab fa-instagram"></i></a>
            <a href="#" aria-label="YouTube"><i className="fab fa-youtube"></i></a>
            <a href="#" aria-label="WhatsApp"><i className="fab fa-whatsapp"></i></a>
          </div>
        </div>
        <div>
          <div className="footer-title">Quick Links</div>
          <Link to="/" className="footer-link">Home</Link>
          <Link to="/about" className="footer-link">About Us</Link>
          <Link to="/programs" className="footer-link">Programs</Link>
          <Link to="/admission" className="footer-link">Admission</Link>
          <Link to="/contact" className="footer-link">Contact</Link>
        </div>
        <div>
          <div className="footer-title">Programs</div>
          <Link to="/programs" className="footer-link">Pre-School (Pre-KG & KG)</Link>
          <Link to="/programs" className="footer-link">Primary (Class 1–5)</Link>
          <Link to="/programs" className="footer-link">Secondary (Class 6–10)</Link>
        </div>
        <div>
          <div className="footer-title">Contact Info</div>
          <p className="footer-link"><i className="fas fa-map-marker-alt" style={{ marginRight: 8, color: 'var(--color-gold)' }}></i>Birtamod-10, Biratpokhari, Jhapa, Nepal</p>
          <p className="footer-link"><i className="fas fa-phone" style={{ marginRight: 8, color: 'var(--color-gold)' }}></i>+977-23-540123</p>
          <p className="footer-link"><i className="fas fa-envelope" style={{ marginRight: 8, color: 'var(--color-gold)' }}></i>info@bbes.edu.np</p>
        </div>
      </div>
      <div className="footer-bottom">
        © {new Date().getFullYear()} Bishnu Bhagawati English School. All rights reserved.
      </div>
    </footer>
  );
}
