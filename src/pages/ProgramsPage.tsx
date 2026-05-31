import { useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

function ScrollAnimDiv({ children, style, className }: { children: React.ReactNode; style?: React.CSSProperties; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; obs.disconnect(); } }, { threshold: 0.1 });
    el.style.opacity = '0'; el.style.transform = 'translateY(40px)'; el.style.transition = 'all 0.7s ease';
    obs.observe(el); return () => obs.disconnect();
  }, []);
  return <div ref={ref} style={style} className={className}>{children}</div>;
}

const programs = [
  {
    img: '/images/preschool.jpg', title: 'Pre-School Program', level: 'Pre-KG & KG', ages: 'Ages 3–5',
    overview: ['Play-based learning methodology', 'Motor skills development through activities', 'Early literacy and numeracy foundations', 'Social and emotional development', 'Art, music, and creative expression'],
    goals: ['Build confidence and curiosity', 'Develop basic communication skills', 'Foster love for learning', 'Prepare for primary school readiness']
  },
  {
    img: '/images/classroom.jpg', title: 'Primary Level', level: 'Class 1–5', ages: 'Ages 6–10',
    overview: ['NEP-aligned comprehensive curriculum', 'Core subjects: English, Nepali, Math, Science, Social Studies', 'Computer literacy from Class 1', 'Physical education and sports', 'Extra-curricular activities and clubs'],
    goals: ['Strong foundation in core subjects', 'Critical thinking and problem-solving', 'Reading fluency and comprehension', 'Mathematical reasoning skills']
  },
  {
    img: '/images/secondary.jpg', title: 'Secondary Level', level: 'Class 6–10', ages: 'Ages 11–16',
    overview: ['SEE board examination preparation', 'Advanced Science with laboratory practicals', 'Mathematics and Optional Mathematics', 'English literature and creative writing', 'Career counseling and guidance'],
    goals: ['Academic excellence in SEE', 'Scientific inquiry and research skills', 'Leadership and teamwork', 'College and career readiness']
  }
];

export default function ProgramsPage() {
  return (
    <>
      <Navbar />
      <section style={{ height: 400, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: `linear-gradient(rgba(11,26,51,.85),rgba(11,26,51,.7)), url(/images/classroom.jpg) center/cover` }}>
        <div style={{ textAlign: 'center', color: 'white' }}>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(32px,5vw,52px)', fontWeight: 900 }}>Our Programs</h1>
          <p style={{ fontSize: 18, opacity: .8, marginTop: 8 }}>Comprehensive education for every stage</p>
        </div>
      </section>

      {programs.map((prog, i) => (
        <div key={i} style={{ background: i % 2 === 1 ? '#f8f9fc' : 'white', padding: '80px 24px' }}>
          <ScrollAnimDiv className="section" style={{ padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 48, alignItems: 'center', maxWidth: 1200, margin: '0 auto' }}>
            <div style={{ order: i % 2 === 1 ? 2 : 1 }}>
              <img src={prog.img} alt={prog.title} loading="lazy" style={{ width: '100%', borderRadius: 20, boxShadow: '0 20px 60px rgba(0,0,0,.1)' }} />
            </div>
            <div style={{ order: i % 2 === 1 ? 1 : 2 }}>
              <span className="badge badge-gold" style={{ marginBottom: 12, display: 'inline-block' }}>{prog.level} · {prog.ages}</span>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 32, color: 'var(--color-navy)', marginBottom: 20 }}>{prog.title}</h2>
              <h4 style={{ color: 'var(--color-navy)', marginBottom: 12, fontSize: 16 }}>Curriculum Overview</h4>
              <ul style={{ listStyle: 'none', padding: 0, marginBottom: 20 }}>
                {prog.overview.map((o, j) => (
                  <li key={j} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 8, color: '#555', fontSize: 14, lineHeight: 1.6 }}>
                    <i className="fas fa-check-circle" style={{ color: 'var(--color-success)', marginTop: 3 }}></i> {o}
                  </li>
                ))}
              </ul>
              <h4 style={{ color: 'var(--color-navy)', marginBottom: 12, fontSize: 16 }}>Learning Goals</h4>
              <ul style={{ listStyle: 'none', padding: 0, marginBottom: 24 }}>
                {prog.goals.map((g, j) => (
                  <li key={j} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 8, color: '#555', fontSize: 14, lineHeight: 1.6 }}>
                    <i className="fas fa-star" style={{ color: 'var(--color-gold)', marginTop: 3, fontSize: 12 }}></i> {g}
                  </li>
                ))}
              </ul>
              <Link to="/admission" className="btn btn-primary">Apply for Admission <i className="fas fa-arrow-right"></i></Link>
            </div>
          </ScrollAnimDiv>
        </div>
      ))}

      <Footer />
    </>
  );
}
