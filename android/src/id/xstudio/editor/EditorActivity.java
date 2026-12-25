package id.xstudio.editor;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.Toast;
import android.widget.Button;
import android.widget.FrameLayout;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

public final class EditorActivity extends Activity {
    private static final String HOME = "https://appassets.androidplatform.net/editor/";
    private static final int OPEN = 11, SAVE = 12;
    private final ExecutorService io = Executors.newFixedThreadPool(2);
    private WebView view;
    private RobloxVault vault;
    private String pendingData;
    private int documentRequest;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        vault = new RobloxVault(this);
        view = new WebView(this);
        view.setBackgroundColor(Color.rgb(23,24,31));
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            // WebView paints its surface edge-to-edge even when it has padding.
            // Resize the actual surface inside the system bars and keyboard.
            FrameLayout frame = new FrameLayout(this);
            frame.setBackgroundColor(Color.rgb(23,24,31));
            frame.addView(view, FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT);
            frame.setOnApplyWindowInsetsListener((v,insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(bars.left,bars.top,bars.right,bars.bottom);
                return WindowInsets.CONSUMED;
            });
            setContentView(frame);
            frame.requestApplyInsets();
        } else {
            setContentView(view);
        }
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        view.setWebChromeClient(new WebChromeClient());
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean onRenderProcessGone(WebView web, RenderProcessGoneDetail detail) {
                // Never reuse a killed renderer or automatically retry a failing scene.
                if (web == view) {
                    view = null;
                    Button reopen = new Button(EditorActivity.this);
                    reopen.setText("Editor terhenti. Ketuk untuk membuka kembali proyek tersimpan.");
                    reopen.setOnClickListener(button -> recreate());
                    setContentView(reopen);
                }
                web.destroy();
                return true;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView web, WebResourceRequest req) {
                if (req.isForMainFrame() && req.hasGesture()) external(req.getUrl().toString());
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView web, WebResourceRequest req) {
                // Only bundled content can execute in the privileged WebView.
                if (req.isForMainFrame() && HOME.equals(req.getUrl().toString())) {
                    try {
                        String csp = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; worker-src blob:; "
                                + "font-src data:; img-src data:; base-uri 'none'; form-action 'none'; frame-src 'none'";
                        return new WebResourceResponse("text/html", "UTF-8", 200, "OK",
                                Collections.singletonMap("Content-Security-Policy", csp),
                                getAssets().open("index.html"));
                    } catch (IOException ignored) {}
                }
                return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",null,null);
            }
        });
        view.addJavascriptInterface(new Bridge(), "XstudioAndroid");
        view.loadUrl(HOME);
    }

    private void external(String url) {
        if (!url.matches("https://(www[.]roblox[.]com/games/[0-9]+|create[.]roblox[.]com/dashboard/creations)")) return;
        runOnUiThread(() -> {
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
            catch (RuntimeException e) { Toast.makeText(this,"Browser tidak tersedia.",Toast.LENGTH_SHORT).show(); }
        });
    }

    private void respond(int id, String value, String error) {
        runOnUiThread(() -> {
            if (view == null || isFinishing()) return;
            view.evaluateJavascript("window.xstudioReply(" + id + "," + JSONObject.quote(value)
                    + "," + JSONObject.quote(error) + ")", null);
        });
    }

    public final class Bridge {
        @JavascriptInterface public void browse(String url) { external(url); }
        @JavascriptInterface public void request(int id, String action, String json) {
            if (json.length() > 6000000) { respond(id,"","Data terlalu besar."); return; }
            try {
                JSONObject body = new JSONObject(json);
                if ("save".equals(action) || "open".equals(action)) {
                    runOnUiThread(() -> chooseFile(id,action,body));
                } else {
                    io.execute(() -> {
                        try {
                            if ("forget".equals(action)) vault.forget();
                            if ("vault".equals(action) || "forget".equals(action)) {
                                respond(id,new JSONObject().put("saved",vault.exists()).toString(),"");
                                return;
                            }
                            boolean publish = "publish".equals(action) || "status".equals(action);
                            if (publish && body.optBoolean("useSaved")) body.put("key",vault.read());
                            JSONObject reply = Network.send(action,body);
                            if ("status".equals(action) && reply.optBoolean("done") && body.optBoolean("remember")) {
                                try { vault.save(body.getString("key")); reply.put("saved",true); }
                                catch(Exception ex) { reply.put("saved",false); }
                            }
                            respond(id,reply.toString(),"");
                        }
                        catch (Network.UserError e) { respond(id,"",e.getMessage()); }
                        catch (Exception e) { respond(id,"","Koneksi gagal. Periksa jaringan dan tujuan."); }
                    });
                }
            } catch (Exception e) { respond(id,"","Permintaan tidak valid."); }
        }
    }

    private void chooseFile(int id, String action, JSONObject body) {
        if (documentRequest != 0) { respond(id,"","Pilihan file masih terbuka."); return; }
        boolean save = "save".equals(action);
        Intent intent = new Intent(save ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(save ? "application/octet-stream" : "*/*");
        documentRequest = id;
        if (save) {
            String name = body.optString("name").replace('/','-').replace((char)92,'-');
            intent.putExtra(Intent.EXTRA_TITLE,name);
            pendingData = body.optString("data");
        }
        try { startActivityForResult(intent,save ? SAVE : OPEN); }
        catch (RuntimeException e) {
            documentRequest = 0;
            pendingData = null;
            respond(id,"","Pemilih file tidak tersedia.");
        }
    }

    @Override protected void onActivityResult(int type, int result, Intent data) {
        super.onActivityResult(type,result,data);
        if ((type != SAVE && type != OPEN) || documentRequest == 0) return;
        int id = documentRequest;
        documentRequest = 0;
        String content = pendingData;
        pendingData = null;
        Uri uri = data == null ? null : data.getData();
        if (result != RESULT_OK || uri == null || !"content".equals(uri.getScheme())) {
            respond(id,"null","");
            return;
        }
        io.execute(() -> {
            try {
                if (type == SAVE) {
                    try (OutputStream out = getContentResolver().openOutputStream(uri,"wt")) {
                        out.write(content.getBytes(StandardCharsets.UTF_8));
                    }
                    respond(id,"true","");
                } else {
                    try (InputStream in = getContentResolver().openInputStream(uri)) {
                        String file = Network.read(in,4000000);
                        respond(id,JSONObject.quote(file),"");
                    }
                }
            } catch (Exception e) { respond(id,"","File tidak dapat dibaca atau disimpan."); }
        });
    }

    @Override public void onBackPressed() {
        if (view == null) { finish(); return; }
        view.evaluateJavascript("window.xstudioBack && window.xstudioBack()", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }
    @Override protected void onPause() { if (view != null) view.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (view != null) view.onResume(); }
    @Override protected void onDestroy() {
        io.shutdownNow();
        if (view != null) {
            view.removeJavascriptInterface("XstudioAndroid");
            view.destroy();
            view = null;
        }
        super.onDestroy();
    }
}
