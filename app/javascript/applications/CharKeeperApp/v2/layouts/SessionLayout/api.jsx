import { apiRequest, options, platform } from '../../helpers';

export const authenticateRequest = (signup, user) => apiRequest({
  url: signup ? '/frontend/signup.json' : '/frontend/signin.json',
  options: options('POST', null, { user, platform })
});

export const fetchUserInfoRequest = (accessToken) => apiRequest({
  url: '/frontend/users/info.json',
  options: options('GET', accessToken)
});
