package com.threee.pressing;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Ouvre l'application web 3E Pressing dans une fenêtre plein écran. */
public class MainActivity extends Activity {
    // Adresse de l'appli. À changer pour https://3epressing.ursholding.com quand le domaine sera actif.
    static final String START_URL = "https://vendeurpro01.github.io/3EPRESSING/";
    static final String HOST = "vendeurpro01.github.io";
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.parseColor("#2B2A80"));
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                String host = u.getHost();
                if (("https".equals(u.getScheme())) && host != null
                        && (host.equals(HOST) || host.endsWith("ursholding.com"))) {
                    return false; // reste dans l'appli
                }
                // WhatsApp, téléphone, cartes, autres sites : ouverts par le téléphone
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                return true;
            }
        });
        setContentView(web);
        if (state != null) web.restoreState(state); else web.loadUrl(START_URL);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
