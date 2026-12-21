import { apiRequest, options } from '../../../helpers';

const equipmentUrl = (provider, kind, ownerId, itemId) => {
  const baseUrl = `/frontend/${provider}/${kind}/${ownerId}/items`;
  return itemId ? `${baseUrl}/${itemId}.json` : `${baseUrl}.json`;
};

export const fetchEquipmentRequest = async (accessToken, provider, kind, ownerId) => apiRequest({
  url: equipmentUrl(provider, kind, ownerId),
  options: options('GET', accessToken)
});

export const fetchAvailableItemsRequest = async (accessToken, provider) => apiRequest({
  url: `/frontend/${provider}/items.json`,
  options: options('GET', accessToken)
});

export const createEquipmentItemRequest = async (accessToken, provider, kind, ownerId, itemId, amount) => apiRequest({
  url: equipmentUrl(provider, kind, ownerId),
  options: options('POST', accessToken, { item_id: itemId, amount })
});

export const updateEquipmentItemRequest = async (accessToken, provider, kind, ownerId, itemId, payload) => apiRequest({
  url: equipmentUrl(provider, kind, ownerId, itemId),
  options: options('PATCH', accessToken, { character_item: payload })
});

export const removeEquipmentItemRequest = async (accessToken, provider, kind, ownerId, itemId) => apiRequest({
  url: equipmentUrl(provider, kind, ownerId, itemId),
  options: options('DELETE', accessToken)
});

export const createItemUpgradeRequest = async (accessToken, provider, characterId, itemId, payload) => apiRequest({
  url: `/frontend/${provider}/characters/${characterId}/items/${itemId}/upgrade.json`,
  options: options('POST', accessToken, { upgrade: payload })
});

export const fetchItemDetailsRequest = (token, id) => apiRequest({
  url: `/frontend/info/items/${id}.json?details=true`,
  options: options('GET', token)
});

export const consumeEquipmentItemRequest = (token, provider, characterId, item, state, useBonus) => {
  const baseUrl = `/frontend/${provider}/characters/${characterId}`;
  if (!useBonus) {
    return apiRequest({
      url: `${baseUrl}/items/${item.id}/consume.json`,
      options: options('POST', token, { from_state: state })
    });
  }

  return apiRequest({
    url: `${baseUrl}/bonuses/${item.bonuses[0].id}/consume.json`,
    options: options('POST', token, { character_item_id: item.id, from_state: state, only_head: true })
  });
};

export const sendEquipmentItemRequest = (token, provider, campaignId, itemId, payload) => apiRequest({
  url: `/frontend/${provider}/campaigns/${campaignId}/items/${itemId}/send_item.json`,
  options: options('POST', token, { character_item: payload })
});
