import { apiRequest, options } from '../../helpers';

export const updateUserRequest = async (accessToken, payload) => {
  return await apiRequest({
    url: `/frontend/users.json`,
    options: options('PATCH', accessToken, { user: payload })
  });
}

export const fetchNotificationsRequest = (accessToken) => apiRequest({
  url: '/frontend/users/notifications.json',
  options: options('GET', accessToken)
});

export const fetchUnreadNotificationsRequest = (accessToken) => apiRequest({
  url: '/frontend/users/notifications/unread.json',
  options: options('GET', accessToken)
});

export const createFeedbackRequest = (accessToken, value) => apiRequest({
  url: '/frontend/users/feedbacks.json',
  options: options('POST', accessToken, { feedback: { value } })
});

export const removeIdentityRequest = (accessToken, id) => apiRequest({
  url: `/frontend/users/identities/${id}.json`,
  options: options('DELETE', accessToken)
});

export const removeProfileRequest = (accessToken) => apiRequest({
  url: '/frontend/users.json',
  options: options('DELETE', accessToken)
});

export const logoutRequest = (accessToken) => apiRequest({
  url: '/frontend/signin.json',
  options: options('DELETE', accessToken)
});
