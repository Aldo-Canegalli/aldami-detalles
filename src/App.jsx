import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import StorefrontPage from './pages/StorefrontPage';
import AdminPage from './pages/AdminPage';
import LegalPage from './pages/LegalPage';
import ComplaintsBookPage from './pages/ComplaintsBookPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<StorefrontPage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="/terminos" element={<LegalPage section="terminos" />} />
      <Route path="/privacidad" element={<LegalPage section="privacidad" />} />
      <Route path="/envios-devoluciones" element={<LegalPage section="envios" />} />
      <Route path="/libro-reclamaciones" element={<ComplaintsBookPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
