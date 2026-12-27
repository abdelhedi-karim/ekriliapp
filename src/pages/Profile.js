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
import { formatCurrency } from '../currencyUtils';

const isPropertyOwner = (profile) => {
  const type = String(profile?.type || '').trim().toLowerCase();
  return ['owner', 'proprietaire', 'propriétaire', 'landlord', 'host', 'agent'].includes(type);
};

const isTrueValue = (value) => {
  if (value === true || value === 1) return true;
  if (typeof value === 'string') {
    return ['true', '1', 'yes', 'oui'].includes(value.trim().toLowerCase());
  }
  return false;
};

const isReservationPaid = (reservation) => {
  const directStatus = String(
    reservation.status ?? reservation.statut ?? reservation.state ?? ''
  ).trim().toLowerCase();
  return isTrueValue(reservation.payer)
    || ['paid', 'payé', 'payée', 'مدفوعة'].includes(directStatus);
};

const calculateOwnerBalance = (ownerReservations, prolongations) => {
  const paidReservationTotal = ownerReservations
    .filter(isReservationPaid)
    .reduce((total, reservation) => total + (Number(reservation.montant) || 0), 0);

  const paidProlongationReservationIds = new Set(
    ownerReservations.map((reservation) => String(reservation.id))
  );
  const paidProlongationTotal = prolongations
    .filter((prolongation) => (
      paidProlongationReservationIds.has(String(prolongation.reservation_id))
      && getProlongationStatus(prolongation, () => '').key === 'paid'
    ))
    .reduce((total, prolongation) => total + (Number(prolongation.price) || 0), 0);

  return paidReservationTotal + paidProlongationTotal;
};

const getProlongationStatus = (prolongation, t) => {
  const directStatus = String(
    prolongation.status ?? prolongation.statut ?? prolongation.state ?? ''
  ).trim().toLowerCase();
  const rejected = isTrueValue(prolongation.rejected)
    || ['rejected', 'refused', 'refuse', 'refusée', 'مرفوض'].includes(directStatus);
  const paid = isTrueValue(prolongation.payer)
    || ['paid', 'payé', 'payée', 'مدفوعة'].includes(directStatus);
  const confirmed = isTrueValue(prolongation.confirme)
    || isTrueValue(prolongation.confirmed)
    || isTrueValue(prolongation.type)
    || ['confirmed', 'accepted', 'confirmé', 'confirmée', 'مؤكد'].includes(directStatus);

  if (paid) return { key: 'paid', label: t('profile.reservations.paid') };
  if (rejected) return { key: 'rejected', label: t('profile.reservations.rejected') };
  if (confirmed) return { key: 'confirmed', label: t('profile.reservations.prolongationAwaitingPayment') };
  return { key: 'pending', label: t('profile.reservations.prolongationPending') };
};

const dateToUtc = (value) => {
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return NaN;
  return Date.UTC(year, month - 1, day);
};

const getNightCount = (startDate, endDate) => {
  const start = dateToUtc(startDate);
  const end = dateToUtc(endDate);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  return Math.round((end - start) / 86400000);
};

