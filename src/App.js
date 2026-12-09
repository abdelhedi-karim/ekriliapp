import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { HelmetProvider } from 'react-helmet-async';
import { useEffect } from 'react';
import axios from 'axios';
import { LanguageProvider } from './i18n/LanguageProvider';
import { CurrencyProvider } from './CurrencyProvider';

import Home from './pages/home';
import About from './pages/about';
import NotFoundPage from './pages/404';
import ListingDetail from './pages/listingDetails';
import AdminDemandsList from "./pages/AdminDemandsList";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import EditHouse from "./pages/EditHouse";

function App() {
  useEffect(() => {
    const testServerConnection = async () => {
      try {
        console.log('Testing server connection...');
        const response = await axios.get('https://depanini.onrender.com');
        console.log('Server response:', response.data);
      } catch (error) {
        console.error('Error connecting to server:', error);
      }
    };
    testServerConnection();
  }, []);

  return (
    <HelmetProvider>
      <LanguageProvider>
      <CurrencyProvider>
      <Router>
        <Routes>
          <Route path="/" exact element={<Home />} />
          <Route path="/21911157Aa." exact element={<AdminDemandsList />} />
          <Route path="/a-propos" exact element={<About />} />
          <Route path="/fiche-logement/:id" exact element={<ListingDetail />} />
          <Route path="/404" exact element={<NotFoundPage />} />
          <Route path="/login" exact element={<Login />} />
          <Route path="/register" exact element={<Register />} />
          <Route path="/profil" exact element={<Profile />} />
          <Route path="/profil/houses/:id/edit" element={<EditHouse />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Routes>
      </Router>
      </CurrencyProvider>
      </LanguageProvider>
    </HelmetProvider>
  );
}

export default App;
