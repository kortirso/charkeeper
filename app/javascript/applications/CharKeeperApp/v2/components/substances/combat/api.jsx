import { apiRequest, options } from '../../../helpers';

export const fetchTagInfoRequest = async (accessToken, provider, tag) => {
  return await apiRequest({
    url: `/frontend/${provider}/tags/weapon/${tag}.json`,
    options: options('GET', accessToken)
  });
};
