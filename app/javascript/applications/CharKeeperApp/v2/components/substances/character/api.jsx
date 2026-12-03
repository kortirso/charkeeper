import { apiRequest, options } from '../../../helpers';

export const updateCharacterAttributesRequest = async (accessToken, provider, id, payload) => {
  return await apiRequest({
    url: `/frontend/${provider}/characters/${id}.json`,
    options: options('PATCH', accessToken, { character: payload })
  });
};
