import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../i18n/LanguageProvider';
import api from '../api';
import Profile from './Profile';

jest.mock('../api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    patch: jest.fn(),
  },
}));

jest.mock('../components/layout', () => ({ children }) => <>{children}</>);
jest.mock('../components/AddHouseForm', () => () => <div data-testid="add-house-form" />);

const renderProfile = () => render(
  <MemoryRouter>
    <LanguageProvider>
      <Profile />
    </LanguageProvider>
  </MemoryRouter>
);

beforeEach(() => {
  localStorage.setItem('lang', 'en');
  localStorage.setItem('ekrilly_current_user', JSON.stringify({ id: 7 }));
  api.get.mockImplementation((path) => {
    if (path === '/api/users/7') {
      return Promise.resolve({ data: { fullname: 'Test User', type: 'proprietaire' } });
    }
    if (path === '/api/reservations') {
      return Promise.resolve({
        data: [
          { id: 1, user_client_id: 7, user_owner_id: 8, house_id: 101, date_in: '2026-12-01', date_out: '2026-12-03', montant: '250.00', confirme: false },
          { id: 2, user_client_id: 9, user_owner_id: 7, house_id: 102, date_in: '2026-12-05', date_out: '2026-12-06', montant: '120.00', confirme: true },
          { id: 3, user_client_id: 9, user_owner_id: 8, house_id: 103, date_in: '2026-12-07', date_out: '2026-12-08', montant: '90.00', confirme: true },
          { id: 4, user_client_id: 9, user_owner_id: 7, house_id: 104, date_in: '2026-12-09', date_out: '2026-12-10', montant: '100.00', confirme: false },
        ],
      });
    }
    return Promise.reject(new Error(`Unexpected API request: ${path}`));
  });
  api.patch.mockResolvedValue({ data: { confirme: true } });
});

afterEach(() => {
  localStorage.removeItem('ekrilly_current_user');
  jest.clearAllMocks();
});

test('separates reservations made by the user from reservations for their properties', async () => {
  renderProfile();

  await screen.findByText('Property #101');
  const clientSection = screen.getByRole('heading', { name: 'Reservations I made' }).parentElement;
  const ownerSection = screen.getByRole('heading', { name: 'Reservations for my properties' }).parentElement;

  expect(within(clientSection).getByText('Property #101')).toBeInTheDocument();
  expect(within(clientSection).queryByText('Property #102')).not.toBeInTheDocument();
  expect(within(clientSection).queryByText('Property #103')).not.toBeInTheDocument();
  expect(within(ownerSection).getByText('Property #102')).toBeInTheDocument();
  expect(within(ownerSection).getByText('Property #104')).toBeInTheDocument();
  expect(within(ownerSection).queryByText('Property #101')).not.toBeInTheDocument();
  expect(within(ownerSection).queryByText('Property #103')).not.toBeInTheDocument();
  await waitFor(() => expect(api.get).toHaveBeenCalledWith('/api/reservations'));
});

test('allows the owner to accept a pending reservation', async () => {
  renderProfile();

  const ownerSection = (await screen.findByRole('heading', { name: 'Reservations for my properties' })).parentElement;
  const pendingReservation = await within(ownerSection).findByText('Property #104');
  const reservationCard = pendingReservation.closest('li');

  fireEvent.click(within(reservationCard).getByRole('button', { name: 'Accept reservation' }));

  await waitFor(() => {
    expect(api.patch).toHaveBeenCalledWith('/api/reservations/4', { confirme: true });
    expect(within(reservationCard).getByText('Confirmed – awaiting payment')).toBeInTheDocument();
  });
  expect(within(reservationCard).queryByRole('button', { name: 'Accept reservation' })).not.toBeInTheDocument();
});

test('shows the add-house form only to property owners', async () => {
  api.get.mockImplementation((path) => {
    if (path === '/api/users/7') {
      return Promise.resolve({ data: { fullname: 'Test Owner', type: 'proprietaire' } });
    }
    if (path === '/api/reservations') {
      return Promise.resolve({ data: [] });
    }
    return Promise.reject(new Error(`Unexpected API request: ${path}`));
  });

  const ownerRender = renderProfile();

  expect(await screen.findByTestId('add-house-form')).toBeInTheDocument();
  ownerRender.unmount();

  api.get.mockImplementation((path) => {
    if (path === '/api/users/7') {
      return Promise.resolve({ data: { fullname: 'Test Client', type: 'client' } });
    }
    if (path === '/api/reservations') {
      return Promise.resolve({ data: [] });
    }
    return Promise.reject(new Error(`Unexpected API request: ${path}`));
  });

  const secondRender = renderProfile();
  await screen.findByText('Test Client');
  expect(screen.queryByTestId('add-house-form')).not.toBeInTheDocument();
  secondRender.unmount();
});

test('hides owner reservations and shows not-confirmed status for clients', async () => {
  api.get.mockImplementation((path) => {
    if (path === '/api/users/7') {
      return Promise.resolve({ data: { fullname: 'Test Client', type: 'client' } });
    }
    if (path === '/api/reservations') {
      return Promise.resolve({
        data: [
          { id: 1, user_client_id: 7, user_owner_id: 8, house_id: 101, date_in: '2026-12-01', date_out: '2026-12-03', montant: '250.00', confirme: false },
        ],
      });
    }
    return Promise.reject(new Error(`Unexpected API request: ${path}`));
  });

  renderProfile();

  await screen.findByText('Property #101');
  expect(screen.queryByRole('heading', { name: 'Reservations for my properties' })).not.toBeInTheDocument();
  expect(screen.getByText('Not confirmed')).toBeInTheDocument();
});
