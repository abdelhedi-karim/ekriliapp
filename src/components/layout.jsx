import React, { useState } from "react";
import { NavLink } from "react-router-dom";


import { useTranslation } from '../i18n/LanguageProvider';
import { useCurrency } from '../CurrencyProvider';
import SocialButtons from './SocialButtons';

const Layout = ({ children }) => {
  const [isAuthenticated] = useState(() => Boolean(localStorage.getItem('ekrilly_current_user')));
  const { t, lang, setLang } = useTranslation();
  const { displayCurrency, setDisplayCurrency, rateStatus } = useCurrency();

  return (
    <>
      <header>
        <div className="logo-kasa">
          <NavLink to="/">
            <div className="auth-heading">
              <h6 className="ekrilly">ekrilly.com</h6>
            </div>
          </NavLink>
        </div>
        <ul className="nav-list">
          <li className="nav-item">
            <NavLink className="nav-link" to="/a-propos">
              {t('nav.about')}
            </NavLink>
          </li>
          {!isAuthenticated ? (
            <>
              <li className="nav-item">
                <NavLink className="nav-link" to="/login">
                  {t('auth.login.title')}
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/register">
                  {t('auth.register.title')}
                </NavLink>
              </li>
            </>
          ) : (
            <li className="nav-item">
              <NavLink className="nav-link" to="/profil">
                {t('profile.title')}
              </NavLink>
            </li>
          )}
          <li className="nav-item">
            <select
              value={lang}
              onChange={(event) => setLang(event.target.value)}
              className="lang-toggle"
              aria-label={t('language.label')}
            >
              <option value="fr">{t('language.fr')}</option>
              <option value="en">{t('language.en')}</option>
              <option value="ar">{t('language.ar')}</option>
            </select>
          </li>
          <li className="nav-item currency-menu">
            <select
              value={displayCurrency}
              onChange={(event) => setDisplayCurrency(event.target.value)}
              className="currency-toggle"
              aria-label={t('currency.displayLabel')}
            >
              <option value="EUR">{t('currency.euro')}</option>
              <option value="USD">{t('currency.usDollar')}</option>
              <option value="TND">{t('currency.tunisianDinar')}</option>
            </select>

            {rateStatus !== 'ready' && (
              <small role={rateStatus === 'error' ? 'alert' : 'status'}>
                {rateStatus === 'error'
                  ? t('currency.rateUnavailable')
                  : t('currency.loadingRates')}
              </small>
            )}
          </li>
        </ul>
      </header>
      <main>
        {children}
        <SocialButtons />
      </main>
      <footer>
        <p>{t('footer.copyright')}</p>
      </footer>
    </>
  );
};

export default Layout;
