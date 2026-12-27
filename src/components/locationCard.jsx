import React from "react";
import { Link } from 'react-router-dom';
import PriceDisplay from './PriceDisplay';
import { useTranslation } from '../i18n/LanguageProvider';

const LocationCard = ({ logement, linkToDetails = true }) => {
  const {id, cover, title, location, displayLocation, price, currency} = logement;
  const { t } = useTranslation();
  const hasPrice = price !== null && price !== undefined && price !== '';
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
            <PriceDisplay
              className="card-price"
              price={price}
              currency={currency}
            />
          )}
        </div>
      )}
    </article>
  );
};

export default LocationCard;