import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from '../i18n/LanguageProvider';
import api from '../api';
import { amenities, amenityCategories } from '../amenities';
import { tunisianRegions } from '../tunisianRegions';

const initialForm = {
  description: '',
  localisation: '',
  price: '',
  currency: 'TND',
  ...Object.fromEntries(amenities.map(({ key }) => [key, false])),
};

const houseDescriptions = ['s0', 's1', 's2', 's3'];

const createFormForHouse = (house) => {
  const selectedOptions = new Set(
    (Array.isArray(house?.options) ? house.options : [])
      .map((option) => (typeof option === 'string' ? option : option?.key))
      .filter(Boolean)
  );

  return {
    ...initialForm,
    description: house?.description || '',
    localisation: house?.localisation || '',
    price: house?.price ?? '',
    currency: ['EUR', 'USD', 'TND'].includes(house?.currency) ? house.currency : 'TND',
    ...Object.fromEntries(amenities.map(({ key }) => [key, selectedOptions.has(key)])),
  };
};

const uploadImage = async (image) => {
  const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME || 'dqmhtibfm';
  const uploadPreset = process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET || 'ekrilly_unsigned';
  if (!uploadPreset) {
    throw new Error('cloudinary-config');
  }

  const body = new FormData();
  body.append('file', image);
  body.append('upload_preset', uploadPreset);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body,
  });
  const result = await response.json();

  if (!response.ok || !result.secure_url) {
    throw new Error(result.error?.message || 'cloudinary-upload');
  }

  return result.secure_url;
};

