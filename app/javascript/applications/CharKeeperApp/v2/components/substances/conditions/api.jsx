import { apiRequest, options } from '../../../helpers';

export const fetchConditionsRequest = async (accessToken, provider) => apiRequest({
  url: `/frontend/${provider}/config/conditions.json`,
  options: options('GET', accessToken)
});

export const updateConditionsRequest = async (accessToken, provider, characterId, payload) => apiRequest({
  url: `/frontend/${provider}/characters/${characterId}.json`,
  options: options('PATCH', accessToken, { character: payload })
});
