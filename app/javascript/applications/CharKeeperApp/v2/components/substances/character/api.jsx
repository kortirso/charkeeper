import { apiRequest, formDataOptions, options } from '../../../helpers';

export const updateCharacterAttributesRequest = async (accessToken, provider, id, payload) => {
  return await apiRequest({
    url: `/frontend/${provider}/characters/${id}.json`,
    options: options('PATCH', accessToken, { character: payload })
  });
};

export const changeCharacterHealthRequest = async (accessToken, provider, id, value) => {
  return await apiRequest({
    url: `/frontend/${provider}/characters/${id}/health.json`,
    options: options('POST', accessToken, { value })
  });
};

export const updateCharacterSettingsRequest = async (accessToken, provider, id, payload) => apiRequest({
  url: `/frontend/${provider}/characters/${id}.json`,
  options: formDataOptions('PATCH', accessToken, payload)
});

export const createCharacterCustomResourceRequest = async (accessToken, id, payload) => apiRequest({
  url: `/frontend/characters/${id}/custom_resources.json`,
  options: options('POST', accessToken, payload)
});

export const removeCharacterCustomResourceRequest = async (accessToken, characterId, id) => apiRequest({
  url: `/frontend/characters/${characterId}/custom_resources/${id}.json`,
  options: options('DELETE', accessToken)
});

export const updateCharacterResourceRequest = async (accessToken, characterId, id, payload) => apiRequest({
  url: `/frontend/characters/${characterId}/resources/${id}.json`,
  options: options('PATCH', accessToken, payload)
});
