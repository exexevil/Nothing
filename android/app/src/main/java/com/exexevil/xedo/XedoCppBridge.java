package com.exexevil.xedo;

public final class XedoCppBridge {
    private static final boolean LOADED;

    static {
        boolean ok;
        try {
            System.loadLibrary("xedo_native");
            ok = true;
        } catch (UnsatisfiedLinkError e) {
            ok = false;
        }
        LOADED = ok;
    }

    private XedoCppBridge() {}

    public static boolean isLoaded() {
        return LOADED;
    }

    public static native String nativeGetStatus();

    public static native String nativeRunSelfTest();

    public static native String nativeRenderWavJson(
        boolean pureAudioMode,
        double[] bands,
        double bassBoost,
        double trebleBoost,
        double reverbMix,
        double stereoWidth,
        double freqHz,
        double durationSec
    );
}
