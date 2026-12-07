import { apiRequest, options } from '../../../helpers';

const featUrl = (provider, characterId, featId, action) => {
  const baseUrl = `/frontend/${provider}/characters/${characterId}/feats`;
  if (!featId) return `${baseUrl}.json`;
  return `${baseUrl}/${featId}${action ? `/${action}` : ''}.json`;
};

export const createFeatRequest = async (accessToken, provider, characterId, payload) => apiRequest({
  url: featUrl(provider, characterId),
  options: options('POST', accessToken, { feat: payload })
});

export const changeFeatRequest = async (accessToken, provider, characterId, featId, payload) => apiRequest({
  url: featUrl(provider, characterId, featId, 'change'),
  options: options('PATCH', accessToken, { feat: payload })
});

export const updateFeatStateRequest = async (accessToken, provider, characterId, featId, payload) => apiRequest({
  url: featUrl(provider, characterId, featId),
  options: options('PATCH', accessToken, { character_feat: payload })
});

export const updateFeatResourcesRequest = async (accessToken, provider, characterId, payload) => apiRequest({
  url: `/frontend/${provider}/characters/${characterId}.json`,
  options: options('PATCH', accessToken, { character: payload })
});

export const removeFeatRequest = async (accessToken, provider, characterId, featId) => apiRequest({
  url: featUrl(provider, characterId, featId),
  options: options('DELETE', accessToken)
});
