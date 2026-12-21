package app.plotline.reader;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.ViewGroup;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public final class ReaderActivity extends Activity {
    private static final String HOST="plotline.invalid";
    private static final int CAMERA=81,OPEN=82,SAVE=83;
    private WebView view;
    private PermissionRequest question;
    private ValueCallback<Uri[]> chooser;
    private TextToSpeech speech;
    private boolean ready;
    private String export;

    private void message(String text) {Toast.makeText(this,text,Toast.LENGTH_LONG).show();}
    private boolean local(Uri uri){
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && uri.getPort()==-1;
    }
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        speech=new TextToSpeech(this, status->{
            if(status==TextToSpeech.SUCCESS && speech!=null){
                speech.setLanguage(Locale.US);
                Set<android.speech.tts.Voice> voices=speech.getVoices();
                if(voices!=null)for(android.speech.tts.Voice v:voices){
                    if(!v.isNetworkConnectionRequired() && v.getLocale().getLanguage().equals("en")
                        && speech.setVoice(v)==TextToSpeech.SUCCESS) {ready=true;break;}
                }
            }
        });
        view=new WebView(this);
        android.widget.FrameLayout frame=new android.widget.FrameLayout(this);
        frame.addView(view,ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT);
        getWindow().getDecorView().setSystemUiVisibility(android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        setContentView(frame);
        frame.setOnApplyWindowInsetsListener((v,insets)->{
            v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        WebSettings settings=view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        view.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req){
                Uri uri=req.getUrl();
                String path=uri.getPath();
                if(local(uri) && path!=null && path.matches("/(index[.]html|assets/[a-zA-Z0-9_-]+[.](js|css))")){
                    String mime=path.endsWith(".js")?"application/javascript":path.endsWith(".css")?"text/css":"text/html";
                    try{return new WebResourceResponse(mime,"UTF-8",getAssets().open(path.substring(1)));}
                    catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not found",null,new ByteArrayInputStream(new byte[0]));
            }
        });
        view.setWebChromeClient(new WebChromeClient(){
            @Override public void onPermissionRequest(PermissionRequest request){
                if(question!=null || !local(request.getOrigin()) || !Arrays.asList(request.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)){
                    request.deny();return;
                }
                if(checkSelfPermission(android.Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED){
                    request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                } else {
                    question=request;
                    requestPermissions(new String[]{android.Manifest.permission.CAMERA},CAMERA);
                }
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest r){if(question==r)question=null;}
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> value,FileChooserParams params){
                if(chooser!=null)chooser.onReceiveValue(null);
                chooser=value;
                try{
                    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"),OPEN);
                }catch(Exception e){chooser=null;value.onReceiveValue(null);message("No image picker available.");}
                return true;
            }
        });
        view.addJavascriptInterface(new AudioControls(),"PlotAudio");
        view.loadUrl("https://"+HOST+"/index.html");
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] grants){
        if(code==CAMERA && question!=null){
            if(grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED)question.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            else question.deny();
            question=null;
        }
    }
    private final class AudioControls {
        @JavascriptInterface public void say(String text){runOnUiThread(()->{
            if(ready && speech!=null && text!=null && text.length()<500 && speech.speak(text,TextToSpeech.QUEUE_FLUSH,null,"curve")==TextToSpeech.SUCCESS)return;
            message("No offline English voice installed. Use the text summary or screen reader.");
        });}
        @JavascriptInterface public void silence(){runOnUiThread(()->{if(speech!=null)speech.stop();});}
        @JavascriptInterface public void save(String csv){runOnUiThread(()->{
            if(csv==null||csv.length()>4096||export!=null||!csv.startsWith("Across image line (%)")||!csv.substring(csv.indexOf('\n')+1).matches("[0-9.,\\n]+"))return;
            export=csv;
            try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("text/csv").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,"relative-curve.csv"),SAVE);}
            catch(Exception e){export=null;message("No file picker available.");}
        });}
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
        if(uri!=null&&!"content".equals(uri.getScheme()))uri=null;
        if(request==OPEN&&chooser!=null){chooser.onReceiveValue(uri==null?null:new Uri[]{uri});chooser=null;}
        if(request==SAVE&&export!=null){
            if(uri!=null){
                try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
                    out.write(export.getBytes(StandardCharsets.UTF_8));message("Saved. Import this CSV into a Plotline graph cue.");
                }catch(Exception e){message("File could not be saved. Try another destination.");}
            }
            export=null;
        }
    }
    @Override protected void onPause(){if(speech!=null)speech.stop();view.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume();view.onResume();}
    @Override protected void onDestroy(){
        if(speech!=null){speech.shutdown();speech=null;}
        if(chooser!=null)chooser.onReceiveValue(null);
        view.removeJavascriptInterface("PlotAudio");view.destroy();super.onDestroy();
    }
}
