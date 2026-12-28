import { apiRequest, options } from '../../helpers';

const campaignRequest = (accessToken, method, path, payload) => apiRequest({
  url: `/frontend/campaigns${path}`,
  options: options(method, accessToken, payload)
});

export const fetchCampaignsRequest = (accessToken) => campaignRequest(accessToken, 'GET', '.json');

export const fetchCampaignRequest = (accessToken, id) =>
  campaignRequest(accessToken, 'GET', `/${encodeURIComponent(id)}.json`);

export const findCampaignRequest = (accessToken, id) =>
  campaignRequest(accessToken, 'GET', `/${encodeURIComponent(id)}/join.json`);

export const createCampaignRequest = (accessToken, campaign) =>
  campaignRequest(accessToken, 'POST', '.json', { campaign });

export const changeCampaignRequest = (accessToken, id, campaign) =>
  campaignRequest(accessToken, 'PATCH', `/${encodeURIComponent(id)}.json`, { campaign });

export const removeCampaignRequest = (accessToken, id) => campaignRequest(accessToken, 'DELETE', `/${id}.json`);

export const joinCampaignRequest = (accessToken, id, characterId) =>
  campaignRequest(accessToken, 'POST', `/${id}/join.json`, { character_id: characterId });

export const removeCampaignMemberRequest = (accessToken, id, memberId) =>
  campaignRequest(accessToken, 'DELETE', `/${id}/join.json?character_id=${memberId}`);

export const takeCampaignCharacterRequest = (accessToken, id, characterId) =>
  campaignRequest(accessToken, 'POST', `/${id}/takes.json`, { character_id: characterId });
