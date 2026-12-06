package com.kampongtenga.customer;

import android.content.Context;
import android.content.Intent;
import android.location.LocationManager;
import android.provider.Settings;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "LocationSettings")
public class LocationSettingsPlugin extends Plugin {

    @PluginMethod
    public void isLocationEnabled(PluginCall call) {
        try {
            LocationManager manager =
                (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);

            boolean enabled;

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                enabled = manager != null && manager.isLocationEnabled();
            } else {
                enabled = manager != null &&
                    (manager.isProviderEnabled(LocationManager.GPS_PROVIDER) ||
                     manager.isProviderEnabled(LocationManager.NETWORK_PROVIDER));
            }

            JSObject result = new JSObject();
            result.put("enabled", enabled);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Tidak dapat memeriksa layanan lokasi perangkat.", error);
        }
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("Tidak dapat membuka Pengaturan Lokasi Android.", error);
        }
    }
}