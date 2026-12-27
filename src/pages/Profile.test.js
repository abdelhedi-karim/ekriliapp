import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../i18n/LanguageProvider';
import api from '../api';
import Profile from './Profile';
import EditHouse from './EditHouse';

jest.mock('../api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    patch: jest.fn(),
  },
}));

jest.mock('../components/layout', () => ({ children }) => <>{children}</>);
jest.mock('../components/PriceDisplay', () => () => null);
jest.mock('../components/AddHouseForm', () => ({ house }) => (
  <div data-testid="add-house-form" data-house-id={house?.id || ''} />
));

const renderProfile = (initialEntry = '/profil') => render(
  <MemoryRouter initialEntries={[initialEntry]}>
    <LanguageProvider>
      <Routes>
        <Route path="/profil" element={<Profile />} />
        <Route path="/profil/houses/:id/edit" element={<EditHouse />} />
      </Routes>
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
          { id: 2, user_client_id: 9, user_owner_id: 7, house_id: 102, date_in: '2026-12-05', date_out: '2026-12-06', montant: '120.00', confirme: true, payer: true },
          { id: 3, user_client_id: 9, user_owner_id: 8, house_id: 103, date_in: '2026-12-07', date_out: '2026-12-08', montant: '90.00', confirme: true },
          { id: 4, user_client_id: 9, user_owner_id: 7, house_id: 104, date_in: '2026-12-09', date_out: '2026-12-10', montant: '100.00', confirme: false },
        ],
      });
    }
    if (path === '/api/prolongations') {
      return Promise.resolve({
        data: [
          { id: 20, reservation_id: 2, new_date_out: '2026-12-08', price: '60.00', type: false, payer: false },
        ],
      });
    }
    if (path === '/api/houses') {
      return Promise.resolve({ data: [] });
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

test('shows a paid reservation with a paid status', async () => {
  renderProfile();

  const ownerSection = (await screen.findByRole('heading', { name: 'Reservations for my properties' })).parentElement;
  const paidReservation = await within(ownerSection).findByText('Property #102');
  const reservationCard = paidReservation.closest('li');

  expect(within(reservationCard).getByText('Paid')).toBeInTheDocument();
  expect(within(reservationCard).getByText('Paid')).toHaveClass('is-paid');
});

test('shows a prolongation below the matching reservation status', async () => {
  renderProfile();

  const ownerSection = (await screen.findByRole('heading', { name: 'Reservations for my properties' })).parentElement;
  const reservation = await within(ownerSection).findByText('Property #102');
  const reservationCard = reservation.closest('li');

  expect(await within(reservationCard).findByText('2026-12-08')).toBeInTheDocument();
  expect(within(reservationCard).getByText('60.00')).toBeInTheDocument();
  expect(within(reservationCard).getByText('Pending')).toHaveClass('is-prolongation-pending');
});

test('allows the owner to confirm a pending prolongation awaiting payment', async () => {
  renderProfile();

  const ownerSection = (await screen.findByRole('heading', { name: 'Reservations for my properties' })).parentElement;
  const reservation = await within(ownerSection).findByText('Property #102');
  const reservationCard = reservation.closest('li');

  fireEvent.click(await within(reservationCard).findByRole('button', { name: 'Confirm prolongation' }));

  await waitFor(() => {
    expect(api.patch).toHaveBeenCalledWith('/api/prolongations/20', { type: true });
    expect(within(reservationCard).getByText('Confirmed – awaiting payment')).toHaveClass('is-prolongation-confirmed');
  });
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

test('allows the owner to reject a pending reservation', async () => {
  renderProfile();

  const ownerSection = (await screen.findByRole('heading', { name: 'Reservations for my properties' })).parentElement;
  const pendingReservation = await within(ownerSection).findByText('Property #104');
  const reservationCard = pendingReservation.closest('li');

  fireEvent.click(within(reservationCard).getByRole('button', { name: 'Reject reservation' }));

  await waitFor(() => {
    expect(api.patch).toHaveBeenCalledWith('/api/reservations/4', { rejected: true });
    expect(within(reservationCard).getByText('Rejected')).toBeInTheDocument();
  });
  expect(within(reservationCard).queryByRole('button', { name: 'Accept reservation' })).not.toBeInTheDocument();
  expect(within(reservationCard).queryByRole('button', { name: 'Reject reservation' })).not.toBeInTheDocument();
});

test('opens the add-house form from a button shown only to property owners', async () => {
  api.get.mockImplementation((path) => {
    if (path === '/api/users/7') {
      return Promise.resolve({ data: { fullname: 'Test Owner', type: 'proprietaire' } });
    }
    if (path === '/api/reservations') {
      return Promise.resolve({ data: [] });
    }
    if (path === '/api/houses') {
      return Promise.resolve({
        data: [
          { id: 21, owner_id: 7, description: 'My test house', localisation: 'Tunis', price: 150, currency: 'TND', imgs: [] },
          { id: 22, owner_id: 8, description: 'Someone elses house', localisation: 'Sfax', price: 200, currency: 'TND', imgs: [] },
        ],
      });
    }
    return Promise.reject(new Error(`Unexpected API request: ${path}`));
  });

  const ownerRender = renderProfile();

  fireEvent.click(await screen.findByRole('button', { name: 'Add a property' }));
  expect(await screen.findByTestId('add-house-form')).toBeInTheDocument();
  const propertiesSection = screen.getByRole('heading', { name: 'My properties' }).parentElement;
  expect(await within(propertiesSection).findByRole('heading', { name: 'My test house' })).toBeInTheDocument();
  expect(within(propertiesSection).queryByRole('link', { name: /My test house/ })).not.toBeInTheDocument();
  expect(within(propertiesSection).getByText('Property ID: #21')).toBeInTheDocument();
  expect(within(propertiesSection).queryByText('Someone elses house')).not.toBeInTheDocument();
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
  expect(screen.queryByRole('button', { name: 'Add a property' })).not.toBeInTheDocument();
  expect(screen.queryByTestId('add-house-form')).not.toBeInTheDocument();
  secondRender.unmount();
});

test('lets an owner open the edit form for one of their properties', async () => {
  api.get.mockImplementation((path) => {
    if (path === '/api/users/7') {
      return Promise.resolve({ data: { fullname: 'Test Owner', type: 'proprietaire' } });
    }
    if (path === '/api/reservations') {
      return Promise.resolve({ data: [] });
    }
    if (path === '/api/houses') {
      return Promise.resolve({
        data: [
          { id: 21, owner_id: 7, description: 'My test house', localisation: 'Tunis', imgs: [] },
          { id: 22, owner_id: 8, description: 'Someone elses house', localisation: 'Sfax', imgs: [] },
        ],
      });
    }
    if (path === '/api/houses/21') {
      return Promise.resolve({
        data: { id: 21, owner_id: 7, description: 's1', localisation: 'Tunis', price: 150, currency: 'TND', imgs: [] },
      });
    }
    return Promise.reject(new Error(`Unexpected API request: ${path}`));
  });

  renderProfile();

  fireEvent.click(await screen.findByRole('button', { name: 'Edit property' }));

  expect(await screen.findByTestId('add-house-form')).toHaveAttribute('data-house-id', '21');
  await waitFor(() => expect(api.get).toHaveBeenCalledWith('/api/houses/21'));
  expect(screen.queryByRole('link', { name: /My test house/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Edit property' })).not.toBeInTheDocument();
});

test('prevents editing a property owned by another user', async () => {
  api.get.mockImplementation((path) => {
    if (path === '/api/houses/21') {
      return Promise.resolve({
        data: { id: 21, owner_id: 8, description: 's1', localisation: 'Tunis', price: 150, currency: 'TND', imgs: [] },
      });
    }
    return Promise.reject(new Error(`Unexpected API request: ${path}`));
  });

  renderProfile('/profil/houses/21/edit');

  expect(await screen.findByRole('alert')).toHaveTextContent('You can only edit your own properties.');
  expect(screen.queryByTestId('add-house-form')).not.toBeInTheDocument();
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
