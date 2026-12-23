package com.foxythefox.foxrevival;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.Window;
import android.view.WindowManager;
import android.view.View;
import android.widget.FrameLayout;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.Locale;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

public class MainActivity extends Activity {
    private static final int PICK_DFO = 41;
    private static final int PICK_SHARE_FILE = 42;
    private static final int PICK_SHARE_DFO = 43;
    private static final int SAVE_DFO = 44;
    private byte[] pendingDfo;
    private static final long MAX_TOTAL = 20L * 1024L * 1024L;
    private WebView screen;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN, WindowManager.LayoutParams.FLAG_FULLSCREEN);
        screen = new WebView(this);
        screen.setBackgroundColor(0xFF101A2B);
        screen.getSettings().setJavaScriptEnabled(true);
        screen.getSettings().setDomStorageEnabled(true);
        screen.getSettings().setAllowFileAccess(false);
        screen.getSettings().setAllowContentAccess(false);
        screen.addJavascriptInterface(new DfoBridge(), "FoxRevival");
        screen.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                return !("dfo.local".equals(u.getHost()) && "https".equals(u.getScheme()));
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("dfo.local".equals(u.getHost()) && "https".equals(u.getScheme())) return serveDfo(u.getPath());
                return super.shouldInterceptRequest(view, request);
            }
        });
        screen.setWebChromeClient(new WebChromeClient());
        FrameLayout root = new FrameLayout(this);
        root.setFitsSystemWindows(false);
        FrameLayout.LayoutParams webParams = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT);
        root.addView(screen, webParams);
        // Keep the WebView above Android's navigation bar. This gives the
        // Windows Mobile softkey strip its own visible space at the bottom.
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            int bottomInset = insets.getSystemWindowInsetBottom();
            FrameLayout.LayoutParams params = (FrameLayout.LayoutParams) screen.getLayoutParams();
            if (params.bottomMargin != bottomInset) {
                params.bottomMargin = bottomInset;
                screen.setLayoutParams(params);
            }
            return insets;
        });
        setContentView(root);
        root.requestApplyInsets();
        screen.loadUrl("file:///android_asset/index.html");
    }

    private class DfoBridge {
        @JavascriptInterface public void openDfoPicker() { pickFile(PICK_DFO); }
        @JavascriptInterface public void createDfo(String json) {
            runOnUiThread(() -> {
                try {
                    JSONObject data = new JSONObject(json);
                    String id = data.optString("id");
                    String name = data.optString("name");
                    String version = data.optString("version", "1.0.0");
                    if (!validId(id) || name.trim().isEmpty()) throw new Exception("Invalid app name or ID.");
                    String html = data.optString("html", "");
                    String css = data.optString("css", "");
                    String js = data.optString("js", "");
                    if (html.length() + css.length() + js.length() > 500000) throw new Exception("App source is too large.");
                    JSONObject manifest = new JSONObject();
                    manifest.put("format", "DFO");
                    manifest.put("formatVersion", 1);
                    manifest.put("id", id);
                    manifest.put("name", name);
                    manifest.put("version", version);
                    manifest.put("entry", "app/index.html");
                    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                    try (ZipOutputStream zip = new ZipOutputStream(bytes)) {
                        MainActivity.this.addZipText(zip, "manifest.json", manifest.toString(2));
                        String page = "<!doctype html><html><head><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><link rel=\"stylesheet\" href=\"style.css\"></head><body>" + html + "<script src=\"app.js\"></script></body></html>";
                        MainActivity.this.addZipText(zip, "app/index.html", page);
                        MainActivity.this.addZipText(zip, "app/style.css", css);
                        MainActivity.this.addZipText(zip, "app/app.js", js);
                    }
                    pendingDfo = bytes.toByteArray();
                    Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    save.addCategory(Intent.CATEGORY_OPENABLE);
                    save.setType("application/zip");
                    save.putExtra(Intent.EXTRA_TITLE, id + ".dfo");
                    startActivityForResult(save, SAVE_DFO);
                } catch (Exception e) {
                    String msg = JSONObject.quote(e.getMessage() == null ? "Could not create DFO package." : e.getMessage());
                    screen.evaluateJavascript("window.onDfoError&&window.onDfoError(" + msg + ")", null);
                }
            });
        }

        @JavascriptInterface public void shareFile() { pickFile(PICK_SHARE_FILE); }
        @JavascriptInterface public void shareDfo() { pickFile(PICK_SHARE_DFO); }
        private void pickFile(int code) {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivityForResult(i, code);
            });
        }
        @JavascriptInterface public void downloadDfo(String value) {
            runOnUiThread(() -> {
                try {
                    Uri uri = Uri.parse(value);
                    if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null ||
                        uri.getLastPathSegment() == null || !uri.getLastPathSegment().toLowerCase(Locale.ROOT).endsWith(".dfo")) {
                        screen.evaluateJavascript("window.onDfoError&&window.onDfoError('Only direct HTTPS links ending in .dfo are accepted.')", null);
                        return;
                    }
                    DownloadManager.Request request = new DownloadManager.Request(uri);
                    request.setTitle("FoxRevival DFO download");
                    request.setDescription(uri.getLastPathSegment());
                    request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, uri.getLastPathSegment());
                    DownloadManager manager = (DownloadManager)getSystemService(DOWNLOAD_SERVICE);
                    manager.enqueue(request);
                    screen.evaluateJavascript("window.onDfoDownloadQueued&&window.onDfoDownloadQueued()", null);
                } catch (Exception e) {
                    screen.evaluateJavascript("window.onDfoError&&window.onDfoError('Could not start download.')", null);
                }
            });
        }
        @JavascriptInterface public String listDfo() {
            JSONArray a = new JSONArray();
            File root = new File(getFilesDir(), "dfo");
            File[] dirs = root.listFiles();
            if (dirs != null) for (File dir : dirs) {
                try {
                    JSONObject m = new JSONObject(readText(new File(dir, "manifest.json")));
                    JSONObject o = new JSONObject();
                    o.put("id", m.optString("id", dir.getName()));
                    o.put("name", m.optString("name", dir.getName()));
                    o.put("version", m.optString("version", "1.0"));
                    a.put(o);
                } catch (Exception ignored) { }
            }
            return a.toString();
        }
        @JavascriptInterface public void launchDfo(String id) {
            if (!validId(id)) return;
            runOnUiThread(() -> { screen.removeJavascriptInterface("FoxRevival"); screen.loadUrl("https://dfo.local/" + id + "/app/index.html"); });
        }
        @JavascriptInterface public void removeDfo(String id) {
            if (!validId(id)) return;
            runOnUiThread(() -> {
                deleteTree(new File(new File(getFilesDir(), "dfo"), id));
                screen.evaluateJavascript("window.onDfoRemoved&&window.onDfoRemoved()", null);
            });
        }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (resultCode != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        try {
            if (requestCode == SAVE_DFO) {
                if (pendingDfo == null) throw new Exception("No DFO package is ready.");
                try (java.io.OutputStream out = getContentResolver().openOutputStream(uri)) {
                    if (out == null) throw new Exception("Could not open destination.");
                    out.write(pendingDfo);
                }
                pendingDfo = null;
                String filename = uri.getLastPathSegment() == null ? "application.dfo" : uri.getLastPathSegment();
                screen.evaluateJavascript("window.onDfoCreated&&window.onDfoCreated(" + JSONObject.quote(filename) + ")", null);
            } else if (requestCode == PICK_DFO) {
                installDfo(uri);
                screen.evaluateJavascript("window.onDfoInstalled&&window.onDfoInstalled()", null);
            } else if (requestCode == PICK_SHARE_FILE || requestCode == PICK_SHARE_DFO) {
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType(requestCode == PICK_SHARE_DFO ? "application/octet-stream" : getContentResolver().getType(uri) == null ? "*/*" : getContentResolver().getType(uri));
                send.putExtra(Intent.EXTRA_STREAM, uri);
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(Intent.createChooser(send, "Share with"));
                screen.evaluateJavascript("window.onShareReady&&window.onShareReady()", null);
            }
        } catch (Exception e) {
            String msg = JSONObject.quote(e.getMessage() == null ? "Operation failed" : e.getMessage());
            screen.evaluateJavascript("window.onDfoError&&window.onDfoError(" + msg + ")", null);
        }
    }

    private void installDfo(Uri uri) throws Exception {
        File stagingRoot = new File(getFilesDir(), "dfo");
        if (!stagingRoot.exists()) stagingRoot.mkdirs();
        File temp = new File(stagingRoot, ".installing");
        deleteTree(temp); temp.mkdirs();
        long total = 0; int count = 0;
        try (InputStream raw = getContentResolver().openInputStream(uri);
             ZipInputStream zip = new ZipInputStream(raw)) {
            if (raw == null) throw new Exception("Cannot read selected file");
            ZipEntry entry;
            byte[] buffer = new byte[8192];
            while ((entry = zip.getNextEntry()) != null) {
                if (++count > 300) throw new Exception("Package contains too many files");
                String name = entry.getName().replace('\\', '/');
                if (name.startsWith("/") || name.contains("../") || name.equals("..") || name.contains(":"))
                    throw new Exception("Unsafe path in package");
                if (entry.isDirectory()) continue;
                File out = new File(temp, name);
                String root = temp.getCanonicalPath() + File.separator;
                if (!out.getCanonicalPath().startsWith(root)) throw new Exception("Unsafe package path");
                File parent = out.getParentFile(); if (parent != null) parent.mkdirs();
                try (FileOutputStream stream = new FileOutputStream(out)) {
                    int n; while ((n = zip.read(buffer)) != -1) {
                        total += n; if (total > MAX_TOTAL) throw new Exception("Package is larger than 20 MB");
                        stream.write(buffer, 0, n);
                    }
                }
            }
        }
        File mf = new File(temp, "manifest.json");
        if (!mf.isFile()) throw new Exception("manifest.json is missing");
        JSONObject m = new JSONObject(readText(mf));
        if (!"DFO".equals(m.optString("format")) || m.optInt("formatVersion") != 1)
            throw new Exception("Unsupported DFO format");
        String id = m.optString("id"), name = m.optString("name"), entry = m.optString("entry");
        if (!validId(id) || name.trim().isEmpty()) throw new Exception("Manifest needs a valid id and name");
        if (entry.startsWith("/") || entry.contains("..") || !entry.startsWith("app/"))
            throw new Exception("Invalid app entry path");
        File entryFile = new File(temp, entry);
        if (!entryFile.isFile()) throw new Exception("App entry file is missing");
        File dest = new File(stagingRoot, id);
        deleteTree(dest);
        if (!temp.renameTo(dest)) throw new Exception("Could not save the DFO package");
    }

    private void addZipText(ZipOutputStream zip, String path, String value) throws Exception {
        zip.putNextEntry(new ZipEntry(path));
        zip.write(value.getBytes("UTF-8"));
        zip.closeEntry();
    }
    private WebResourceResponse serveDfo(String path) {
        try {
            String[] parts = path == null ? new String[0] : path.split("/", 3);
            if (parts.length < 3 || !validId(parts[1])) return notFound();
            String relative = parts[2];
            if (relative.contains("..") || relative.startsWith("/") || relative.contains("\\"))
                return notFound();
            File base = new File(new File(getFilesDir(), "dfo"), parts[1]);
            File f = new File(base, relative);
            if (!f.getCanonicalPath().startsWith(base.getCanonicalPath() + File.separator) || !f.isFile())
                return notFound();
            String mime = "text/plain";
            String lower = f.getName().toLowerCase(Locale.ROOT);
            if (lower.endsWith(".html")) mime = "text/html";
            else if (lower.endsWith(".css")) mime = "text/css";
            else if (lower.endsWith(".js")) mime = "application/javascript";
            else if (lower.endsWith(".png")) mime = "image/png";
            else if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) mime = "image/jpeg";
            else if (lower.endsWith(".svg")) mime = "image/svg+xml";
            return new WebResourceResponse(mime, "UTF-8", new FileInputStream(f));
        } catch (Exception e) { return notFound(); }
    }
    private WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                new java.util.HashMap<String,String>(), new ByteArrayInputStream(new byte[0]));
    }
    private boolean validId(String id) { return id != null && id.matches("[a-zA-Z0-9._-]{1,80}") && !id.equals(".") && !id.equals(".."); }
    private String readText(File f) throws Exception {
        try (FileInputStream in = new FileInputStream(f); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] b = new byte[4096]; int n; while ((n = in.read(b)) != -1) out.write(b, 0, n);
            return out.toString("UTF-8");
        }
    }
    private void deleteTree(File f) {
        if (f.isDirectory()) { File[] children = f.listFiles(); if (children != null) for (File c : children) deleteTree(c); }
        if (f.exists()) f.delete();
    }
    @Override public void onBackPressed() {
        if (screen != null && screen.getUrl() != null && screen.getUrl().startsWith("https://dfo.local/")) { screen.addJavascriptInterface(new DfoBridge(), "FoxRevival"); screen.loadUrl("file:///android_asset/index.html"); } else if (screen != null && screen.canGoBack()) screen.goBack(); else super.onBackPressed();
    }
    @Override protected void onDestroy() {
        if (screen != null) { screen.destroy(); screen = null; }
        super.onDestroy();
    }
}