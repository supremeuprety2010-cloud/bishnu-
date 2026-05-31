import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { supabase } from '../lib/supabase';

function useScrollAnimation() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
        obs.disconnect();
      }
    }, { threshold: 0.1 });
    el.style.opacity = '0';
    el.style.transform = 'translateY(40px)';
    el.style.transition = 'all 0.7s cubic-bezier(0.4,0,0.2,1)';
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [val, setVal] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        const dur = 1500;
        const start = Date.now();
        const anim = () => {
          const elapsed = Date.now() - start;
          const progress = Math.min(elapsed / dur, 1);
          setVal(Math.floor(progress * target));
          if (progress < 1) requestAnimationFrame(anim);
        };
        anim();
        obs.disconnect();
      }
    }, { threshold: 0.5 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [target]);

  return <div ref={ref} className="counter-number">{val}{suffix}</div>;
}

export default function HomePage() {
  const [popup, setPopup] = useState<any>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('website_popups').select('*').eq('is_active', true).limit(1);
      if (data && data.length > 0) setPopup(data[0]);
    })();
  }, []);

  const introRef = useScrollAnimation();
  const missionRef = useScrollAnimation();
  const visionRef = useScrollAnimation();
  const valuesRef = useScrollAnimation();
  const programsRef = useScrollAnimation();
  const newsRef = useScrollAnimation();

  return (
    <>
      <Navbar />

      {/* Popup */}
      {popup && (
        <div className="popup-modal" onClick={e => { if (e.target === e.currentTarget) setPopup(null); }}>
          <div className="popup-content" style={{ animation: 'popIn .4s ease' }}>
            <button className="popup-close" onClick={() => setPopup(null)}>
              <i className="fas fa-times"></i>
            </button>
            {popup.image_url && <img src={popup.image_url} alt="" className="popup-image" />}
            <div className="popup-body">
              <div className="popup-title">{popup.title}</div>
              <p style={{ color: '#666', lineHeight: 1.7 }}>{popup.body}</p>
            </div>
          </div>
        </div>
      )}
      <style>{`@keyframes popIn{from{transform:scale(.8);opacity:0}to{transform:scale(1);opacity:1}}`}</style>

      {/* Hero */}
      <section className="hero">
        <div className="hero-bg" style={{ backgroundImage: 'url(/images/school-building.jpg)' }}></div>
        <div className="hero-overlay"></div>
        <div className="hero-content">
          <div style={{ marginBottom: 24 }}>
            <img src="/images/logo.png" alt="Logo" style={{ width: 100, height: 100, borderRadius: '50%', border: '3px solid rgba(212,175,55,.4)' }} loading="lazy" />
          </div>
          <h1 className="hero-title">Bishnu Bhagawati English School</h1>
          <p className="hero-tagline">Nurturing Minds, Building Futures</p>
          <Link to="/admission" className="btn btn-primary" style={{ fontSize: 16, padding: '16px 40px' }}>
            <i className="fas fa-arrow-right"></i> Apply Now
          </Link>
        </div>
      </section>

      {/* Introduction */}
      <div ref={introRef} className="section" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 48, alignItems: 'center' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 36, color: 'var(--color-navy)', marginBottom: 16 }}>
            Welcome to <span style={{ color: 'var(--color-gold)' }}>BBES</span>
          </h2>
          <p style={{ color: '#555', lineHeight: 1.8, fontSize: 16, marginBottom: 16 }}>
            Located in the heart of Birtamod, Bishnu Bhagawati English School has been a beacon of quality education in Jhapa since its establishment. We provide a nurturing environment where students from Pre-school to Class 10 can grow academically, socially, and personally.
          </p>
          <p style={{ color: '#555', lineHeight: 1.8, fontSize: 16 }}>
            Our dedicated faculty, modern facilities, and comprehensive curriculum prepare students for academic excellence while instilling strong values and life skills that last a lifetime.
          </p>
        </div>
        <div>
          <img src="/images/classroom.jpg" alt="Classroom" loading="lazy" style={{ width: '100%', borderRadius: 20, boxShadow: '0 20px 60px rgba(0,0,0,.12)' }} />
        </div>
      </div>

      {/* Mission */}
      <div style={{ background: '#f8f9fc', padding: '80px 24px' }}>
        <div ref={missionRef} className="section" style={{ padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 48, alignItems: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: 80, height: 80, borderRadius: 20, background: 'rgba(212,175,55,.1)', color: 'var(--color-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, margin: '0 auto 16px' }}>
              <i className="fas fa-bullseye"></i>
            </div>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 32, color: 'var(--color-navy)', marginBottom: 16 }}>Our Mission</h2>
            <p style={{ color: '#555', lineHeight: 1.8, fontSize: 16, maxWidth: 500, margin: '0 auto' }}>
              To provide holistic, quality education that empowers every student to achieve academic excellence, develop critical thinking skills, and become responsible citizens who contribute positively to society.
            </p>
          </div>
          <div ref={visionRef} style={{ textAlign: 'center' }}>
            <div style={{ width: 80, height: 80, borderRadius: 20, background: 'rgba(212,175,55,.1)', color: 'var(--color-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, margin: '0 auto 16px' }}>
              <i className="fas fa-eye"></i>
            </div>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 32, color: 'var(--color-navy)', marginBottom: 16 }}>Our Vision</h2>
            <p style={{ color: '#555', lineHeight: 1.8, fontSize: 16, maxWidth: 500, margin: '0 auto' }}>
              To be a leading educational institution in Nepal, recognized for nurturing well-rounded individuals who excel in academics, embrace diversity, and lead with integrity in an ever-changing world.
            </p>
          </div>
        </div>
      </div>

      {/* Values */}
      <div ref={valuesRef} className="section">
        <h2 className="section-title">Our Core Values</h2>
        <p className="section-subtitle">The principles that guide everything we do</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24 }}>
          {[
            { icon: 'fas fa-shield-alt', title: 'Integrity', desc: 'We uphold honesty and strong moral principles in all our actions.' },
            { icon: 'fas fa-star', title: 'Excellence', desc: 'We strive for the highest standards in teaching and learning.' },
            { icon: 'fas fa-hands-helping', title: 'Respect', desc: 'We foster mutual respect among students, staff, and community.' },
            { icon: 'fas fa-lightbulb', title: 'Innovation', desc: 'We embrace creative thinking and modern teaching methodologies.' },
          ].map((v, i) => (
            <div key={i} className="value-card" style={{ transitionDelay: `${i * 0.1}s` }}>
              <div className="value-icon"><i className={v.icon}></i></div>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 18, color: 'var(--color-navy)', marginBottom: 8 }}>{v.title}</h3>
              <p style={{ color: '#666', fontSize: 14, lineHeight: 1.6 }}>{v.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Programs Preview */}
      <div style={{ background: '#f8f9fc', padding: '80px 24px' }}>
        <div ref={programsRef} className="section" style={{ padding: 0 }}>
          <h2 className="section-title">Our Programs</h2>
          <p className="section-subtitle">Comprehensive education from pre-school to secondary level</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
            {[
              { img: '/images/preschool.jpg', title: 'Pre-School', sub: 'Pre-KG & KG · Ages 3–5', desc: 'Play-based learning that builds strong foundations for early literacy and motor skills.' },
              { img: '/images/classroom.jpg', title: 'Primary Level', sub: 'Class 1–5 · Ages 6–10', desc: 'NEP-aligned curriculum focusing on foundational subjects, critical thinking, and creativity.' },
              { img: '/images/secondary.jpg', title: 'Secondary Level', sub: 'Class 6–10 · Ages 11–16', desc: 'SEE board preparation with comprehensive sciences, humanities, and career guidance.' },
            ].map((p, i) => (
              <div key={i} className="program-card">
                <img src={p.img} alt={p.title} loading="lazy" />
                <div className="program-card-body">
                  <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 20, color: 'var(--color-navy)', marginBottom: 4 }}>{p.title}</h3>
                  <p style={{ color: 'var(--color-gold)', fontSize: 13, fontWeight: 600, marginBottom: 12 }}>{p.sub}</p>
                  <p style={{ color: '#666', fontSize: 14, lineHeight: 1.6, marginBottom: 16 }}>{p.desc}</p>
                  <Link to="/programs" className="btn btn-outline btn-sm">Learn More <i className="fas fa-arrow-right" style={{ fontSize: 12 }}></i></Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* News */}
      <div ref={newsRef} className="section">
        <h2 className="section-title">Latest News</h2>
        <p className="section-subtitle">Stay updated with our school activities</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
          {[
            { date: 'Jan 15, 2025', title: 'Annual Sports Day 2025', excerpt: 'Our annual sports day was a grand success with students showcasing their athletic talents.' },
            { date: 'Dec 20, 2024', title: 'Science Exhibition Winners', excerpt: 'Congratulations to our students who won prizes at the district-level science exhibition.' },
            { date: 'Nov 10, 2024', title: 'Parent-Teacher Meeting', excerpt: 'The quarterly parent-teacher meeting discussed student progress and upcoming activities.' },
          ].map((n, i) => (
            <div key={i} className="card" style={{ transition: 'all .3s ease' }}>
              <span style={{ fontSize: 12, color: 'var(--color-gold)', fontWeight: 600 }}>{n.date}</span>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 18, color: 'var(--color-navy)', margin: '8px 0' }}>{n.title}</h3>
              <p style={{ color: '#666', fontSize: 14, lineHeight: 1.6 }}>{n.excerpt}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Stats Counter */}
      <div className="counter-section">
        <div className="counter-grid">
          {[
            { target: 500, suffix: '+', label: 'Students' },
            { target: 30, suffix: '+', label: 'Teachers' },
            { target: 10, suffix: '+', label: 'Classes' },
            { target: 15, suffix: '+', label: 'Years of Excellence' },
          ].map((s, i) => (
            <div key={i} className="counter-item">
              <AnimatedCounter target={s.target} suffix={s.suffix} />
              <div className="counter-label">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <Footer />
    </>
  );
}
