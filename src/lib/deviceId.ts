const DEVICE_ID_STORAGE_KEY = 'pokemon-device-id:v1';

let cachedDeviceId: string | null = null;

export function getDeviceId(): string {
  if (cachedDeviceId) {
    return cachedDeviceId;
  }

  const existingDeviceId = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);

  if (existingDeviceId) {
    cachedDeviceId = existingDeviceId;
    return existingDeviceId;
  }

  const nextDeviceId = globalThis.crypto.randomUUID();
  window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, nextDeviceId);
  cachedDeviceId = nextDeviceId;

  return nextDeviceId;
}
