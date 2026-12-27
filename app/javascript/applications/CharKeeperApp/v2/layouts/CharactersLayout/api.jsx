import { apiRequest, options } from '../../helpers';

export const fetchHomebrewsRequest = async (accessToken) => {
  return await apiRequest({
    url: '/frontend/homebrews.json',
    options: options('GET', accessToken)
  });
}

export const fetchCharactersRequest = async (accessToken) => {
  return await apiRequest({
    url: '/frontend/characters.json',
    options: options('GET', accessToken)
  });
}

export const createReorderRequest = async (accessToken, payload) => {
  return await apiRequest({
    url: '/frontend/characters/reorder.json',
    options: options('POST', accessToken, payload)
  });
}

export const removeCharacterRequest = (accessToken, id) => apiRequest({
  url: `/frontend/characters/${id}.json`,
  options: options('DELETE', accessToken)
});
