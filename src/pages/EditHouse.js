import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import AddHouseForm from '../components/AddHouseForm';
import Layout from '../components/layout';
import api from '../api';
import { useTranslation } from '../i18n/LanguageProvider';
import { getStoredUserId } from '../userUtils';
import '../styles/auth.css';

const EditHouse = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [userId] = useState(getStoredUserId);
  const [house, setHouse] = useState(null);
  const [errorKey, setErrorKey] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const updateHouse = async (payload) => {
    console.log(`[EditHouse] Sending PUT request for house ${id}`);
    try {
      const { data } = await api.put(`/api/houses/${encodeURIComponent(id)}`, payload);
      console.log(`[EditHouse] House ${id} updated successfully`);
      return data;
    } catch (error) {
      console.error(
        `[EditHouse] Failed to update house ${id}:`,
        error.response?.data || error.message
      );
      throw error;
    }
  };

  useEffect(() => {
    if (!userId) return undefined;

    let isActive = true;
    setHouse(null);
    setErrorKey('');
    setIsLoading(true);
    api.get(`/api/houses/${encodeURIComponent(id)}`)
      .then(({ data }) => {
        if (!isActive) return;
        if (String(data?.owner_id) !== userId) {
          setErrorKey('profile.house.notOwner');
          return;
        }
        setHouse(data);
      })
      .catch((error) => {
        if (isActive) {
          setErrorKey(error.response?.status === 404
            ? 'profile.house.notFound'
            : 'profile.house.loadError');
        }
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [id, userId]);

  if (!userId) return <Navigate to="/login" replace />;

  return (
    <Layout>
      <section className="auth-page profile-page">
        <div className="auth-card profile-card house-edit-card">
          {isLoading && <p className="profile-state" role="status">{t('profile.house.loading')}</p>}
          {errorKey && <p className="auth-message" role="alert">{t(errorKey)}</p>}
          {house && (
            <>
              <p className="profile-house-id">
                {t('profile.house.id')}: #{house.id}
              </p>
              <AddHouseForm
                ownerId={userId}
                house={house}
                onSave={updateHouse}
                onCancel={() => navigate('/profil')}
                onSuccess={setHouse}
              />
            </>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default EditHouse;
