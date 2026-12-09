import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import Layout from '../components/layout';
import { useTranslation } from '../i18n/LanguageProvider';
import '../styles/auth.css';
import api from '../api';
import AddHouseForm from '../components/AddHouseForm';
import LocationCard from '../components/locationCard';
import { mapHouseToListing } from '../houseUtils';
import { getStoredUserId } from '../userUtils';

const isPropertyOwner = (profile) => {
  const type = String(profile?.type || '').trim().toLowerCase();
  return ['owner', 'proprietaire', 'propriétaire', 'landlord', 'host', 'agent'].includes(type);
};

const ReservationSection = ({
  title,
  reservations,
  isLoading,
  error,
  t,
  canAcceptReservations = false,
  onReservationAction,
  reservationAction,
  reservationActionErrorId,
}) => (
  <section className="profile-reservation-section">
    <h3>{title}</h3>
    {isLoading && <p className="profile-state" role="status">{t('profile.reservations.loading')}</p>}
    {!isLoading && error && (
      <p className="auth-message" role="alert">{t('profile.reservations.loadError')}</p>
    )}
    {!isLoading && !error && reservations.length === 0 && (
      <p className="profile-state">{t('profile.reservations.empty')}</p>
    )}
    {!isLoading && !error && reservations.length > 0 && (
      <ul className="profile-reservation-list">
        {reservations.map((reservation) => (
          <li className="profile-reservation-card" key={reservation.id}>
            <h4>{t('profile.reservations.house')} #{reservation.house_id}</h4>
            <dl className="profile-reservation-details">
              <div>
                <dt>{t('profile.reservations.dateIn')}</dt>
                <dd>{reservation.date_in ? String(reservation.date_in).slice(0, 10) : t('profile.notProvided')}</dd>
              </div>
              <div>
                <dt>{t('profile.reservations.dateOut')}</dt>
                <dd>{reservation.date_out ? String(reservation.date_out).slice(0, 10) : t('profile.notProvided')}</dd>
              </div>
              <div>
                <dt>{t('profile.reservations.amount')}</dt>
                <dd>{reservation.montant ?? t('profile.notProvided')}</dd>
              </div>
              <div>
                <dt>{t('profile.reservations.paymentMethod')}</dt>
                <dd>{reservation.mode_paiement || t('profile.notProvided')}</dd>
              </div>
              <div>
                <dt>{t('profile.reservations.status')}</dt>
                <dd>
                  <span
                    className={`profile-reservation-status ${
                      reservation.rejected === true
                        ? 'is-rejected'
                        : reservation.confirme === true ? 'is-confirmed' : 'is-pending'
                    }`}
                  >
                    {reservation.rejected === true
                      ? t('profile.reservations.rejected')
                      : reservation.confirme === true
                        ? t('profile.reservations.confirmed')
                        : t('profile.reservations.pending')}
                  </span>
                </dd>
              </div>
            </dl>
            {canAcceptReservations && reservation.confirme !== true && reservation.rejected !== true && (
              <>
                <button
                  className="profile-reservation-accept-button"
                  type="button"
                  onClick={() => onReservationAction(reservation.id, 'accept')}
                  disabled={reservationAction !== null}
                >
                  {reservationAction?.id === String(reservation.id) && reservationAction.type === 'accept'
                    ? t('profile.reservations.accepting')
                    : t('profile.reservations.accept')}
                </button>
                <button
                  className="profile-reservation-reject-button"
                  type="button"
                  onClick={() => onReservationAction(reservation.id, 'reject')}
                  disabled={reservationAction !== null}
                >
                  {reservationAction?.id === String(reservation.id) && reservationAction.type === 'reject'
                    ? t('profile.reservations.rejecting')
                    : t('profile.reservations.reject')}
                </button>
                {reservationActionErrorId === String(reservation.id) && (
                  <p className="auth-message" role="alert">
                    {t('profile.reservations.actionError')}
                  </p>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    )}
  </section>
);

const Profile = () => {
  const { lang, t } = useTranslation();
  const navigate = useNavigate();
  const [userId] = useState(getStoredUserId);
  const [profile, setProfile] = useState(null);
  const [errorKey, setErrorKey] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [reservations, setReservations] = useState([]);
  const [reservationsError, setReservationsError] = useState(false);
  const [areReservationsLoading, setAreReservationsLoading] = useState(true);
  const [reservationAction, setReservationAction] = useState(null);
  const [reservationActionErrorId, setReservationActionErrorId] = useState(null);
  const [isAddHouseFormOpen, setIsAddHouseFormOpen] = useState(false);
  const [houses, setHouses] = useState([]);
  const [housesError, setHousesError] = useState(false);
  const [areHousesLoading, setAreHousesLoading] = useState(false);
  const profileIsOwner = isPropertyOwner(profile);

  const handleLogout = () => {
    localStorage.removeItem('ekrilly_current_user');
    navigate('/login', { replace: true });
  };

  const handleReservationAction = async (reservationId, action) => {
    const reservationKey = String(reservationId);
    setReservationAction({ id: reservationKey, type: action });
    setReservationActionErrorId(null);

    try {
      const update = action === 'accept' ? { confirme: true } : { rejected: true };
      await api.patch(`/api/reservations/${encodeURIComponent(reservationKey)}`, update);
      setReservations((currentReservations) => currentReservations.map((reservation) => (
        String(reservation.id) === reservationKey
          ? { ...reservation, ...update }
          : reservation
      )));
    } catch {
      setReservationActionErrorId(reservationKey);
    } finally {
      setReservationAction(null);
    }
  };

  useEffect(() => {
    if (!userId) return undefined;

    let isActive = true;
    api.get(`/api/users/${encodeURIComponent(userId)}`)
      .then(({ data }) => {
        if (isActive) setProfile(data);
      })
      .catch((error) => {
        if (isActive) {
          setErrorKey(error.response?.status === 404 ? 'profile.notFound' : 'profile.loadError');
        }
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId || !profileIsOwner) return undefined;

    let isActive = true;
    setAreHousesLoading(true);
    api.get('/api/houses')
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new Error('Invalid houses response');
        }
        if (isActive) setHouses(data);
      })
      .catch(() => {
        if (isActive) setHousesError(true);
      })
      .finally(() => {
        if (isActive) setAreHousesLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [userId, profileIsOwner]);

  useEffect(() => {
    if (!userId) return undefined;

    let isActive = true;
    api.get('/api/reservations')
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new Error('Invalid reservations response');
        }
        if (isActive) setReservations(data);
      })
      .catch(() => {
        if (isActive) setReservationsError(true);
      })
      .finally(() => {
        if (isActive) setAreReservationsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [userId]);

  if (!userId) return <Navigate to="/login" replace />;

  const clientReservations = reservations.filter(
    (reservation) => String(reservation.user_client_id) === userId
  );
  const ownerReservations = reservations.filter(
    (reservation) => String(reservation.user_owner_id) === userId
  );
  const userHouses = houses.filter(
    (house) => house && String(house.owner_id) === userId
  );

  return (
    <Layout>
      <section className="auth-page profile-page">
        <div className="auth-card profile-card">
          <div className="auth-heading">
            <span className="auth-icon" aria-hidden="true">⌂</span>
            <p>{t('profile.subtitle')}</p>
            <h1>{t('profile.title')}</h1>
          </div>

          {isLoading && <p className="profile-state" role="status">{t('profile.loading')}</p>}
          {errorKey && <p className="auth-message" role="alert">{t(errorKey)}</p>}
          {profile && (
            <>
              <dl className="profile-details">
                <div className="profile-row">
                  <dt>{t('profile.name')}</dt>
                  <dd>{profile.fullname || t('profile.notProvided')}</dd>
                </div>
                <div className="profile-row">
                  <dt>{t('profile.email')}</dt>
                  <dd>{profile.email || t('profile.notProvided')}</dd>
                </div>
                <div className="profile-row">
                  <dt>{t('profile.whatsapp')}</dt>
                  <dd>{profile.whatsapp || t('profile.notProvided')}</dd>
                </div>
                <div className="profile-row">
                  <dt>{t('profile.type')}</dt>
                  <dd>{profile.type || t('profile.notProvided')}</dd>
                </div>
              </dl>
              {isPropertyOwner(profile) && (
                <>
                  {!isAddHouseFormOpen && (
                    <button
                      className="auth-submit"
                      type="button"
                      onClick={() => setIsAddHouseFormOpen(true)}
                    >
                      {t('profile.house.title')}
                    </button>
                  )}
                  {isAddHouseFormOpen && <AddHouseForm ownerId={userId} />}
                </>
              )}
            </>
          )}
          <section className="profile-reservations">
            <h2>{t('profile.reservations.title')}</h2>
            <ReservationSection
              title={t('profile.reservations.clientTitle')}
              reservations={clientReservations}
              isLoading={areReservationsLoading}
              error={reservationsError}
              t={t}
            />
            {profileIsOwner && (
              <ReservationSection
                title={t('profile.reservations.ownerTitle')}
                reservations={ownerReservations}
                isLoading={areReservationsLoading}
                error={reservationsError}
                t={t}
                canAcceptReservations
                onReservationAction={handleReservationAction}
                reservationAction={reservationAction}
                reservationActionErrorId={reservationActionErrorId}
              />
            )}
          </section>
          {profileIsOwner && (
            <section className="profile-my-houses">
              <h2>{t('profile.myProperties')}</h2>
              {areHousesLoading && (
                <p className="profile-state" role="status">{t('home.loadingListings')}</p>
              )}
              {!areHousesLoading && housesError && (
                <p className="auth-message" role="alert">{t('home.listingsError')}</p>
              )}
              {!areHousesLoading && !housesError && userHouses.length === 0 && (
                <p className="profile-state">{t('home.noListings')}</p>
              )}
              {!areHousesLoading && !housesError && userHouses.length > 0 && (
                <div className="profile-house-grid">
                  {userHouses.map((house) => {
                    const listing = mapHouseToListing(house, lang, t);
                    return (
                      <div className="profile-house-card" key={house.id}>
                        <p className="profile-house-id">
                          {t('profile.house.id')}: #{house.id}
                        </p>
                        <LocationCard logement={listing} linkToDetails={false} />
                        <button
                          className="profile-house-edit-button"
                          type="button"
                          onClick={() => navigate(`/profil/houses/${encodeURIComponent(house.id)}/edit`)}
                        >
                          {t('profile.house.edit')}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
          <button className="auth-submit profile-logout-button" type="button" onClick={handleLogout}>
            {t('auth.logout')}
          </button>
        </div>
      </section>
    </Layout>
  );
};

export default Profile;
