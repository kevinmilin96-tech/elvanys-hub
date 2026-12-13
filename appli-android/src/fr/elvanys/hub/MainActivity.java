package fr.elvanys.hub;

import android.Manifest;
import android.app.Activity;
import android.app.DownloadManager;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.util.ArrayList;
import java.util.List;

/** Elvanys : le Hub de l'entreprise (d'où partent toutes les applis) dans une fenêtre plein écran, sans barre du navigateur.
 *  Adresse fixée à la construction (Config.ACCUEIL). Les adresses *.elvanys.fr restent dans l'appli, le reste s'ouvre dans le navigateur. */
public class MainActivity extends Activity {
  static final int DEMANDE_FICHIER = 41, DEMANDE_CAMERA = 42;
  String version() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return "?"; } }
  WebView web;
  boolean horsLigne = false;
  ValueCallback<Uri[]> choixFichier;
  Uri photoEnCours;
  PermissionRequest demandeCamera;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    web.setBackgroundColor(Color.WHITE);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100);
    s.setAllowFileAccess(false);
    s.setUserAgentString(s.getUserAgentString() + " ElvanysAppli/" + version());
    CookieManager cm = CookieManager.getInstance();
    cm.setAcceptCookie(true); cm.setAcceptThirdPartyCookies(web, true); // la connexion reste gardée d'une fois sur l'autre
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl(); String h = u.getHost(), p = u.getPath(), sch = u.getScheme();
        if (p != null && p.endsWith(".apk")) { ouvrirDehors(u); return true; }
        if (("https".equals(sch) || "http".equals(sch)) && h != null && (h.equals("elvanys.fr") || h.endsWith(".elvanys.fr"))) return false;
        ouvrirDehors(u); return true;
      }
      @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
        if (r.isForMainFrame()) { horsLigne = true; v.loadDataWithBaseURL(null, PAGE_RESEAU, "text/html", "utf-8", null); }
      }
      @Override public void onPageFinished(WebView v, String url) { cm.flush(); }
    });
    web.setWebChromeClient(new WebChromeClient() {
      // envoi de fichiers et de photos (Agorys, Pointys…)
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (choixFichier != null) choixFichier.onReceiveValue(null);
        choixFichier = cb;
        Intent selection = p.createIntent();
        List<Intent> autres = new ArrayList<>();
        boolean image = false;
        for (String t : p.getAcceptTypes()) if (t != null && t.startsWith("image")) image = true;
        if (image && Build.VERSION.SDK_INT >= 29) {
          try {
            ContentValues cv = new ContentValues(); cv.put(MediaStore.Images.Media.DISPLAY_NAME, "elvanys-" + System.currentTimeMillis() + ".jpg"); cv.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            photoEnCours = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
            Intent photo = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, photoEnCours);
            if (photo.resolveActivity(getPackageManager()) != null) autres.add(photo);
          } catch (Exception e) { photoEnCours = null; }
        }
        Intent ch = Intent.createChooser(selection, "Choisir un fichier");
        if (!autres.isEmpty()) ch.putExtra(Intent.EXTRA_INITIAL_INTENTS, autres.toArray(new Intent[0]));
        try { startActivityForResult(ch, DEMANDE_FICHIER); } catch (Exception e) { choixFichier = null; cb.onReceiveValue(null); return false; }
        return true;
      }
      // caméra pour scanner (Boost, Pointys) : on demande l'autorisation du téléphone une seule fois
      @Override public void onPermissionRequest(PermissionRequest r) {
        runOnUiThread(() -> {
          boolean veutCamera = false;
          for (String x : r.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x)) veutCamera = true;
          String o = r.getOrigin().getHost();
          if (o == null || !(o.equals("elvanys.fr") || o.endsWith(".elvanys.fr"))) { r.deny(); return; }
          if (veutCamera && Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            demandeCamera = r; requestPermissions(new String[]{Manifest.permission.CAMERA}, DEMANDE_CAMERA);
          } else r.grant(r.getResources().length > 0 ? filtrer(r.getResources()) : r.getResources());
        });
      }
    });
    web.addJavascriptInterface(new Pont(), "ElvanysAppli");
    web.setDownloadListener((url, agent, disp, type, taille) -> telecharger(url, agent, disp, type));
    setContentView(web, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    if (b != null) web.restoreState(b); else web.loadUrl(Config.ACCUEIL);
  }

  static String[] filtrer(String[] r) {
    List<String> l = new ArrayList<>();
    for (String x : r) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x) || PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x)) l.add(x);
    return l.toArray(new String[0]);
  }

  @Override public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
    if (code == DEMANDE_CAMERA && demandeCamera != null) {
      if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) demandeCamera.grant(filtrer(demandeCamera.getResources())); else demandeCamera.deny();
      demandeCamera = null;
    }
  }

  @Override protected void onActivityResult(int code, int res, Intent data) {
    if (code != DEMANDE_FICHIER || choixFichier == null) { super.onActivityResult(code, res, data); return; }
    Uri[] r = null;
    if (res == RESULT_OK) {
      if (data != null && (data.getData() != null || data.getClipData() != null)) {
        if (data.getClipData() != null) { int n = data.getClipData().getItemCount(); r = new Uri[n]; for (int i = 0; i < n; i++) r[i] = data.getClipData().getItemAt(i).getUri(); }
        else r = new Uri[]{data.getData()};
      } else if (photoEnCours != null) r = new Uri[]{photoEnCours};
    }
    if (r == null && photoEnCours != null) { try { getContentResolver().delete(photoEnCours, null, null); } catch (Exception e) { /* rien */ } }
    choixFichier.onReceiveValue(r); choixFichier = null; photoEnCours = null;
  }

  // téléchargement d'un PDF ou d'un fichier : le gestionnaire du téléphone le range dans « Téléchargements » (avec la connexion de l'appli)
  void telecharger(String url, String agent, String disp, String type) {
    if (url.startsWith("blob:") || url.startsWith("data:")) { Toast.makeText(this, "Ce téléchargement n'est pas possible dans l'appli. Ouvrez Elvanys dans Chrome.", Toast.LENGTH_LONG).show(); return; }
    try {
      DownloadManager.Request q = new DownloadManager.Request(Uri.parse(url));
      String nom = URLUtil.guessFileName(url, disp, type);
      q.setMimeType(type); q.addRequestHeader("User-Agent", agent);
      String ck = CookieManager.getInstance().getCookie(url); if (ck != null) q.addRequestHeader("Cookie", ck);
      q.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
      q.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, nom);
      ((DownloadManager) getSystemService(DOWNLOAD_SERVICE)).enqueue(q);
      Toast.makeText(this, "Téléchargement : " + nom, Toast.LENGTH_SHORT).show();
    } catch (Exception e) { ouvrirDehors(Uri.parse(url)); }
  }

  void ouvrirDehors(Uri u) { try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* rien */ } }

  @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
  @Override protected void onPause() { super.onPause(); web.onPause(); CookieManager.getInstance().flush(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }

  // bouton retour : la page d'avant ; sur l'accueil, l'appli passe en arrière-plan (sans se fermer)
  @Override public void onBackPressed() {
    if (!horsLigne && web.canGoBack()) { web.goBack(); return; }
    moveTaskToBack(true);
  }

  /** Ce que la page peut demander à l'appli : window.ElvanysAppli.version(), recharger(). */
  class Pont {
    @JavascriptInterface public String version() { return MainActivity.this.version(); }
    @JavascriptInterface public void recharger() { runOnUiThread(() -> { horsLigne = false; web.loadUrl(Config.ACCUEIL); }); }
    @JavascriptInterface public boolean enLigne() {
      ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
      NetworkInfo n = cm == null ? null : cm.getActiveNetworkInfo(); return n != null && n.isConnected();
    }
  }

  static final String PAGE_RESEAU = "<!doctype html><html lang='fr'><meta name='viewport' content='width=device-width,initial-scale=1'>"
    + "<body style='margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f2f6fb;color:#1d1b3a;font:18px sans-serif;text-align:center;padding:24px'>"
    + "<div><div style='font-size:56px'>📡</div><h2 style='color:#0e70b5'>Pas de réseau</h2><p>Elvanys a besoin d'internet. Vérifiez le wifi ou les données mobiles, puis réessayez.</p>"
    + "<button onclick='ElvanysAppli.recharger()' style='margin-top:12px;padding:14px 26px;border:none;border-radius:14px;background:#0e70b5;color:#fff;font:bold 18px sans-serif'>Réessayer</button></div></body></html>";
}
