export const getStoredUserId = () => {
  try {
    const user = JSON.parse(localStorage.getItem('ekrilly_current_user') || 'null');
    return user?.id === undefined || user.id === null || user.id === ''
      ? null
      : String(user.id);
  } catch {
    return null;
  }
};
