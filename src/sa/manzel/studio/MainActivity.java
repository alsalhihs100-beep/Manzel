package sa.manzel.studio;

import android.app.Activity;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;

public final class MainActivity extends Activity {
    private WebView web;
    private ValueCallback<Uri[]> pending;
    private static final String ROOT = "https://appassets.androidplatform.net/";
    private static final int PHOTO = 27;

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if(!focused)return;
        if(Build.VERSION.SDK_INT >= 30){
            WindowInsetsController c=getWindow().getInsetsController();
            if(c!=null){
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        }else{
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
                View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN |
                View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xffffffff);
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars() |
                    WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left,i.top,i.right,i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1,-1));
        setContentView(root);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                String url = r.getUrl().toString();
                if (url.startsWith(ROOT)) {
                    String name = url.substring(ROOT.length());
                    if(name.matches("[a-zA-Z0-9_-]+[.](js|css|html|webp|svg)")) {
                        String type = name.endsWith(".js") ? "application/javascript" :
                          name.endsWith(".html") ? "text/html" : name.endsWith(".css") ?
                          "text/css" : name.endsWith(".svg") ? "image/svg+xml" : "image/webp";
                        try {return new WebResourceResponse(type, type.startsWith("image") ? null : "UTF-8",getAssets().open(name));}
                        catch(IOException ignored){}
                    }
                }
                return new WebResourceResponse("text/plain","UTF-8",null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                complete(null);
                pending=cb;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("image/*").putExtra(Intent.EXTRA_LOCAL_ONLY,true);
                try {startActivityForResult(intent,PHOTO);}
                catch(ActivityNotFoundException e){complete(null);Toast.makeText(MainActivity.this,"تعذّر فتح الصور",Toast.LENGTH_LONG).show();}
                return true;
            }
        });
        web.loadUrl(ROOT+"index.html");
    }
    private void complete(Uri[] value){
        if(pending!=null){ValueCallback<Uri[]> cb=pending;pending=null;cb.onReceiveValue(value);}
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request!=PHOTO)return;
        Uri u=result==RESULT_OK && data!=null ? data.getData():null;
        try{
            if(u!=null && "content".equals(u.getScheme())){
                String mime=getContentResolver().getType(u);
                if(mime!=null && mime.startsWith("image/")){complete(new Uri[]{u});return;}
            }
        }catch(SecurityException ignored){}
        complete(null);
    }
    @Override public void onBackPressed(){
        web.evaluateJavascript("window.backManzel && backManzel()", s->{
            if(!"true".equals(s)) finish();
        });
    }
    @Override protected void onDestroy(){complete(null);web.destroy();super.onDestroy();}
}
