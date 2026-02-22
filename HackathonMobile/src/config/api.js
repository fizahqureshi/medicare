import { NativeModules, Platform } from 'react-native';

const getPlatformServerHost = () => {
  const platformConstants = NativeModules?.PlatformConstants;
  const rawServerHost =
    platformConstants?.ServerHost || platformConstants?.serverHost || platformConstants?.serverIp;

  if (!rawServerHost || typeof rawServerHost !== 'string') {
    return null;
  }

  return rawServerHost.split(':')[0] || null;
};

const getMetroHost = () => {
  const scriptURL = NativeModules?.SourceCode?.scriptURL;
  if (!scriptURL || typeof scriptURL !== 'string') {
    return null;
  }

  const match = scriptURL.match(/https?:\/\/([^/:]+)(?::\d+)?/);
  return match?.[1] || null;
};

const getCandidateHosts = () => {
  const candidates = [];
  const platformServerHost = getPlatformServerHost();
  const metroHost = getMetroHost();

  if (platformServerHost) {
    candidates.push(platformServerHost);
  }

  if (metroHost) {
    candidates.push(metroHost);
  }

  if (Platform.OS === 'android') {
    candidates.push('10.0.2.2', '10.0.3.2', '127.0.0.1', 'localhost');
  } else {
    candidates.push('localhost', '127.0.0.1');
  }

  return [...new Set(candidates.filter(Boolean))];
};

export const getApiBaseUrls = () => {
  return getCandidateHosts().map(host => `http://${host}:5000`);
};

export const API_BASE_URL = getApiBaseUrls()[0];
