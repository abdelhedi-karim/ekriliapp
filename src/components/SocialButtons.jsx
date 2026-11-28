import React from 'react';
import { FaWhatsapp, FaPhone, FaFacebook, FaEnvelope } from 'react-icons/fa';
import { useTranslation } from '../i18n/LanguageProvider';
import '../styles/home.css';

const SocialButtons = () => {
  const { t } = useTranslation();

  return (
    <div className="social-buttons-right">
      <a
        href="https://wa.me/21621911157"
        className="social-button whatsapp"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('contact.whatsapp')}
      >
        <FaWhatsapp />
      </a>
      <a href="tel:+21621911157" className="social-button phone" aria-label={t('contact.phone')}>
        <FaPhone />
      </a>
      <a
        href="https://www.facebook.com/profile.php?id=61575902696209"
        className="social-button facebook"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('contact.facebook')}
      >
        <FaFacebook />
      </a>
      <a href="mailto:ekrilly-immo@proton.me" className="social-button mail" aria-label={t('contact.email')}>
        <FaEnvelope />
      </a>
    </div>
  );
};

export default SocialButtons;
