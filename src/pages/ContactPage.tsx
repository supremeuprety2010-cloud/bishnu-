import { useState } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { showToast } from '../components/Toast';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    showToast('Message sent! We will get back to you soon.', 'success');
  };

  return (
    <>
      <Navbar />
      <section style={{ height: 400, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: `linear-gradient(rgba(11,26,51,.85),rgba(11,26,51,.7)), url(/images/school-building.jpg) center/cover` }}>
        <div style={{ textAlign: 'center', color: 'white' }}>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(32px,5vw,52px)', fontWeight: 900 }}>Contact Us</h1>
          <p style={{ fontSize: 18, opacity: .8, marginTop: 8 }}>Get in touch with us</p>
        </div>
      </section>

      <div className="section">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 32 }}>
          {/* Contact Info */}
          <div>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, color: 'var(--color-navy)', marginBottom: 24 }}>
              Get In <span style={{ color: 'var(--color-gold)' }}>Touch</span>
            </h2>

            {[
              { icon: 'fas fa-map-marker-alt', title: 'Address', text: 'Birtamod-10, Biratpokhari, Jhapa, Nepal' },
              { icon: 'fas fa-phone', title: 'Phone', text: '+977-23-540123' },
              { icon: 'fas fa-envelope', title: 'Email', text: 'info@bbes.edu.np' },
            ].map((c, i) => (
              <div key={i} style={{ display: 'flex', gap: 16, marginBottom: 24, alignItems: 'flex-start' }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(212,175,55,.1)', color: 'var(--color-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
                  <i className={c.icon}></i>
                </div>
                <div>
                  <h4 style={{ color: 'var(--color-navy)', marginBottom: 4 }}>{c.title}</h4>
                  <p style={{ color: '#666', fontSize: 14 }}>{c.text}</p>
                </div>
              </div>
            ))}

            <div className="card" style={{ marginTop: 16, background: 'var(--color-navy)', color: 'white' }}>
              <h4 style={{ fontFamily: 'var(--font-heading)', marginBottom: 8, color: 'var(--color-gold)' }}>
                <i className="fas fa-clock" style={{ marginRight: 8 }}></i> Office Hours
              </h4>
              <p style={{ fontSize: 14, opacity: .8 }}>Sunday – Friday: 7:00 AM – 4:00 PM</p>
              <p style={{ fontSize: 14, opacity: .8 }}>Saturday: Closed</p>
            </div>

            <div style={{ marginTop: 24 }}>
              <h4 style={{ color: 'var(--color-navy)', marginBottom: 12 }}>Follow Us</h4>
              <div className="footer-social">
                <a href="#" style={{ background: 'rgba(11,26,51,.1)', color: 'var(--color-navy)' }}><i className="fab fa-facebook-f"></i></a>
                <a href="#" style={{ background: 'rgba(11,26,51,.1)', color: 'var(--color-navy)' }}><i className="fab fa-instagram"></i></a>
                <a href="#" style={{ background: 'rgba(11,26,51,.1)', color: 'var(--color-navy)' }}><i className="fab fa-youtube"></i></a>
                <a href="#" style={{ background: 'rgba(11,26,51,.1)', color: 'var(--color-navy)' }}><i className="fab fa-whatsapp"></i></a>
              </div>
            </div>
          </div>

          {/* Form + Map */}
          <div>
            <div className="card" style={{ marginBottom: 24 }}>
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-navy)', marginBottom: 20 }}>Send us a Message</h3>
              {sent ? (
                <div style={{ textAlign: 'center', padding: 24 }}>
                  <i className="fas fa-check-circle" style={{ fontSize: 48, color: 'var(--color-success)', marginBottom: 16 }}></i>
                  <h4 style={{ color: 'var(--color-success)' }}>Message Sent!</h4>
                  <p style={{ color: '#666', marginTop: 8 }}>We'll get back to you soon.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input className="form-input" required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" required value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Message</label>
                    <textarea className="form-input" rows={4} required value={form.message} onChange={e => setForm(p => ({ ...p, message: e.target.value }))} style={{ resize: 'vertical' }}></textarea>
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                    Send Message <i className="fas fa-paper-plane"></i>
                  </button>
                </form>
              )}
            </div>

            <div style={{ borderRadius: 16, overflow: 'hidden', height: 300 }}>
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3565.1!2d87.98!3d26.65!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2sBirtamod%2C+Jhapa!5e0!3m2!1sen!2snp!4v1"
                width="100%" height="100%" style={{ border: 0 }} loading="lazy" title="Map"
                allowFullScreen
              ></iframe>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
