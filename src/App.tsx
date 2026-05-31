import { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';

const HomePage = lazy(() => import('./pages/HomePage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ProgramsPage = lazy(() => import('./pages/ProgramsPage'));
const AdmissionPage = lazy(() => import('./pages/AdmissionPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const ITPanel = lazy(() => import('./panels/ITPanel'));
const PrincipalPanel = lazy(() => import('./panels/PrincipalPanel'));
const AccountantPanel = lazy(() => import('./panels/AccountantPanel'));
const TeacherPanel = lazy(() => import('./panels/TeacherPanel'));
const StudentPanel = lazy(() => import('./panels/StudentPanel'));
const ParentPanel = lazy(() => import('./panels/ParentPanel'));

function LoadingFallback() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0B1A33' }}>
      <div className="spinner" style={{ borderTopColor: '#D4AF37' }}></div>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <div id="toast-container" className="toast-container"></div>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/programs" element={<ProgramsPage />} />
        <Route path="/admission" element={<AdmissionPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/panels/it/*" element={<ITPanel />} />
        <Route path="/panels/principal/*" element={<PrincipalPanel />} />
        <Route path="/panels/accountant/*" element={<AccountantPanel />} />
        <Route path="/panels/teacher/*" element={<TeacherPanel />} />
        <Route path="/panels/student/*" element={<StudentPanel />} />
        <Route path="/panels/parent/*" element={<ParentPanel />} />
      </Routes>
    </Suspense>
  );
}
