package com.aaisaheb.medical;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient.FileChooserParams;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.ServiceWorkerController;
import android.webkit.WebResourceRequest;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.net.Uri;
import android.content.ClipData;

public class MainActivity extends Activity {
    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private static final int FILE_CHOOSER_REQUEST_CODE = 1001;
    private static final String APP_URL = "https://yogeshsagar813-lang.github.io/aaisaheb-medical/";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setSupportMultipleWindows(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);

        if (android.os.Build.VERSION.SDK_INT >= 24) {
            ServiceWorkerController.getInstance().getServiceWorkerWebSettings().setAllowContentAccess(true);
        }

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;

                try {
                    Intent fileIntent = params.createIntent();
                    launchFilePicker(fileIntent);
                    return true;
                } catch (Exception firstError) {
                    // Some Android file providers do not handle the WebView-created intent.
                    // Fall back to the system document picker instead of silently failing.
                    try {
                        Intent fallback = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                        fallback.addCategory(Intent.CATEGORY_OPENABLE);
                        String[] types = params.getAcceptTypes();
                        String mime = "*/*";
                        if (types != null) {
                            for (String type : types) {
                                if (type != null && !type.trim().isEmpty()) {
                                    mime = type.trim();
                                    break;
                                }
                            }
                        }
                        fallback.setType(mime);
                        if (types != null && types.length > 1) fallback.putExtra(Intent.EXTRA_MIME_TYPES, types);
                        launchFilePicker(fallback);
                        return true;
                    } catch (Exception fallbackError) {
                        ValueCallback<Uri[]> pending = filePathCallback;
                        filePathCallback = null;
                        if (pending != null) pending.onReceiveValue(null);
                        return false;
                    }
                }
            }
        });

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String host = uri.getHost();
                if (host != null && (host.equals("yogeshsagar813-lang.github.io") || host.endsWith("googleapis.com") || host.endsWith("gstatic.com"))) {
                    return false;
                }
                if ("https".equals(uri.getScheme())) {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    return true;
                }
                return true;
            }
        });
        webView.loadUrl(APP_URL);
    }

    private void launchFilePicker(Intent intent) throws ActivityNotFoundException {
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        Intent chooser = Intent.createChooser(intent, "बिलाचा फोटो किंवा PDF निवडा");
        startActivityForResult(chooser, FILE_CHOOSER_REQUEST_CODE);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != FILE_CHOOSER_REQUEST_CODE || filePathCallback == null) return;

        Uri[] results = null;
        if (resultCode == Activity.RESULT_OK && data != null) {
            results = FileChooserParams.parseResult(resultCode, data);
            if ((results == null || results.length == 0) && data.getClipData() != null) {
                ClipData clip = data.getClipData();
                results = new Uri[clip.getItemCount()];
                for (int i = 0; i < clip.getItemCount(); i++) results[i] = clip.getItemAt(i).getUri();
            }
            if ((results == null || results.length == 0) && data.getData() != null) {
                results = new Uri[] { data.getData() };
            }
        }

        ValueCallback<Uri[]> callback = filePathCallback;
        filePathCallback = null;
        callback.onReceiveValue(results);
    }

    @Override
    protected void onDestroy() {
        if (filePathCallback != null) {
            filePathCallback.onReceiveValue(null);
            filePathCallback = null;
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }
}
