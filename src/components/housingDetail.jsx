import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from '../i18n/LanguageProvider';
import SlideShow from './slideShow';
import RatingStar from './ratingStar';
import Collapse from './collapse';
import api from '../api';
import { mapHouseToListing } from '../houseUtils';
import PriceDisplay from './PriceDisplay';
import { formatCurrency, supportedCurrencies } from '../currencyUtils';
import { calculateDiscountedNightlyPrice, calculateStayPrice, countPromotionNights, RAMADAN_PROMOTION } from '../promotionUtils';
import '../styles/auth.css';

const getStoredUser = () => {
    try {
        const user = JSON.parse(localStorage.getItem('ekrilly_current_user') || 'null');
        return user && user.id !== undefined && user.id !== null && user.id !== ''
            ? user
            : null;
    } catch {
        return null;
    }
};

const getLocalDate = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const getNightCount = (dateIn, dateOut) => {
    if (!dateIn || !dateOut) return 0;
    const [inYear, inMonth, inDay] = dateIn.split('-').map(Number);
    const [outYear, outMonth, outDay] = dateOut.split('-').map(Number);
    return (Date.UTC(outYear, outMonth - 1, outDay) - Date.UTC(inYear, inMonth - 1, inDay))
        / (24 * 60 * 60 * 1000);
};

const HousingDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [logement, setLogement] = useState();
    const [loadError, setLoadError] = useState(false);
    const [currentUser] = useState(getStoredUser);
    const [dateIn, setDateIn] = useState('');
    const [dateOut, setDateOut] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('');
    const [reservationMessage, setReservationMessage] = useState('');
    const [isBooking, setIsBooking] = useState(false);
    const { lang, t } = useTranslation();
    const nightCount = getNightCount(dateIn, dateOut);
    const nightlyPrice = logement?.price === null || logement?.price === undefined || logement?.price === ''
        ? NaN
        : Number(logement.price);
    const reservationCurrency = supportedCurrencies.includes(logement?.currency)
        ? logement.currency
        : 'TND';
    const promotionNightCount = countPromotionNights(dateIn, dateOut);
    const total = calculateStayPrice(nightlyPrice, dateIn, dateOut);

    useEffect(() => {
        let isActive = true;

        const loadHouse = async () => {
            try {
                const { data } = await api.get('/api/houses');
                if (!Array.isArray(data)) {
                    throw new Error('Invalid houses response');
                }
                const house = data.find((item) => String(item.id) === id);
                if (!house) {
                    if (isActive) navigate('/404');
                    return;
                }
                if (isActive) setLogement(mapHouseToListing(house, lang, t));
            } catch (error) {
                console.error('Failed to load house:', error);
                if (isActive) setLoadError(true);
            }
        };

        loadHouse();
        return () => {
            isActive = false;
        };
    }, [id, navigate, lang, t]);

    if (loadError) {
        return <p role="alert">{t('listing.loadError')}</p>;
    }
    if (!logement) {
        return <p role="status">{t('listing.loading')}</p>;
    }

    const submitReservation = async (event) => {
        event.preventDefault();
        setReservationMessage('');

        const clientId = Number(currentUser?.id);
        const ownerId = Number(logement.owner_id);
        const houseId = Number(logement.id);
        if (!Number.isSafeInteger(clientId) || !Number.isSafeInteger(ownerId) || !Number.isSafeInteger(houseId)) {
            setReservationMessage(t('listing.reservation.unavailable'));
            return;
        }
        if (clientId === ownerId) {
            setReservationMessage(t('listing.reservation.ownListing'));
            return;
        }
        if (!dateIn || dateIn < getLocalDate() || nightCount <= 0) {
            setReservationMessage(t('listing.reservation.invalidDates'));
            return;
        }
        if (!Number.isFinite(nightlyPrice) || nightlyPrice < 0 || !Number.isFinite(total)) {
            setReservationMessage(t('listing.reservation.unavailable'));
            return;
        }

        setIsBooking(true);
        try {
            await api.post('/api/reservations', {
                user_client_id: clientId,
                user_owner_id: ownerId,
                house_id: houseId,
                date_in: dateIn,
                date_out: dateOut,
                montant: Number(total.toFixed(2)),
                confirme: false,
                mode_paiement: paymentMethod,
                payer: false,
            });
            setReservationMessage(t('listing.reservation.success'));
            setDateIn('');
            setDateOut('');
            setPaymentMethod('');
        } catch (error) {
            const serverError = error.response?.data?.error;
            setReservationMessage(
                typeof serverError === 'string' ? serverError : t('listing.reservation.error')
            );
        } finally {
            setIsBooking(false);
        }
    };

    return (
        <article className="housing-detail-component">
            <SlideShow images={logement?.pictures} />
            <div className="housing-owner-info">
                <div className="housing-info">
                    <h1>{logement?.title}</h1>
                    <h2>{logement?.displayLocation || logement?.location}</h2>
                    {/* Price display below title/location */}
                    {logement?.price !== null && logement?.price !== undefined && logement?.price !== '' && (
                      <div className="detail-promo-price">
                        <span className="detail-promo-badge">Ramadan -{RAMADAN_PROMOTION.discountPercent}%</span>
                        <PriceDisplay
                          className="detail-price"
                          style={{margin:'10px 0',fontWeight:600,fontSize:'1.2em',color:'#d32f2f'}}
                          price={calculateDiscountedNightlyPrice(logement.price)}
                          currency={logement.currency}
                        />
                      </div>
                    )}
                   
                </div>
                {logement?.host && (
                    <div className='owner-info'>
                        {logement.rating && <RatingStar rating={logement.rating} />}
                        <div className="owner-profile">
                            <p>{logement.host.name}</p>
                            <img src={logement.host.picture} alt={t('listing.hostImageAlt')} width={64} height={64}/>
                        </div>
                    </div>
                )}
            </div>
            <div className="collapse-housing-detail">
                <Collapse title={t('collapse.description')}>
                    <p>
                        {logement?.description}
                    </p>
                </Collapse>
                <Collapse title={t('collapse.equipments')}>
                    <ul>
                        {logement?.equipments.map((equipment, i) => (
                            <li key={i}>{equipment}</li>
                        ))}
                    </ul>

                </Collapse>
            </div>

            <section className="add-house reservation-section">
                <div className="add-house-heading">
                    <h2>{t('listing.reservation.title')}</h2>
                </div>
                {!currentUser ? (
                    <p className="auth-switch">
                        {t('listing.reservation.loginRequired')} <Link to="/login">{t('auth.login.title')}</Link>
                    </p>
                ) : (
                    <form className="auth-form" onSubmit={submitReservation}>
                        <label htmlFor="reservation-date-in">{t('listing.reservation.dateIn')}</label>
                        <input
                            id="reservation-date-in"
                            type="date"
                            value={dateIn}
                            min={getLocalDate()}
                            onChange={(event) => {
                                setDateIn(event.target.value);
                                if (dateOut && event.target.value >= dateOut) setDateOut('');
                            }}
                            required
                        />
                        <label htmlFor="reservation-date-out">{t('listing.reservation.dateOut')}</label>
                        <input
                            id="reservation-date-out"
                            type="date"
                            value={dateOut}
                            min={dateIn || getLocalDate()}
                            onChange={(event) => setDateOut(event.target.value)}
                            required
                        />
                        <fieldset className="reservation-payment-options">
                            <legend>{t('listing.reservation.paymentMethod')}</legend>
                            {[
                                ['Western Union', 'westernUnion'],
                                ['Wafa Cash', 'wafaCash'],
                                ['Hawala', 'hawala'],
                            ].map(([method, translationKey]) => (
                                <label key={method}>
                                    <input
                                        type="radio"
                                        name="reservation-payment-method"
                                        value={method}
                                        checked={paymentMethod === method}
                                        onChange={() => setPaymentMethod(method)}
                                        required
                                    />
                                    {t(`listing.reservation.paymentOptions.${translationKey}`)}
                                </label>
                            ))}
                        </fieldset>
                        {nightCount > 0 && Number.isFinite(total) && (
                            <>
                                {promotionNightCount > 0 && (
                                    <p className="ramadan-discount-summary">
                                        Ramadan: {promotionNightCount} {promotionNightCount === 1 ? 'night' : 'nights'} -{RAMADAN_PROMOTION.discountPercent}%
                                    </p>
                                )}
                                <p className="reservation-total">
                                    {t('listing.reservation.total')}: {formatCurrency(total, reservationCurrency, lang)}
                                </p>
                            </>
                        )}
                        <button className="auth-submit" type="submit" disabled={isBooking}>
                            {isBooking ? t('listing.reservation.submitting') : t('listing.reservation.submit')}
                        </button>
                        {reservationMessage && (
                            <p
                                className="auth-message"
                                role={reservationMessage === t('listing.reservation.success') ? 'status' : 'alert'}
                            >
                                {reservationMessage}
                            </p>
                        )}
                    </form>
                )}
            </section>
        </article>
    );
};

export default HousingDetail;