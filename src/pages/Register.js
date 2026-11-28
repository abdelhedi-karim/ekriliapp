import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/layout';
import { useTranslation } from '../i18n/LanguageProvider';
import '../styles/auth.css';
import api from '../api';

const Register = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullname: '',
    email: '',
    whatsapp: '',
    password: '',
    confirmPassword: '',
  });
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (form.password !== form.confirmPassword) {
      setMessage(t('auth.register.passwordMatch'));
      return;
    }

    setIsSubmitting(true);
    setMessage('');

    try {
      const { data } = await api.post('/api/users/register', {
        fullname: form.fullname.trim(),
        email: form.email.trim(),
        whatsapp: form.whatsapp.trim() || null,
        type: 'client',
        password: form.password,
      });
      const user = data.user || data;
      localStorage.setItem('ekrilly_current_user', JSON.stringify({
        id: user.id,
        name: user.fullname || user.name || form.fullname.trim(),
        email: user.email || form.email.trim(),
      }));
      setMessage(t('auth.register.success'));
      setTimeout(() => navigate('/'), 500);
    } catch (error) {
      setMessage(error.response?.data?.error || t('auth.register.error'));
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
            <p>{t('auth.register.subtitle')}</p>
            <h1>{t('auth.register.title')}</h1>
          </div>
          <form className="auth-form" onSubmit={submit}>
            <label htmlFor="register-name">{t('auth.name')}</label>
            <input id="register-name" type="text" value={form.fullname} onChange={(e) => setForm({ ...form, fullname: e.target.value })} required />

            <label htmlFor="register-email">{t('auth.email')}</label>
            <input id="register-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />

            <label htmlFor="register-whatsapp">{t('auth.whatsapp')}</label>
            <input id="register-whatsapp" type="tel" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />

            <label htmlFor="register-password">{t('auth.password')}</label>
            <input id="register-password" type="password" minLength="8" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />

            <label htmlFor="register-confirm">{t('auth.confirmPassword')}</label>
            <input id="register-confirm" type="password" minLength="8" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} required />

            <button className="auth-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? '...' : t('auth.register.button')}
            </button>
          </form>
          {message && <p className="auth-message">{message}</p>}
          <p className="auth-switch">{t('auth.register.hasAccount')} <Link to="/login">{t('auth.login.title')}</Link></p>
        </div>
      </section>
    </Layout>
  );
};

export default Register;
