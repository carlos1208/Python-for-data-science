package com.cronicasdealdrun.juego;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.AtomicFile;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicReference;

/** La app: una ventana a pantalla completa con el juego, que va entero dentro del APK. No sale nada a internet. */
public class Principal extends Activity {
  static final String DOMINIO = "appassets.androidplatform.net", CASA = "https://" + DOMINIO + "/", TAG = "Aldrun";

  private FrameLayout caja;
  private WebView web;
  private long ultimoAtras = -9999, ultimaCaida = -99999;
  private int caidas = 0;
  private final ExecutorService disco = Executors.newSingleThreadExecutor();
  private final AtomicReference<String> porGuardar = new AtomicReference<String>(), vuelta = new AtomicReference<String>();

  @Override protected void onCreate(Bundle estado) {
    super.onCreate(estado);
    Window v = getWindow();
    v.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    setVolumeControlStream(AudioManager.STREAM_MUSIC);
    caja = new FrameLayout(this);
    caja.setBackgroundColor(Color.rgb(11, 14, 26));
    setContentView(caja);
    if (Build.VERSION.SDK_INT >= 30) {
      v.setDecorFitsSystemWindows(false);
      // La muesca de la cámara y el teclado se dejan fuera; las barras están escondidas
      caja.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
        @Override public WindowInsets onApplyWindowInsets(View w, WindowInsets i) {
          Insets m = i.getInsets(WindowInsets.Type.displayCutout()), t = i.getInsets(WindowInsets.Type.ime());
          w.setPadding(m.left, m.top, m.right, Math.max(m.bottom, t.bottom));
          return WindowInsets.CONSUMED;
        }
      });
    }
    if (Build.VERSION.SDK_INT >= 33) {
      getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, new OnBackInvokedCallback() {
        @Override public void onBackInvoked() { atras(); }
      });
    }
    pantallaCompleta();
    if (estado == null) apuntaVuelta(getIntent());
    abreJuego();
  }

  // ---- La vuelta desde Google: se apunta y la recoge el juego, esté ya abierto o se acabe de abrir ----
  private boolean apuntaVuelta(Intent i) {
    Uri u = i == null ? null : i.getData();
    if (u == null || !getPackageName().equals(u.getScheme()) || !"entra".equals(u.getHost()) || u.toString().length() > 2000) return false;
    vuelta.set(u.toString());
    return true;
  }
  @Override protected void onNewIntent(Intent i) {
    super.onNewIntent(i);
    if (apuntaVuelta(i) && web != null) web.evaluateJavascript("window.vueltaGoogle && vueltaGoogle()", null);
  }

  private void abreJuego() {
    try {
      web = new WebView(this);
    } catch (Throwable e) { // móviles sin el navegador interno, o con él a medio actualizar
      Log.e(TAG, "sin WebView", e);
      TextView t = new TextView(this);
      t.setText("Falta «Android System WebView». Instálalo o actualízalo desde la tienda de aplicaciones y vuelve a abrir el juego.");
      t.setTextColor(Color.rgb(244, 231, 200));
      t.setTextSize(18);
      t.setGravity(Gravity.CENTER);
      t.setPadding(60, 60, 60, 60);
      caja.addView(t);
      return;
    }
    web.setBackgroundColor(Color.rgb(11, 14, 26));
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setVerticalScrollBarEnabled(false);
    web.setHorizontalScrollBarEnabled(false);
    web.setHapticFeedbackEnabled(false);
    web.setOnLongClickListener(new View.OnLongClickListener() { // sin menús de texto al dejar el dedo puesto, salvo donde se escribe
      @Override public boolean onLongClick(View v) { return ((WebView) v).getHitTestResult().getType() != WebView.HitTestResult.EDIT_TEXT_TYPE; }
    });
    WebSettings a = web.getSettings();
    a.setJavaScriptEnabled(true);
    a.setDomStorageEnabled(true);
    a.setMediaPlaybackRequiresUserGesture(false);
    a.setAllowFileAccess(false);
    a.setAllowContentAccess(false);
    a.setSupportZoom(false);
    a.setTextZoom(100); // la letra grande del sistema descuadraría las ventanas
    a.setGeolocationEnabled(false);
    if (Build.VERSION.SDK_INT >= 26) web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true);
    WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
    web.addJavascriptInterface(new Puente(), "Aldrun");
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onConsoleMessage(ConsoleMessage m) { Log.i(TAG, m.messageLevel() + " " + m.message() + " (" + m.sourceId() + ":" + m.lineNumber() + ")"); return true; }
    });
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return contesta(r); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return DOMINIO.equals(r.getUrl().getHost()) ? false : abreFuera(r.getUrl()); }
      @Override public void onPageFinished(WebView v, String u) { Log.i(TAG, "página abierta: " + u); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { revive(v, d.didCrash()); return true; }
    });
    caja.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    web.loadUrl(CASA + "index.html");
  }

  /** Si el móvil cierra el navegador interno por falta de memoria, se vuelve a abrir en vez de cerrarse la app. */
  private void revive(WebView v, boolean roto) {
    Log.w(TAG, "el navegador interno se ha cerrado" + (roto ? " por un fallo" : " por falta de memoria"));
    caja.removeView(v);
    v.destroy();
    web = null;
    long t = SystemClock.elapsedRealtime();
    caidas = t - ultimaCaida < 60000 ? caidas + 1 : 1;
    ultimaCaida = t;
    if (caidas > 3) { finish(); return; }
    Toast.makeText(this, "El móvil se ha quedado sin memoria. Vuelvo a abrir el juego.", Toast.LENGTH_LONG).show();
    abreJuego();
  }

  // ---- Lo que pide el juego sale de dentro del APK; lo demás no existe ----
  WebResourceResponse contesta(WebResourceRequest r) {
    Uri u = r.getUrl();
    String camino = u.getPath();
    Map<String, String> h = new HashMap<String, String>();
    h.put("Cache-Control", "no-cache");
    if (DOMINIO.equals(u.getHost()) && camino != null && !camino.contains("..")) {
      String f = camino.length() < 2 ? "index.html" : camino.substring(1);
      try {
        InputStream s = getAssets().open("juego/" + f);
        int codigo = 200;
        String razon = "OK", trozo = null;
        for (Map.Entry<String, String> e : r.getRequestHeaders().entrySet()) if ("range".equalsIgnoreCase(e.getKey())) trozo = e.getValue();
        if (trozo != null && trozo.startsWith("bytes=")) { // la música se pide a trozos: aquí se dice cuál es, y el navegador interno salta él solo hasta ese punto
          int total = s.available(), de = 0, a = total - 1;
          String[] p = trozo.substring(6).split("-");
          try { de = Integer.parseInt(p[0].trim()); if (p.length > 1) a = Math.min(a, Integer.parseInt(p[1].trim())); } catch (NumberFormatException e) { de = 0; }
          h.put("Accept-Ranges", "bytes");
          h.put("Content-Range", "bytes " + de + "-" + a + "/" + total);
          codigo = 206;
          razon = "Partial Content";
        }
        String t = tipo(f);
        return new WebResourceResponse(t, t.startsWith("text/") ? "utf-8" : null, codigo, razon, h, s);
      } catch (IOException e) {
        if (!f.equals("favicon.ico")) Log.w(TAG, "no está: " + f); // el navegador interno lo pide por su cuenta
      }
    }
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
  }

  static String tipo(String f) {
    String e = f.substring(f.lastIndexOf('.') + 1);
    switch (e) {
      case "html": return "text/html";
      case "js": return "text/javascript";
      case "css": return "text/css";
      case "webp": return "image/webp";
      case "png": return "image/png";
      case "woff2": return "font/woff2";
      case "mp3": return "audio/mpeg";
      case "mp4": return "video/mp4";
      default: return "application/octet-stream";
    }
  }

  private boolean abreFuera(Uri u) { // los enlaces de los créditos, en el navegador del móvil
    String s = u.getScheme();
    if ("https".equals(s) || "http".equals(s)) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { Log.w(TAG, "sin navegador"); }
    return true;
  }

  // ---- Atrás: primero cierra lo que haya abierto en el juego; fuera de ahí hay que pulsarlo dos veces ----
  private void atras() {
    if (web == null) { finish(); return; }
    final long t = SystemClock.elapsedRealtime(); // cuenta cuándo se pulsa, no cuándo responde el juego: en un móvil lento se pasaría el plazo
    web.evaluateJavascript("window.atrasApp ? atrasApp() : 0", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) {
        if ("1".equals(v)) return;
        if (t - ultimoAtras < 2500) { moveTaskToBack(true); ultimoAtras = -9999; return; }
        ultimoAtras = t;
        Toast.makeText(Principal.this, "Pulsa otra vez para salir", Toast.LENGTH_SHORT).show();
      }
    });
  }
  @Override public void onBackPressed() { atras(); } // hasta Android 12

  // ---- Pantalla completa, y el juego parado cuando no se ve ----
  private void pantallaCompleta() {
    Window v = getWindow();
    if (Build.VERSION.SDK_INT >= 30) {
      WindowInsetsController c = v.getInsetsController();
      if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); }
    } else {
      v.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
  }
  @Override public void onWindowFocusChanged(boolean si) { super.onWindowFocusChanged(si); if (si) pantallaCompleta(); }
  @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); pantallaCompleta(); }
  @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); pantallaCompleta(); }
  @Override protected void onDestroy() { if (web != null) { caja.removeView(web); web.destroy(); web = null; } disco.shutdown(); super.onDestroy(); }

  // ---- Lo que el juego puede pedirle al móvil (movil.js) ----
  class Puente {
    private AtomicFile fichero() { return new AtomicFile(new File(getFilesDir(), "partida.json")); }

    @JavascriptInterface public void guarda(String json) { // copia de la partida fuera del navegador interno, por si este pierde la suya
      if (json == null || json.length() > 8000000) return;
      if (porGuardar.getAndSet(json) != null) return; // ya hay una escritura en camino: se llevará esta
      disco.execute(new Runnable() {
        @Override public void run() {
          String s = porGuardar.getAndSet(null);
          if (s == null) return;
          AtomicFile f = fichero();
          FileOutputStream o = null;
          try { o = f.startWrite(); o.write(s.getBytes(StandardCharsets.UTF_8)); f.finishWrite(o); } catch (IOException e) { Log.w(TAG, "no se ha podido guardar la copia", e); if (o != null) f.failWrite(o); }
        }
      });
    }

    @JavascriptInterface public String lee() {
      String s = porGuardar.get();
      if (s != null) return s;
      try { return new String(fichero().readFully(), StandardCharsets.UTF_8); } catch (IOException e) { return null; }
    }

    @JavascriptInterface public boolean copia(final String t) {
      runOnUiThread(new Runnable() {
        @Override public void run() { ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Aldrún", t)); }
      });
      return true;
    }

    @JavascriptInterface public boolean comparte(final String t) {
      runOnUiThread(new Runnable() {
        @Override public void run() {
          try { startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t), null)); } catch (RuntimeException e) { Log.w(TAG, "no se puede compartir", e); }
        }
      });
      return true;
    }

    @JavascriptInterface public void google(final String u) { // abre la página de entrada en el navegador del móvil, en una pestaña encima del juego si el navegador sabe hacerlo
      final Uri d = Uri.parse(u);
      if (!"https".equals(d.getScheme())) return;
      runOnUiThread(new Runnable() {
        @Override public void run() {
          Bundle b = new Bundle();
          b.putBinder("android.support.customtabs.extra.SESSION", null);
          try { startActivity(new Intent(Intent.ACTION_VIEW, d).putExtras(b)); } catch (RuntimeException e) { Log.w(TAG, "sin navegador", e); Toast.makeText(Principal.this, "No hay navegador en este móvil", Toast.LENGTH_LONG).show(); }
        }
      });
    }

    @JavascriptInterface public String vuelta() { return vuelta.getAndSet(null); }

    @JavascriptInterface public String aparato() { return Build.MANUFACTURER + " " + Build.MODEL + ", Android " + Build.VERSION.RELEASE; }
  }
}
