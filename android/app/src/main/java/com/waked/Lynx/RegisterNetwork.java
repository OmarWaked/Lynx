package com.waked.Lynx;

import android.Manifest;
import android.os.Build;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "RegisterNetwork",
    permissions = @Permission(alias = "lan", strings = {Manifest.permission.ACCESS_LOCAL_NETWORK})
)
public class RegisterNetwork extends Plugin {
    // Only an explicit connection to a local register needs this on Android 17+.
    @PluginMethod
    public void enable(PluginCall call) {
        if (Build.VERSION.SDK_INT < 37 || getPermissionState("lan") == PermissionState.GRANTED) {
            call.resolve();
        } else {
            requestPermissionForAlias("lan", call, "finished");
        }
    }

    @PermissionCallback
    private void finished(PluginCall call) {
        if (getPermissionState("lan") == PermissionState.GRANTED) {
            call.resolve();
        } else {
            call.reject("Allow local network access in Android settings to use a nearby register.");
        }
    }
}
