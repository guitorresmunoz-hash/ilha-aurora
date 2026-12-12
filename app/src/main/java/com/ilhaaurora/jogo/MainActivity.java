package com.ilhaaurora.jogo;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.net.wifi.WifiManager;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Tela única: mostra o jogo (HTML/JavaScript em assets/www) em tela cheia. */
public class MainActivity extends Activity {

    private WebView web;
    private final ServidorLan servidor = new ServidorLan();
    private WifiManager.MulticastLock travaMulticast;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // guarda o rank e o histórico no aparelho
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Ponte(), "Android");
        web.loadUrl("file:///android_asset/www/index.html");
        setContentView(web);
        telaCheia();
    }

    private void telaCheia() {
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) telaCheia();
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.evaluateJavascript("window.pausarAndroid && window.pausarAndroid()", null);
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        servidor.parar();
        travarMulticast(false);
        super.onDestroy();
    }

    /** Necessário em muitos celulares para receber o anúncio das salas (UDP broadcast). */
    private synchronized void travarMulticast(boolean ligar) {
        try {
            if (ligar) {
                if (travaMulticast == null) {
                    WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                    if (wm == null) return;
                    travaMulticast = wm.createMulticastLock("ilha-aurora");
                    travaMulticast.setReferenceCounted(false);
                }
                travaMulticast.acquire();
            } else if (travaMulticast != null && travaMulticast.isHeld()) {
                travaMulticast.release();
            }
        } catch (Exception ignorado) { }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        // Pergunta ao jogo se ele trata o "voltar" (pausar, voltar ao menu...). Se não, fecha o app.
        web.evaluateJavascript("window.voltarAndroid ? window.voltarAndroid() : false", valor -> {
            if (!"true".equals(valor)) finish();
        });
    }

    /** Funções que o JavaScript do jogo pode chamar. */
    private class Ponte {
        @JavascriptInterface
        public void compartilhar(String texto) {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_TEXT, texto);
            startActivity(Intent.createChooser(i, "Compartilhar"));
        }

        /** Abre uma sala na rede local. Devolve "ip:porta" ou "" se não conseguir. */
        @JavascriptInterface
        public String criarSala(String nome) {
            try {
                int porta = servidor.iniciar(nome);
                travarMulticast(true);
                return ServidorLan.ipLocal() + ":" + porta;
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void fecharSala() {
            servidor.parar();
            travarMulticast(false);
        }

        @JavascriptInterface
        public String ipLocal() {
            return ServidorLan.ipLocal();
        }

        /** Procura salas por 2,5 s e entrega a lista em window.salasEncontradas(lista). */
        @JavascriptInterface
        public void buscarSalas() {
            new Thread(() -> {
                travarMulticast(true);
                final String json = ServidorLan.buscar(2500);
                if (!servidor.isAtivo()) travarMulticast(false);
                runOnUiThread(() -> web.evaluateJavascript("window.salasEncontradas && window.salasEncontradas(" + json + ")", null));
            }).start();
        }
    }
}
