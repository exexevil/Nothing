package com.exexevil.xedo;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(XedoCppPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
