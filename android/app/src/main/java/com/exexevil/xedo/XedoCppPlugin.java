package com.exexevil.xedo;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "XedoCpp")
public class XedoCppPlugin extends Plugin {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void getStatus(PluginCall call) {
        if (!XedoCppBridge.isLoaded()) {
            JSObject fallback = new JSObject();
            fallback.put("available", false);
            fallback.put("nativeAndroid", true);
            call.resolve(fallback);
            return;
        }

        executor.execute(() -> {
            try {
                String json = XedoCppBridge.nativeGetStatus();
                call.resolve(new JSObject(json));
            } catch (Exception e) {
                call.reject("Failed to query C++20 native core", e);
            }
        });
    }

    @PluginMethod
    public void runSelfTest(PluginCall call) {
        if (!XedoCppBridge.isLoaded()) {
            call.reject("C++20 native library not loaded");
            return;
        }

        executor.execute(() -> {
            try {
                String json = XedoCppBridge.nativeRunSelfTest();
                call.resolve(new JSObject(json));
            } catch (Exception e) {
                call.reject("Failed to run C++20 self-test", e);
            }
        });
    }

    @PluginMethod
    public void renderWav(PluginCall call) {
        if (!XedoCppBridge.isLoaded()) {
            call.reject("C++20 native library not loaded");
            return;
        }

        boolean pureAudioMode = Boolean.TRUE.equals(call.getBoolean("pureAudioMode", true));
        double bassBoost = call.getDouble("bassBoost", 0.0);
        double trebleBoost = call.getDouble("trebleBoost", 0.0);
        double reverbMix = call.getDouble("reverbMix", 0.0);
        double stereoWidth = call.getDouble("stereoWidth", 0.5);
        double freqHz = call.getDouble("freqHz", 220.0);
        double durationSec = call.getDouble("durationSec", 2.2);

        double[] bands = new double[10];
        JSArray bandsArr = call.getArray("bands");
        if (bandsArr != null) {
            int count = Math.min(10, bandsArr.length());
            for (int i = 0; i < count; i++) {
                bands[i] = bandsArr.optDouble(i, 0.0);
            }
        }

        executor.execute(() -> {
            try {
                String json = XedoCppBridge.nativeRenderWavJson(
                    pureAudioMode,
                    bands,
                    bassBoost,
                    trebleBoost,
                    reverbMix,
                    stereoWidth,
                    freqHz,
                    durationSec
                );
                call.resolve(new JSObject(json));
            } catch (Exception e) {
                call.reject("Failed to render C++20 WAV", e);
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        executor.shutdownNow();
        super.handleOnDestroy();
    }
}
