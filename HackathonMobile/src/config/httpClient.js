import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBaseUrls } from './api';

const REQUEST_TIMEOUT_MS = 8000;
const FALLBACK_TIMEOUT_MS = 7000;

let preferredBaseUrl = null;

const prioritizeBaseUrls = (baseUrls) => {
  if (!preferredBaseUrl || !baseUrls.includes(preferredBaseUrl)) {
    return baseUrls;
  }

  return [preferredBaseUrl, ...baseUrls.filter((url) => url !== preferredBaseUrl)];
};

const getAuthHeader = async () => {
  const token = await AsyncStorage.getItem('token');
  if (!token) {
    return {};
  }

  return { Authorization: `Bearer ${token}` };
};

const requestWithApiFallback = async ({ method, path, payload, useAuth = false, headers = {} }) => {
  const baseUrls = prioritizeBaseUrls(getApiBaseUrls());
  let lastNetworkError = null;
  const authHeader = useAuth ? await getAuthHeader() : {};

  for (let index = 0; index < baseUrls.length; index += 1) {
    const baseUrl = baseUrls[index];
    const timeout = index === 0 ? REQUEST_TIMEOUT_MS : FALLBACK_TIMEOUT_MS;

    try {
      const response = await axios({
        method,
        url: `${baseUrl}${path}`,
        data: payload,
        headers: {
          ...headers,
          ...authHeader,
        },
        timeout,
      });
      preferredBaseUrl = baseUrl;
      return response;
    } catch (error) {
      if (error?.response) {
        throw error;
      }

      lastNetworkError = error;
    }
  }

  if (lastNetworkError) {
    const attemptedUrls = baseUrls.map(url => `${url}${path}`).join(', ');
    const wrappedError = new Error(
      `Unable to reach backend. Tried: ${attemptedUrls}. ${lastNetworkError?.message || ''}`.trim()
    );
    wrappedError.cause = lastNetworkError;
    throw wrappedError;
  }

  throw new Error('Unable to connect to backend server.');
};

export const postWithApiFallback = async (path, payload, options = {}) => {
  return requestWithApiFallback({ method: 'post', path, payload, ...options });
};

export const getWithApiFallback = async (path, options = {}) => {
  return requestWithApiFallback({ method: 'get', path, ...options });
};

export const putWithApiFallback = async (path, payload, options = {}) => {
  return requestWithApiFallback({ method: 'put', path, payload, ...options });
};

export const deleteWithApiFallback = async (path, options = {}) => {
  return requestWithApiFallback({ method: 'delete', path, ...options });
};
