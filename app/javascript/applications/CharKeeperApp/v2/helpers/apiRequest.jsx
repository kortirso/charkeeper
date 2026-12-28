import { platform, readHost, standalone } from './platform';

export const isSuccessResponse = (response) => response.error === undefined && response.errors_list === undefined;

export const performResponse = (response, successCallback, errorCallback) => {
  if (isSuccessResponse(response)) successCallback();
  else if (errorCallback) errorCallback();
};

export const apiRequest = async ({ url, options }) => {
  if (standalone) url = `https://${await readHost()}${url}`;
  url += `${url.includes('?') ? '&' : '?'}platform=${platform}&version=1.0.1`;

  return fetch(url, options)
    .then((response) => {
      if (response.status === 401) {
        const error = new Error('Unauthorized');
        error.status = response.status;
        throw error;
      }

      return response.json();
    })
    .then((data) => data)
    .catch((error) => {
      return { status: error.status, errors_list: ['Internal server error, an error report has been sent to the developer!'] }
    });
}

export const apiBlobRequest = async ({ url, options }) => {
  if (standalone) url = `https://${await readHost()}${url}`;

  return fetch(url, options)
    .then((response) => response.blob())
    .then(blob => URL.createObjectURL(blob))
    .catch(() => { return { errors_list: ['Internal server error, an error report has been sent to the developer!'] } });
}

export const options = (method, accessToken, payload) => {
  const result = {
    method: method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`
    }
  }
  if (method !== 'GET' && payload !== undefined) result.body = JSON.stringify(payload)

  return result;
}

export const formDataOptions = (method, accessToken, payload) => {
  return { method: method, body: payload, headers: { 'Authorization': `Bearer ${accessToken}` } };
}
