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

export const createEquipmentItemRequest = async (accessToken, provider, kind, ownerId, itemId) => apiRequest({
  url: equipmentUrl(provider, kind, ownerId),
  options: options('POST', accessToken, { item_id: itemId })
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