const AddHouseForm = ({ ownerId, house, onSave, onSuccess, onCancel }) => {
  const { lang, t } = useTranslation();
  const isEditing = Boolean(house);
  const [form, setForm] = useState(() => createFormForHouse(house));
  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState(() => (
    Array.isArray(house?.imgs) ? house.imgs.filter((image) => typeof image === 'string') : []
  ));
  const imageInputRef = useRef(null);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    const previews = images.map((image) => ({
      name: image.name,
      url: URL.createObjectURL(image),
    }));
    setImagePreviews(previews);

    return () => previews.forEach(({ url }) => URL.revokeObjectURL(url));
  }, [images]);

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    setIsSuccess(false);

    if (!form.localisation) {
      setMessage(t('profile.house.locationRequired'));
      return;
    }

    if (!form.description) {
      setMessage(t('profile.house.descriptionRequired'));
      return;
    }

    const price = Number(form.price);
    if (!form.price || !Number.isFinite(price) || price < 0) {
      setMessage(t('profile.house.priceInvalid'));
      return;
    }

    if (isEditing && typeof onSave !== 'function') {
      setMessage(t('profile.house.error'));
      return;
    }

    setIsSubmitting(true);

    try {
      const imageUrls = await Promise.all(images.map(uploadImage));
      const options = amenities
        .filter(({ key }) => form[key])
        .map(({ key, ar, fr, en }) => ({ key, ar, fr, en }));

      const payload = {
        owner_id: ownerId,
        description: form.description,
        localisation: form.localisation,
        price,
        currency: form.currency,
        imgs: [...existingImages, ...imageUrls],
        options,
      };
      const data = isEditing
        ? await onSave(payload)
        : (await api.post('/api/houses', payload)).data;

      if (isEditing) {
        onSuccess?.({ ...house, ...payload, ...data });
      } else {
        setForm(initialForm);
        setImages([]);
        if (imageInputRef.current) imageInputRef.current.value = '';
        onSuccess?.(data);
      }
      setMessage(t(isEditing ? 'profile.house.editSuccess' : 'profile.house.success'));
      setIsSuccess(true);
    } catch (error) {
      if (error.message === 'cloudinary-config') {
        setMessage(t('profile.house.cloudinaryConfigError'));
      } else if (error.message === 'cloudinary-upload') {
        setMessage(t('profile.house.imageUploadError'));
      } else {
        const serverError = error.response?.data?.error;
        setMessage(typeof serverError === 'string' ? serverError : (error.message || t('profile.house.error')));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="add-house">
      <div className="add-house-heading">
        <h2>{t(isEditing ? 'profile.house.editTitle' : 'profile.house.title')}</h2>
        <p>{t(isEditing ? 'profile.house.editSubtitle' : 'profile.house.subtitle')}</p>
      </div>
      <form className="auth-form" onSubmit={submit} noValidate>
        <label htmlFor="house-description">{t('profile.house.description')}</label>
        <select
          id="house-description"
          value={form.description}
          onChange={(event) => setForm({ ...form, description: event.target.value })}
          required
        >
          <option value="">{t('profile.house.chooseDescription')}</option>
          {form.description && !houseDescriptions.includes(form.description) && (
            <option value={form.description}>{form.description}</option>
          )}
          {houseDescriptions.map((description) => (
            <option key={description} value={description}>{description}</option>
          ))}
        </select>

        <label htmlFor="house-localisation">{t('profile.house.localisation')}</label>
        <select
          id="house-localisation"
          value={form.localisation}
          onChange={(event) => setForm((current) => ({ ...current, localisation: event.target.value }))}
          required
        >
          <option value="">{t('profile.house.chooseRegion')}</option>
          {tunisianRegions.map(({ value, ar }) => (
            <option key={value} value={value}>{lang === 'ar' ? ar : value}</option>
          ))}
        </select>

        <label htmlFor="house-price">{t('profile.house.pricePerNight')}</label>
        <input
          id="house-price"
          type="number"
          min="0"
          step="0.01"
          value={form.price}
          onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))}
          required
        />

        <label htmlFor="house-currency">{t('profile.house.currency')}</label>
        <select
          id="house-currency"
          value={form.currency}
          onChange={(event) => setForm({ ...form, currency: event.target.value })}
          required
        >
          <option value="EUR">{t('profile.house.euro')}</option>
          <option value="USD">{t('profile.house.usDollar')}</option>
          <option value="TND">{t('profile.house.tunisianDinar')}</option>
        </select>

        <label htmlFor="house-images">{t('profile.house.images')}</label>
        <input
          id="house-images"
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(event) => setImages(Array.from(event.target.files || []))}
          aria-describedby="house-images-hint"
        />
        <small id="house-images-hint" className="add-house-hint">{t('profile.house.imagesHint')}</small>
        {(existingImages.length > 0 || imagePreviews.length > 0) && (
          <div className="house-image-previews">
            {existingImages.map((url, index) => (
              <div className="house-image-preview" key={`existing-${url}-${index}`}>
                <img src={url} alt={`${t('profile.house.images')} ${index + 1}`} />
                <button
                  type="button"
                  className="house-image-remove"
                  onClick={() => setExistingImages((current) => current.filter((_, imageIndex) => imageIndex !== index))}
                  aria-label={`${t('profile.house.removeImage')} ${index + 1}`}
                >
                  &times;
                </button>
              </div>
            ))}
            {imagePreviews.map((preview, index) => (
              <div className="house-image-preview" key={`new-${preview.name}-${index}`}>
                <img src={preview.url} alt={preview.name} />
                <button
                  type="button"
                  className="house-image-remove"
                  onClick={() => {
                    setImages((current) => current.filter((_, imageIndex) => imageIndex !== index));
                    if (imageInputRef.current) imageInputRef.current.value = '';
                  }}
                  aria-label={`${t('profile.house.removeImage')} ${preview.name}`}
                >
                  &times;
                </button>
              </div>
            ))}
          </div>
        )}

        <fieldset className="house-amenities">
          <legend>{t('profile.house.options')}</legend>
          {amenityCategories.map((category) => (
            <fieldset className="house-amenity-category" key={category.en}>
              <legend>{category[lang] || category.en}</legend>
              <div className="house-amenity-grid">
                {category.items.map(([key, ar, fr, en]) => {
                  const label = lang === 'ar' ? ar : lang === 'fr' ? fr : en;
                  return (
                    <label className="house-checkbox-label" htmlFor={`house-${key}`} key={key}>
                      <input
                        id={`house-${key}`}
                        type="checkbox"
                        checked={form[key]}
                        onChange={(event) => setForm((current) => ({
                          ...current,
                          [key]: event.target.checked,
                        }))}
                      />
                      {label}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </fieldset>

        <div className="house-form-actions">
          {isEditing && (
            <button className="house-cancel-button" type="button" onClick={onCancel} disabled={isSubmitting}>
              {t('profile.house.cancel')}
            </button>
          )}
          <button className="auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? t(isEditing ? 'profile.house.editSaving' : 'profile.house.saving')
              : t(isEditing ? 'profile.house.editSubmit' : 'profile.house.submit')}
          </button>
        </div>
      </form>
      {message && (
        <p className={`auth-message${isSuccess ? ' add-house-success' : ''}`} role={isSuccess ? 'status' : 'alert'}>
          {message}
        </p>
      )}
    </section>
  );
};

export default AddHouseForm;
