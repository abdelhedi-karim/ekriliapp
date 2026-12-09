import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../i18n/LanguageProvider';
import api from '../api';
import EditHouse from './EditHouse';

jest.mock('../api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
  },
}));

jest.mock('../components/layout', () => ({ children }) => <>{children}</>);

const house = {
  id: 21,
  owner_id: 7,
  description: 's1',
  localisation: 'Tunis',
  price: 150,
  currency: 'TND',
  imgs: ['https://example.com/house.jpg'],
  options: [],
};

beforeEach(() => {
  localStorage.setItem('lang', 'en');
  localStorage.setItem('ekrilly_current_user', JSON.stringify({ id: 7 }));
  api.get.mockResolvedValue({ data: house });
  api.put.mockResolvedValue({ data: { ...house, description: 's2', localisation: 'Sfax', price: 175 } });
});

afterEach(() => {
  localStorage.removeItem('ekrilly_current_user');
  jest.clearAllMocks();
});

test('updates the selected house through PUT using its route ID', async () => {
  render(
    <MemoryRouter initialEntries={['/profil/houses/21/edit']}>
      <LanguageProvider>
        <Routes>
          <Route path="/profil/houses/:id/edit" element={<EditHouse />} />
        </Routes>
      </LanguageProvider>
    </MemoryRouter>
  );

  expect(await screen.findByText('Property ID: #21')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: 's2' } });
  fireEvent.change(screen.getByLabelText('Location'), { target: { value: 'Sfax' } });
  fireEvent.change(screen.getByLabelText('Price per night'), { target: { value: '175' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

  await waitFor(() => {
    expect(api.put).toHaveBeenCalledWith('/api/houses/21', {
      owner_id: '7',
      description: 's2',
      localisation: 'Sfax',
      price: 175,
      currency: 'TND',
      imgs: house.imgs,
      options: [],
    });
  });
  expect(await screen.findByRole('status')).toHaveTextContent('Your property was updated successfully.');
});
