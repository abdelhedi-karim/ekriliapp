import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LanguageProvider } from '../i18n/LanguageProvider';
import AddHouseForm from './AddHouseForm';

jest.mock('../api', () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
  },
}));

const house = {
  id: 21,
  owner_id: 7,
  description: 'My legacy property',
  localisation: 'Tunis',
  price: 150,
  currency: 'TND',
  imgs: ['https://example.com/house.jpg'],
  options: [{ key: 'wifi' }],
};

beforeEach(() => {
  localStorage.setItem('lang', 'en');
});

afterEach(() => {
  jest.clearAllMocks();
});

test('prefills a property and saves edits through the house update endpoint', async () => {
  const onSave = jest.fn().mockResolvedValue({ ...house, localisation: 'Sfax', price: 175 });
  const onSuccess = jest.fn();
  render(
    <LanguageProvider>
      <AddHouseForm ownerId="7" house={house} onSave={onSave} onSuccess={onSuccess} />
    </LanguageProvider>
  );

  expect(screen.getByLabelText('Description')).toHaveValue('My legacy property');
  expect(screen.getByLabelText('Location')).toHaveValue('Tunis');
  expect(screen.getByLabelText('Price per night')).toHaveValue(150);
  expect(screen.getByLabelText('Free Wi-Fi')).toBeChecked();
  expect(screen.getByAltText('Property photos 1')).toHaveAttribute('src', house.imgs[0]);

  fireEvent.change(screen.getByLabelText('Location'), { target: { value: 'Sfax' } });
  fireEvent.change(screen.getByLabelText('Price per night'), { target: { value: '175' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

  await waitFor(() => {
    expect(onSave).toHaveBeenCalledWith({
      owner_id: '7',
      description: 'My legacy property',
      localisation: 'Sfax',
      price: 175,
      currency: 'TND',
      imgs: house.imgs,
      options: expect.arrayContaining([expect.objectContaining({ key: 'wifi' })]),
    });
  });
  expect(onSuccess).toHaveBeenCalledWith(expect.objectContaining({
    id: 21,
    localisation: 'Sfax',
    price: 175,
  }));
  expect(await screen.findByRole('status')).toHaveTextContent('Your property was updated successfully.');
});

test('shows price validation when an edited property has no price', async () => {
  const onSave = jest.fn();
  render(
    <LanguageProvider>
      <AddHouseForm ownerId="7" house={house} onSave={onSave} />
    </LanguageProvider>
  );

  fireEvent.change(screen.getByLabelText('Price per night'), { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Enter a valid non-negative price.');
  expect(onSave).not.toHaveBeenCalled();
});