const getNextDate = (value) => {
  const utc = dateToUtc(value);
  if (!Number.isFinite(utc)) return undefined;
  return new Date(utc + 86400000).toISOString().slice(0, 10);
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
  prolongations = [],
  canManageProlongations = false,
  onProlongationAction,
  prolongationManagementAction,
  prolongationActionErrorId,
  canAddProlongation = false,
  onAddProlongation,
  prolongationReservationId,
  prolongationDate,
  prolongationPrice,
  onProlongationDateChange,
  onSubmitProlongation,
  onCancelProlongation,
  prolongationAction,
  prolongationError,
  prolongationSuccessId,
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
        {reservations.map((reservation) => {
          const isPaid = isReservationPaid(reservation);
          const matchingProlongations = prolongations.filter(
            (prolongation) => String(prolongation.reservation_id) === String(reservation.id)
          );
          const latestProlongation = matchingProlongations.reduce((latest, prolongation) => {
            if (!latest) return prolongation;
            const latestDate = String(latest.new_date_out ?? '').slice(0, 10);
            const prolongationDate = String(prolongation.new_date_out ?? '').slice(0, 10);
            if (prolongationDate > latestDate) return prolongation;
            if (prolongationDate === latestDate) {
              return Number(prolongation.id) > Number(latest.id) ? prolongation : latest;
            }
            return latest;
          }, null);
          const latestProlongationPaid = latestProlongation
            && getProlongationStatus(latestProlongation, t).key === 'paid';
          const prolongationBaseDate = latestProlongation?.new_date_out || reservation.date_out;
          const canCreateProlongation = !latestProlongation || latestProlongationPaid;
          const reservationIsPaid = isReservationPaid(reservation);
          return (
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
                      isPaid
                        ? 'is-paid'
                        : reservation.rejected === true
                          ? 'is-rejected'
                          : reservation.confirme === true ? 'is-confirmed' : 'is-pending'
                    }`}
                  >
                    {isPaid
                      ? t('profile.reservations.paid')
                      : reservation.rejected === true
                        ? t('profile.reservations.rejected')
                        : reservation.confirme === true
                          ? t('profile.reservations.confirmed')
                          : t('profile.reservations.pending')}
                  </span>
                </dd>
              </div>
            </dl>
            {matchingProlongations.length > 0 && (
              <div className="profile-reservation-prolongations">
                {matchingProlongations.map((prolongation) => {
                  const status = getProlongationStatus(prolongation, t);
                  return (
                    <div className="profile-reservation-prolongation-item" key={prolongation.id ?? `${prolongation.reservation_id}-${prolongation.new_date_out}`}>
                    <dl className="profile-reservation-prolongation">
                      <div>
                        <dt>{t('profile.reservations.prolongationTitle')}</dt>
                        <dd>{prolongation.new_date_out ? String(prolongation.new_date_out).slice(0, 10) : t('profile.notProvided')}</dd>
                      </div>
                      <div>
                        <dt>{t('profile.reservations.prolongationPrice')}</dt>
                        <dd>{prolongation.price ?? t('profile.notProvided')}</dd>
                      </div>
                      <div>
                        <dt>{t('profile.reservations.status')}</dt>
                        <dd>
                          <span className={`profile-reservation-status is-prolongation-${status.key}`}>
                            {status.label}
                          </span>
                        </dd>
                      </div>
                    </dl>
                    {canManageProlongations && status.key === 'pending' && (
                      <div className="profile-prolongation-actions">
                        <button
                          className="profile-reservation-accept-button"
                          type="button"
                          onClick={() => onProlongationAction(prolongation.id, 'confirm')}
                          disabled={prolongationManagementAction !== null}
                        >
                          {prolongationManagementAction?.id === String(prolongation.id) && prolongationManagementAction.type === 'confirm'
                            ? t('profile.reservations.confirmingProlongation')
                            : t('profile.reservations.confirmProlongation')}
                        </button>
                        <button
                          className="profile-reservation-reject-button"
                          type="button"
                          onClick={() => onProlongationAction(prolongation.id, 'reject')}
                          disabled={prolongationManagementAction !== null}
                        >
                          {prolongationManagementAction?.id === String(prolongation.id) && prolongationManagementAction.type === 'reject'
                            ? t('profile.reservations.rejectingProlongation')
                            : t('profile.reservations.rejectProlongation')}
                        </button>
                      </div>
                    )}
                    {String(prolongationActionErrorId) === String(prolongation.id) && (
                      <p className="auth-message" role="alert">
                        {t('profile.reservations.prolongationActionError')}
                      </p>
                    )}
                    </div>
                  );
                })}
              </div>
            )}
            {String(prolongationSuccessId) === String(reservation.id) && (
              <p className="profile-prolongation-success" role="status">
                {t('profile.reservations.prolongationSuccess')}
              </p>
            )}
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
            {canAddProlongation && reservationIsPaid && canCreateProlongation && (
              <div className="profile-prolongation">
                {String(prolongationReservationId) !== String(reservation.id) ? (
                  <button
                    className="profile-prolongation-button"
                    type="button"
                    onClick={() => onAddProlongation(reservation)}
                  >
                    {t('profile.reservations.addProlongation')}
                  </button>
                ) : (
                  <form className="profile-prolongation-form" onSubmit={onSubmitProlongation}>
                    <label htmlFor={`prolongation-date-${reservation.id}`}>
                      {t('profile.reservations.newDateOut')}
                    </label>
                    <input
                      id={`prolongation-date-${reservation.id}`}
                      type="date"
                      min={getNextDate(prolongationBaseDate)}
                      value={prolongationDate}
                      onChange={(event) => onProlongationDateChange(event.target.value)}
                      required
                    />
                    <label htmlFor={`prolongation-price-${reservation.id}`}>
                      {t('profile.reservations.prolongationPrice')}
                    </label>
                    <input
                      id={`prolongation-price-${reservation.id}`}
                      type="number"
                      min="0"
                      step="0.01"
                      value={prolongationPrice}
                      readOnly
                      required
                    />
                    <div className="profile-prolongation-actions">
                      <button className="profile-reservation-accept-button" type="submit" disabled={prolongationAction === 'submitting'}>
                        {prolongationAction === 'submitting'
                          ? t('profile.reservations.submittingProlongation')
                          : t('profile.reservations.submitProlongation')}
                      </button>
                      <button className="profile-reservation-reject-button" type="button" onClick={onCancelProlongation}>
                        {t('profile.reservations.cancelProlongation')}
                      </button>
                    </div>
                    {prolongationError && (
                      <p className="auth-message" role="alert">
                        {t('profile.reservations.prolongationError')}
                      </p>
                    )}
                  </form>
                )}
              </div>
            )}
          </li>
          );
        })}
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
  const [prolongations, setProlongations] = useState([]);
  const [reservationsError, setReservationsError] = useState(false);
  const [areReservationsLoading, setAreReservationsLoading] = useState(true);
  const [reservationAction, setReservationAction] = useState(null);
  const [reservationActionErrorId, setReservationActionErrorId] = useState(null);
  const [prolongationManagementAction, setProlongationManagementAction] = useState(null);
  const [prolongationActionErrorId, setProlongationActionErrorId] = useState(null);
  const [prolongationReservationId, setProlongationReservationId] = useState(null);
  const [prolongationDate, setProlongationDate] = useState('');
  const [prolongationPrice, setProlongationPrice] = useState('');
  const [prolongationAction, setProlongationAction] = useState(null);
  const [prolongationError, setProlongationError] = useState(false);
  const [prolongationSuccessId, setProlongationSuccessId] = useState(null);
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

  const handleProlongationAction = async (prolongationId, action) => {
    const prolongationKey = String(prolongationId);
    setProlongationManagementAction({ id: prolongationKey, type: action });
    setProlongationActionErrorId(null);
    const update = action === 'confirm' ? { type: true } : { rejected: true };

    try {
      await api.patch(`/api/prolongations/${encodeURIComponent(prolongationKey)}`, update);
      setProlongations((current) => current.map((prolongation) => (
        String(prolongation.id) === prolongationKey
          ? { ...prolongation, ...update }
          : prolongation
      )));
    } catch {
      setProlongationActionErrorId(prolongationKey);
    } finally {
      setProlongationManagementAction(null);
    }
  };

  const handleAddProlongation = (reservation) => {
    setProlongationReservationId(reservation.id);
    setProlongationDate('');
    setProlongationPrice('');
    setProlongationError(false);
    setProlongationSuccessId(null);
  };

  const handleCancelProlongation = () => {
    setProlongationReservationId(null);
    setProlongationDate('');
    setProlongationPrice('');
    setProlongationError(false);
  };

  const handleProlongationDateChange = (date) => {
    setProlongationDate(date);

    const reservation = reservations.find(
      (item) => String(item.id) === String(prolongationReservationId)
    );
    if (!reservation) return;

    const matchingProlongations = prolongations.filter(
      (prolongation) => String(prolongation.reservation_id) === String(reservation.id)
    );
    const latestProlongation = matchingProlongations.reduce((latest, prolongation) => {
      if (!latest) return prolongation;
      const latestDate = String(latest.new_date_out ?? '').slice(0, 10);
      const prolongationDate = String(prolongation.new_date_out ?? '').slice(0, 10);
      if (prolongationDate > latestDate) return prolongation;
      if (prolongationDate === latestDate) {
        return Number(prolongation.id) > Number(latest.id) ? prolongation : latest;
      }
      return latest;
    }, null);
    const baseDate = latestProlongation?.new_date_out || reservation.date_out;
    const extraNights = getNightCount(baseDate, date);
    if (extraNights <= 0) {
      setProlongationPrice('');
      return;
    }

    const house = houses.find((item) => String(item.id) === String(reservation.house_id));
    let nightlyPrice = Number(house?.price);
    if (!Number.isFinite(nightlyPrice) || nightlyPrice < 0) {
      const originalNights = getNightCount(reservation.date_in, reservation.date_out);
      const amount = Number(reservation.montant);
      nightlyPrice = originalNights > 0 && Number.isFinite(amount) ? amount / originalNights : NaN;
    }

    setProlongationPrice(
      Number.isFinite(nightlyPrice) && nightlyPrice >= 0
        ? (nightlyPrice * extraNights).toFixed(2)
        : ''
    );
  };

  const handleSubmitProlongation = async (event) => {
    event.preventDefault();
    if (!prolongationReservationId) return;
    const reservation = reservations.find(
      (item) => String(item.id) === String(prolongationReservationId)
    );
    if (!reservation || !isReservationPaid(reservation)) {
      setProlongationError(true);
      return;
    }
    const matchingProlongations = prolongations.filter(
      (prolongation) => String(prolongation.reservation_id) === String(reservation.id)
    );
    const latestProlongation = matchingProlongations.reduce((latest, prolongation) => {
      if (!latest) return prolongation;
      const latestDate = String(latest.new_date_out ?? '').slice(0, 10);
      const prolongationDate = String(prolongation.new_date_out ?? '').slice(0, 10);
      if (prolongationDate > latestDate) return prolongation;
      if (prolongationDate === latestDate) {
        return Number(prolongation.id) > Number(latest.id) ? prolongation : latest;
      }
      return latest;
    }, null);
    if (latestProlongation && getProlongationStatus(latestProlongation, t).key !== 'paid') {
      setProlongationError(true);
      return;
    }
    const baseDate = latestProlongation?.new_date_out || reservation.date_out;
    const price = Number(prolongationPrice);
    if (!prolongationDate
      || String(prolongationDate).slice(0, 10) <= String(baseDate).slice(0, 10)
      || !Number.isFinite(price)
      || price <= 0) {
      setProlongationError(true);
      return;
    }

    setProlongationAction('submitting');
    setProlongationError(false);
    try {
      const payload = {
        reservation_id: prolongationReservationId,
        new_date_out: prolongationDate,
        price,
        type: false,
        payer: false,
      };
      const { data } = await api.post('/api/prolongations', payload);
      setProlongations((current) => [
        ...current,
        data && typeof data === 'object' ? data : payload,
      ]);
      setProlongationSuccessId(String(prolongationReservationId));
      handleCancelProlongation();
    } catch {
      setProlongationError(true);
    } finally {
      setProlongationAction(null);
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
    if (!userId) return undefined;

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
  }, [userId]);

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

  useEffect(() => {
    if (!userId) return undefined;

    let isActive = true;
    api.get('/api/prolongations')
      .then(({ data }) => {
        if (Array.isArray(data) && isActive) setProlongations(data);
      })
      .catch(() => {
        if (isActive) setProlongations([]);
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
  const ownerBalance = profileIsOwner
    ? calculateOwnerBalance(ownerReservations, prolongations)
    : null;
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
                {profileIsOwner && (
                  <div className="profile-row">
                    <dt>{t('profile.balance')}</dt>
                    <dd>{formatCurrency(ownerBalance, 'TND', lang)}</dd>
                  </div>
                )}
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
              prolongations={prolongations}
              canAddProlongation
              onAddProlongation={handleAddProlongation}
              prolongationReservationId={prolongationReservationId}
              prolongationDate={prolongationDate}
              prolongationPrice={prolongationPrice}
              onProlongationDateChange={handleProlongationDateChange}
              onSubmitProlongation={handleSubmitProlongation}
              onCancelProlongation={handleCancelProlongation}
              prolongationAction={prolongationAction}
              prolongationError={prolongationError}
              prolongationSuccessId={prolongationSuccessId}
            />
            {profileIsOwner && (
              <ReservationSection
                title={t('profile.reservations.ownerTitle')}
                reservations={ownerReservations}
                isLoading={areReservationsLoading}
                error={reservationsError}
                t={t}
                prolongations={prolongations}
                canAcceptReservations
                onReservationAction={handleReservationAction}
                reservationAction={reservationAction}
                reservationActionErrorId={reservationActionErrorId}
                canManageProlongations
                onProlongationAction={handleProlongationAction}
                prolongationManagementAction={prolongationManagementAction}
                prolongationActionErrorId={prolongationActionErrorId}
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
