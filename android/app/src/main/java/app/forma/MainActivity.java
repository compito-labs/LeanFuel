package app.forma;
import android.app.Activity;import android.content.*;import android.net.Uri;import android.os.*;import android.provider.MediaStore;import android.util.Base64;import android.webkit.*;import android.widget.Toast;import java.io.*;import androidx.core.content.FileProvider;
public class MainActivity extends Activity{
 static final String HOME="https://hmimi25.github.io/LeanFuel/";WebView w;
 @Override protected void onCreate(Bundle b){super.onCreate(b);w=new WebView(this);setContentView(w);WebSettings s=w.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setDatabaseEnabled(true);s.setMediaPlaybackRequiresUserGesture(false);s.setSupportMultipleWindows(false);
  w.setBackgroundColor(0xFF020604);w.addJavascriptInterface(new Bridge(),"Android");
  w.setWebViewClient(new WebViewClient(){@Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){Uri u=r.getUrl();if("hmimi25.github.io".equals(u.getHost()))return false;try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception e){}return true;}});
  w.setWebChromeClient(new WebChromeClient());
  if(b!=null)w.restoreState(b);else w.loadUrl(HOME);}
 @Override protected void onSaveInstanceState(Bundle o){super.onSaveInstanceState(o);w.saveState(o);}
 @Override public void onBackPressed(){if(w.canGoBack())w.goBack();else super.onBackPressed();}
 class Bridge{
  /* حفظ فعلي: الصور في معرض الصور (Pictures/FORMA) والملفات في التنزيلات، دون فتح قائمة المشاركة */
  @JavascriptInterface public void saveFile(String b64,String name,String mime){try{byte[] d=Base64.decode(b64,Base64.DEFAULT);
   if(Build.VERSION.SDK_INT>=29){boolean img=mime!=null&&mime.startsWith("image/");ContentValues v=new ContentValues();
    Uri col;
    if(img){col=MediaStore.Images.Media.EXTERNAL_CONTENT_URI;v.put(MediaStore.Images.Media.DISPLAY_NAME,name);v.put(MediaStore.Images.Media.MIME_TYPE,mime);v.put(MediaStore.Images.Media.RELATIVE_PATH,Environment.DIRECTORY_PICTURES+"/FORMA");}
    else{col=MediaStore.Downloads.EXTERNAL_CONTENT_URI;v.put(MediaStore.Downloads.DISPLAY_NAME,name);v.put(MediaStore.Downloads.MIME_TYPE,mime);}
    Uri u=getContentResolver().insert(col,v);if(u==null)throw new IOException("insert");
    OutputStream o=getContentResolver().openOutputStream(u);o.write(d);o.close();
    final String msg=img?"✓ تم الحفظ في معرض الصور (FORMA)":"✓ تم الحفظ في التنزيلات";
    runOnUiThread(()->Toast.makeText(MainActivity.this,msg,Toast.LENGTH_LONG).show());
   }else{shareBytes(d,name,mime);}
  }catch(Exception e){runOnUiThread(()->Toast.makeText(MainActivity.this,"تعذّر الحفظ",Toast.LENGTH_SHORT).show());}}
  /* مشاركة عبر قائمة التطبيقات */
  @JavascriptInterface public void shareFile(String b64,String name,String mime){try{shareBytes(Base64.decode(b64,Base64.DEFAULT),name,mime);}catch(Exception e){runOnUiThread(()->Toast.makeText(MainActivity.this,"تعذّرت المشاركة",Toast.LENGTH_SHORT).show());}}
  void shareBytes(byte[] d,String name,String mime)throws IOException{
   File f=new File(getCacheDir(),name);FileOutputStream o=new FileOutputStream(f);o.write(d);o.close();
   final Uri cu=FileProvider.getUriForFile(MainActivity.this,"app.forma.files",f);
   runOnUiThread(()->{Intent i=new Intent(Intent.ACTION_SEND);i.setType(mime);i.putExtra(Intent.EXTRA_STREAM,cu);i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);startActivity(Intent.createChooser(i,name));});
  }
 }
}
