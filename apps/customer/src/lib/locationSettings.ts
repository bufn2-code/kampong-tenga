import { registerPlugin } from "@capacitor/core";

type LocationSettingsPlugin = {
  isLocationEnabled(): Promise<{ enabled: boolean }>;
  openSettings(): Promise<void>;
};

const LocationSettings = registerPlugin<LocationSettingsPlugin>(
  "LocationSettings",
);

export async function isDeviceLocationEnabled(): Promise<boolean> {
  const result = await LocationSettings.isLocationEnabled();
  return result.enabled;
}

export async function openDeviceLocationSettings(): Promise<void> {
  await LocationSettings.openSettings();
}