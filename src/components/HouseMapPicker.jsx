import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTranslation } from '../i18n/LanguageProvider';

const HouseMapPicker = ({ onLocationSelect }) => {
  const mapElement = useRef(null);
  const onLocationSelectRef = useRef(onLocationSelect);
  const locateRef = useRef(null);
  const { t } = useTranslation();
  const [locationStatus, setLocationStatus] = useState(t('profile.house.locating'));
  onLocationSelectRef.current = onLocationSelect;
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => {
    const map = L.map(mapElement.current).setView([36.8065, 10.1815], 7);
    const markerIcon = L.divIcon({
      className: 'house-map-marker',
      html: '<span></span>',
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });
    let marker = null;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const selectLocation = (coordinates, shouldZoom = false) => {
      if (!marker) {
        marker = L.marker(coordinates, { icon: markerIcon, draggable: true }).addTo(map);
        marker.on('dragend', () => selectLocation(marker.getLatLng()));
      } else {
        marker.setLatLng(coordinates);
      }
      if (shouldZoom) map.setView(coordinates, 16);
      onLocationSelectRef.current(
        `${coordinates.lat.toFixed(6)}, ${coordinates.lng.toFixed(6)}`
      );
      setLocationStatus(tRef.current('profile.house.locationSelected'));
    };

    map.on('click', (event) => selectLocation(event.latlng));

    locateRef.current = () => {
      if (!navigator.geolocation) {
        setLocationStatus(tRef.current('profile.house.locationUnsupported'));
        return;
      }

      setLocationStatus(tRef.current('profile.house.locating'));
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => selectLocation(
          { lat: coords.latitude, lng: coords.longitude },
          true
        ),
        () => setLocationStatus(tRef.current('profile.house.locationUnavailable')),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    };

    locateRef.current();

    return () => {
      locateRef.current = null;
      map.remove();
    };
  }, []);

  return (
    <div className="house-map-picker">
      <div
        className="house-map"
        ref={mapElement}
        role="application"
        aria-label={t('profile.house.mapLabel')}
      />
      <div className="house-map-actions">
        <button type="button" className="house-locate-button" onClick={() => locateRef.current?.()}>
          {t('profile.house.locateMe')}
        </button>
        <p className="add-house-hint" role="status" aria-live="polite">
          {locationStatus}
        </p>
      </div>
    </div>
  );
};

export default HouseMapPicker;
