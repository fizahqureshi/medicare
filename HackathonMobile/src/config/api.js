import { NativeModules, Platform } from 'react-native';

const MANUAL_API_BASE_URL = '';
const MANUAL_API_HOSTS = ['localhost', '192.168.0.39'];
const API_PORT = '5000';
const ANDROID_USB_REVERSE_BASE_URL = `http://127.0.0.1:${API_PORT}`;

const isLoopbackHost = host => host === 'localhost' || host === '127.0.0.1';

const expandAndroidHost = host => {
  if (Platform.OS !== 'android' || !isLoopbackHost(host)) {
    return [host];
  }

  return ['10.0.2.2', '10.0.3.2', host];
};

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
  const deferredLoopbackHosts = [];
  const platformServerHost = getPlatformServerHost();
  const metroHost = getMetroHost();
  const appendHost = (host, { deferLoopback = false } = {}) => {
    if (!host) {
      return;
    }

    if (deferLoopback && isLoopbackHost(host)) {
      deferredLoopbackHosts.push(...expandAndroidHost(host));
      return;
    }

    if (isLoopbackHost(host)) {
      candidates.push(...expandAndroidHost(host));
      return;
    }

    candidates.push(host);
  };

  MANUAL_API_HOSTS.forEach(host => appendHost(host, { deferLoopback: true }));

  if (platformServerHost) {
    appendHost(platformServerHost, { deferLoopback: true });
  }

  if (metroHost) {
    appendHost(metroHost, { deferLoopback: true });
  }

  if (deferredLoopbackHosts.length) {
    candidates.push(...deferredLoopbackHosts);
  }

  if (Platform.OS === 'android') {
    candidates.push('10.0.2.2', '10.0.3.2', 'localhost', '127.0.0.1');
  } else {
    candidates.push('localhost', '127.0.0.1');
  }

  return [...new Set(candidates.filter(Boolean))];
};

export const getApiBaseUrls = () => {
  if (MANUAL_API_BASE_URL) {
    return [MANUAL_API_BASE_URL];
  }

  const discoveredBaseUrls = getCandidateHosts().map(host => `http://${host}:${API_PORT}`);

  if (Platform.OS !== 'android') {
    return discoveredBaseUrls;
  }

  return [
    ANDROID_USB_REVERSE_BASE_URL,
    ...discoveredBaseUrls.filter(baseUrl => baseUrl !== ANDROID_USB_REVERSE_BASE_URL),
  ];
};

export const API_BASE_URL = getApiBaseUrls()[0];
