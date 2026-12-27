import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../i18n/LanguageProvider';
import api from '../api';
import HousingDetail from './housingDetail';

jest.mock('../api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

jest.mock('./slideShow', () => () => null);
jest.mock('./ratingStar', () => () => null);
jest.mock('./collapse', () => ({ children }) => <div>{children}</div>);
jest.mock('./PriceDisplay', () => () => null);

const house = {
  id: 42,
  owner_id: 3,
  price: '125.50',
  currency: 'TND',
  description: 'House',
  localisation: 'Tunis',
  imgs: [],
  options: [],
};

const localDateOffset = (offset) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const renderHousingDetail = () => render(
  <MemoryRouter initialEntries={['/fiche-logement/42']}>
    <LanguageProvider>
      <Routes>
        <Route path="/fiche-logement/:id" element={<HousingDetail />} />
      </Routes>
    </LanguageProvider>
  </MemoryRouter>
);

beforeEach(() => {
  localStorage.setItem('lang', 'en');
  api.get.mockResolvedValue({ data: [house] });
  api.post.mockResolvedValue({ data: { id: 1 } });
});

afterEach(() => {
  localStorage.removeItem('ekrilly_current_user');
  jest.clearAllMocks();
});

test('creates a reservation using the signed-in user and listing data', async () => {
  localStorage.setItem('ekrilly_current_user', JSON.stringify({ id: 9 }));
  renderHousingDetail();

  const dateIn = await screen.findByLabelText('Check-in date');
  const dateOut = screen.getByLabelText('Check-out date');
  fireEvent.change(dateIn, { target: { value: localDateOffset(1) } });
  fireEvent.change(dateOut, { target: { value: localDateOffset(3) } });
  fireEvent.click(screen.getByLabelText('Western Union'));
  fireEvent.click(screen.getByRole('button', { name: 'Request reservation' }));

  await waitFor(() => expect(api.post).toHaveBeenCalledWith('/api/reservations', {
    user_client_id: 9,
    user_owner_id: 3,
    house_id: 42,
    date_in: localDateOffset(1),
    date_out: localDateOffset(3),
    montant: 251,
    confirme: false,
    mode_paiement: 'Western Union',
    payer: false,
  }));
  expect(await screen.findByRole('status')).toHaveTextContent('Your reservation request was sent.');
});

test('asks guests to sign in before reserving', async () => {
  renderHousingDetail();

  expect(await screen.findByText('Please sign in to make a reservation.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
});

test('translates the payment choices when Arabic is selected', async () => {
  localStorage.setItem('lang', 'ar');
  localStorage.setItem('ekrilly_current_user', JSON.stringify({ id: 9 }));
  renderHousingDetail();

  expect(await screen.findByLabelText('ويسترن يونيون')).toBeInTheDocument();
  expect(screen.getByLabelText('وفاء كاش')).toBeInTheDocument();
  expect(screen.getByLabelText('حوالة')).toBeInTheDocument();
});
