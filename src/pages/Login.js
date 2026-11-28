import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/layout';
import { useTranslation } from '../i18n/LanguageProvider';
import '../styles/auth.css';
import api from '../api';

const Login = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage('');

    try {
      const { data } = await api.post('/api/users/login', {
        email: form.email.trim(),
        password: form.password,
      });
      const user = data.user || data;
      localStorage.setItem('ekrilly_current_user', JSON.stringify({
        id: user.id,
        name: user.fullname || user.name || form.email.trim(),
        email: user.email || form.email.trim(),
      }));
      setMessage(t('auth.login.success'));
      setTimeout(() => navigate('/'), 500);
    } catch (error) {
      setMessage(error.response?.data?.error || t('auth.login.error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Layout>
      <section className="auth-page">
        <div className="auth-card">
          <div className="auth-heading">
            <span className="auth-icon">⌂</span>
            <p>{t('auth.login.subtitle')}</p>
            <h1>{t('auth.login.title')}</h1>
          </div>
          <form className="auth-form" onSubmit={handleSubmit}>
            <label htmlFor="login-email">{t('auth.email')}</label>
            <input id="login-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />

            <label htmlFor="login-password">{t('auth.password')}</label>
            <input id="login-password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />

            <button className="auth-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? '...' : t('auth.login.button')}
            </button>
          </form>
          {message && <p className="auth-message">{message}</p>}
          <p className="auth-switch">{t('auth.login.noAccount')} <Link to="/register">{t('auth.register.title')}</Link></p>
        </div>
      </section>
    </Layout>
  );
};

export default Login;
