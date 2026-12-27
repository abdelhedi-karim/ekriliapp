import React from "react";
import { Link } from 'react-router-dom';
import PriceDisplay from './PriceDisplay';
import { useTranslation } from '../i18n/LanguageProvider';
import { calculateDiscountedNightlyPrice, RAMADAN_PROMOTION } from '../promotionUtils';

const LocationCard = ({ logement, linkToDetails = true }) => {
  const {id, cover, title, location, displayLocation, price, currency} = logement;
  const { t } = useTranslation();
  const hasPrice = price !== null && price !== undefined && price !== '';
  const promotionalPrice = hasPrice
    ? calculateDiscountedNightlyPrice(price)
    : NaN;
  const cardContent = (
    <>
      <div className="card-title">
        <h2>{title}</h2>
      </div>
      <img src={cover} alt={title} width={360} height={255} />
    </>
  );

  return (
    <article className="card-bloc-item">
      {linkToDetails ? (
        <Link to={`/fiche-logement/${id}`}>{cardContent}</Link>
      ) : (
        <div className="card-link-content">{cardContent}</div>
      )}
      {(location || hasPrice) && (
        <div className="card-meta">
          {(displayLocation || location) && (
            <p className="card-location">
              {t('filter.location')}: {displayLocation || location}
            </p>
          )}
          {hasPrice && (
            <div className="card-promo-price">
              <span className="card-promo-badge">-{RAMADAN_PROMOTION.discountPercent}%</span>
              <PriceDisplay
                className="card-price"
                price={promotionalPrice}
                currency={currency}
              />
            </div>
          )}
        </div>
      )}
    </article>
  );
};

export default LocationCard;