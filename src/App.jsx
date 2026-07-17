import { Routes, Route } from 'react-router-dom';
import ParticleBackground from './components/ParticleBackground';
import Home from './pages/Home';
import Login from './pages/admin/Login';
import AdminDashboard from './pages/admin/AdminDashboard';
import ProtectedRoute from './pages/admin/ProtectedRoute';
import TemplatePage from './pages/TemplatePage';
import AboutPage from './pages/AboutPage';

export default function App() {
  return (
    <>
      <ParticleBackground />
      <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/admin" element={
        <ProtectedRoute>
          <AdminDashboard />
        </ProtectedRoute>
      } />
      <Route path="/admin/login" element={<Login />} />
      <Route path="/template/:id" element={<TemplatePage />} />
      <Route path="/about" element={<AboutPage />} />
      </Routes>
    </>
  );
}
