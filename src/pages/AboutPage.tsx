import { useRef, useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

function useScrollAnim() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; obs.disconnect(); } }, { threshold: 0.1 });
    el.style.opacity = '0'; el.style.transform = 'translateY(40px)'; el.style.transition = 'all 0.7s ease';
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

function Counter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [v, setV] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { const s = Date.now(); const a = () => { const p = Math.min((Date.now() - s) / 1500, 1); setV(Math.floor(p * target)); if (p < 1) requestAnimationFrame(a); }; a(); obs.disconnect(); } }, { threshold: 0.5 });
    obs.observe(el); return () => obs.disconnect();
  }, [target]);
  return <div ref={ref} className="counter-number">{v}{suffix}</div>;
}

export default function AboutPage() {
  const storyRef = useScrollAnim();
  const principalRef = useScrollAnim();
  const facultyRef = useScrollAnim();
  const infraRef = useScrollAnim();
  const timelineRef = useScrollAnim();

  const faculty = [
    { name: 'Ram K. Sharma', subject: 'Mathematics', photo: '' },
    { name: 'Sita Devi Thapa', subject: 'English', photo: '' },
    { name: 'Krishna Adhikari', subject: 'Science', photo: '' },
    { name: 'Meena Rai', subject: 'Nepali', photo: '' },
    { name: 'Binod Chaudhary', subject: 'Social Studies', photo: '' },
    { name: 'Puja Limbu', subject: 'Computer', photo: '' },
  ];

  return (
    <>
      <Navbar />
      {/* Hero Banner */}
      <section style={{ height: 400, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: `linear-gradient(rgba(11,26,51,.85),rgba(11,26,51,.7)), url(/images/school-building.jpg) center/cover` }}>
        <div style={{ textAlign: 'center', color: 'white' }}>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(32px,5vw,52px)', fontWeight: 900 }}>About Us</h1>
          <p style={{ fontSize: 18, opacity: .8, marginTop: 8 }}>Our Story, Mission & People</p>
        </div>
      </section>

      {/* Story */}
      <div ref={storyRef} className="section" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 48, alignItems: 'center' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 36, color: 'var(--color-navy)', marginBottom: 16 }}>Our <span style={{ color: 'var(--color-gold)' }}>Story</span></h2>
          <p style={{ color: '#555', lineHeight: 1.8, marginBottom: 16 }}>
            Bishnu Bhagawati English School was founded in 2009 with a vision to provide world-class education in Birtamod, Jhapa. What started as a small institution with 50 students has now grown into one of the most respected schools in the region with over 500 students.
          </p>
          <p style={{ color: '#555', lineHeight: 1.8 }}>
            Over the past 15+ years, we have consistently produced outstanding academic results, with our students excelling in SEE examinations and various national competitions. Our alumni are now serving in prestigious institutions across Nepal and abroad.
          </p>
        </div>
        <img src="/images/school-building.jpg" alt="School" loading="lazy" style={{ width: '100%', borderRadius: 20, boxShadow: '0 20px 60px rgba(0,0,0,.1)' }} />
      </div>

      {/* Principal */}
      <div style={{ background: '#f8f9fc', padding: '80px 24px' }}>
        <div ref={principalRef} className="section" style={{ padding: 0, textAlign: 'center', maxWidth: 700 }}>
          <img src="/images/principal.jpg" alt="Principal" loading="lazy" style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', border: '4px solid var(--color-gold)', margin: '0 auto 24px' }} />
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 28, color: 'var(--color-navy)', marginBottom: 4 }}>Principal's Message</h2>
          <p style={{ color: 'var(--color-gold)', fontWeight: 600, marginBottom: 20 }}>Mr. Bishnu Prasad Gautam</p>
          <p style={{ color: '#555', lineHeight: 1.8, fontSize: 16, fontStyle: 'italic' }}>
            "At Bishnu Bhagawati English School, we believe that every child has the potential to achieve greatness. Our role as educators is to nurture that potential through quality education, strong values, and a supportive environment. We are committed to preparing our students not just for examinations, but for life itself."
          </p>
        </div>
      </div>

      {/* Faculty */}
      <div ref={facultyRef} className="section">
        <h2 className="section-title">Our Faculty</h2>
        <p className="section-subtitle">Dedicated educators shaping young minds</p>
        <div className="faculty-grid">
          {faculty.map((f, i) => (
            <div key={i} className="faculty-card">
              <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--color-navy)', color: 'var(--color-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 700, margin: '0 auto 12px', fontFamily: 'var(--font-heading)' }}>
                {f.name.charAt(0)}
              </div>
              <h4 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-navy)', marginBottom: 4 }}>{f.name}</h4>
              <p style={{ fontSize: 13, color: 'var(--color-gold)', fontWeight: 600 }}>{f.subject}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="counter-section">
        <div className="counter-grid">
          {[{ target: 500, suffix: '+', label: 'Students' }, { target: 30, suffix: '+', label: 'Teachers' }, { target: 10, suffix: '+', label: 'Classes' }, { target: 15, suffix: '+', label: 'Years' }].map((s, i) => (
            <div key={i} className="counter-item"><Counter target={s.target} suffix={s.suffix} /><div className="counter-label">{s.label}</div></div>
          ))}
        </div>
      </div>

      {/* Infrastructure */}
      <div ref={infraRef} className="section">
        <h2 className="section-title">Our Infrastructure</h2>
        <p className="section-subtitle">Modern facilities for comprehensive learning</p>
        <div className="gallery-grid">
          {['/images/school-building.jpg', '/images/classroom.jpg', '/images/preschool.jpg', '/images/secondary.jpg', '/images/classroom.jpg', '/images/school-building.jpg'].map((img, i) => (
            <img key={i} src={img} alt={`Infrastructure ${i + 1}`} loading="lazy" />
          ))}
        </div>
      </div>

      {/* Timeline */}
      <div style={{ background: '#f8f9fc', padding: '80px 24px' }}>
        <div ref={timelineRef} className="section" style={{ padding: 0 }}>
          <h2 className="section-title">Our Journey</h2>
          <p className="section-subtitle">Milestones in our path to excellence</p>
          <div className="timeline" style={{ maxWidth: 600, margin: '0 auto' }}>
            {[
              { year: '2009', text: 'School established with 50 students and 5 teachers' },
              { year: '2012', text: 'Expanded to secondary level (Class 6–10)' },
              { year: '2015', text: 'First batch of SEE students with 100% pass rate' },
              { year: '2018', text: 'New building inaugurated with modern labs and library' },
              { year: '2020', text: 'Launched digital learning platform during pandemic' },
              { year: '2023', text: 'Crossed 500 students milestone' },
              { year: '2025', text: 'Launching advanced STEM and arts programs' },
            ].map((t, i) => (
              <div key={i} className="timeline-item">
                <div className="timeline-year">{t.year}</div>
                <p style={{ color: '#555', lineHeight: 1.6, marginTop: 4 }}>{t.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
