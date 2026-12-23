package com.foxythefox.foxrevival;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.Window;
import android.view.WindowManager;

public class MainActivity extends Activity {
    private WebView screen;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN,
                WindowManager.LayoutParams.FLAG_FULLSCREEN);
        screen = new WebView(this);
        screen.setBackgroundColor(0xFF101A2B);
        screen.getSettings().setJavaScriptEnabled(true);
        screen.getSettings().setDomStorageEnabled(true);
        screen.setWebViewClient(new WebViewClient());
        screen.setWebChromeClient(new WebChromeClient());
        setContentView(screen);
        screen.loadUrl("file:///android_asset/index.html");
    }

    @Override public void onBackPressed() {
        if (screen != null && screen.canGoBack()) screen.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (screen != null) { screen.destroy(); screen = null; }
        super.onDestroy();
    }
}
