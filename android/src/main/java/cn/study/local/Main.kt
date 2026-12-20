package cn.study.local

import android.os.*
import android.webkit.*
import android.security.keystore.*
import android.util.Base64
import androidx.activity.ComponentActivity
import androidx.core.graphics.toColorInt
import androidx.activity.compose.*
import androidx.activity.result.contract.ActivityResultContracts.*
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.graphics.*
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.*
import androidx.compose.ui.viewinterop.AndroidView
import com.kyant.backdrop.backdrops.*
import com.kyant.backdrop.drawBackdrop
import com.kyant.backdrop.effects.*
import org.json.JSONObject
import java.io.*
import java.net.URL
import java.security.KeyStore
import javax.crypto.*
import javax.crypto.spec.GCMParameterSpec
import javax.net.ssl.HttpsURLConnection
import kotlin.concurrent.thread

private const val SITE="https://study.invalid/"
private const val ALIAS="study.ai.v1"

class Main: ComponentActivity() {
    private lateinit var web:WebView
    private var high by mutableStateOf(false)
    private var bg by mutableStateOf(Color(0xff101114))
    private var fg by mutableStateOf(Color.White)
    private var tint by mutableStateOf(Color.Cyan)
    private var title by mutableStateOf("学习")
    private var output=""
    private var fileId=0
    private val save=registerForActivityResult(CreateDocument("application/json")) { uri ->
        thread { respond(fileId) {
            requireNotNull(uri)
            contentResolver.openOutputStream(uri,"wt")!!.use { it.write(output.toByteArray()) }
            output=""
            "已导出"
        } }
    }
    private val open=registerForActivityResult(OpenDocument()) { uri ->
        thread { respond(fileId) { contentResolver.openInputStream(requireNotNull(uri))!!.limited(8000000) } }
    }
    private fun InputStream.limited(max:Int):String=use {
        val buf=ByteArray(8192)
        val out=ByteArrayOutputStream()
        while(true){
            val n=read(buf)
            if(n<0)break
            require(out.size()+n<=max)
            out.write(buf,0,n)
        }
        out.toString("UTF-8")
    }
    private fun js(script:String)=runOnUiThread { if(!isDestroyed)web.evaluateJavascript(script,null) }
    private fun respond(id:Int, action:()->String){
        try { val data=action(); js("reply($id,true,"+JSONObject.quote(data)+")") }
        catch(e:Exception){
            val msg=when(e){
                is java.net.SocketTimeoutException -> "请求超时"
                is HttpFailure -> "HTTP "+e.code
                is IOException -> "网络或文件读写失败"
                else -> "已取消、配置无效或文件超限"
            }
            js("reply($id,false,'$msg')")
        }
    }
    private class HttpFailure(val code:Int):Exception()
    private fun secret():SecretKey {
        val store=KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        return store.getKey(ALIAS,null) as? SecretKey ?: KeyGenerator.getInstance("AES","AndroidKeyStore").run {
            init(KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes("GCM").setEncryptionPaddings("NoPadding").build())
            generateKey()
        }
    }
    private val prefs by lazy { getSharedPreferences("vault",MODE_PRIVATE) }
    private fun configure(p:JSONObject):String{
        if(p.optString("key").isEmpty()){
            check(prefs.edit().clear().commit())
            return "已清除"
        }
        val base=p.getString("url")
        val url=URL(base)
        require(url.protocol=="https" && url.host.isNotBlank() && url.userInfo==null && url.query==null && url.ref==null)
        val cipher=Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE,secret())
        cipher.updateAAD(base.toByteArray())
        val bytes=cipher.iv+cipher.doFinal(p.getString("key").toByteArray())
        check(prefs.edit().putString("url",base).putString("value",Base64.encodeToString(bytes,Base64.NO_WRAP)).commit())
        return "已加密保存"
    }
    @Volatile private var call:HttpsURLConnection?=null
    private fun request(p:JSONObject):String {
        val base=p.getString("url")
        require(base==prefs.getString("url",null))
        val data=Base64.decode(prefs.getString("value",null),Base64.NO_WRAP)
        val cipher=Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE,secret(),GCMParameterSpec(128,data,0,12))
        cipher.updateAAD(base.toByteArray())
        val token=String(cipher.doFinal(data,12,data.size-12))
        val c=URL(base+"/chat/completions").openConnection() as HttpsURLConnection
        call=c
        try {
            c.instanceFollowRedirects=false
            c.connectTimeout=15000
            c.readTimeout=45000
            c.requestMethod="POST"
            c.doOutput=true
            c.setRequestProperty("Content-Type","application/json")
            c.setRequestProperty("Authorization","Bearer "+token)
            c.outputStream.use{ it.write(p.getString("body").toByteArray()) }
            if(c.responseCode !in 200..299)throw HttpFailure(c.responseCode)
            return c.inputStream.limited(1000000)
        } finally { c.disconnect(); if(call===c)call=null }
    }
    inner class Bridge {
        @JavascriptInterface fun send(raw:String){
            val p=JSONObject(raw)
            val id=p.getInt("id")
            when(p.getString("op")){
                "theme" -> runOnUiThread {
                    fun color(k:String)=Color(p.getString(k).toColorInt())
                    high=p.getBoolean("high") && Build.VERSION.SDK_INT>=33 && web.isHardwareAccelerated
                    title=p.getString("title")
                    bg=color("bg");fg=color("fg");tint=color("tint")
                    respond(id){ if(high)"high" else "soft" }
                }
                "export","import" -> runOnUiThread {
                    fileId=id
                    if(p.getString("op")=="export"){
                        output=p.getString("data")
                        save.launch("学习备份.json")
                    }else open.launch(arrayOf("*/*"))
                }
                else -> thread { respond(id) { when(p.getString("op")){
                    "configure" -> configure(p)
                    "request" -> request(p)
                    "cancel" -> {call?.disconnect();"已取消"}
                    "status" -> prefs.getString("url","")!!
                    else -> error("操作无效")
                } } }
            }
        }
    }
    override fun onCreate(state:Bundle?){
        super.onCreate(state)
        web=WebView(this).apply {
            settings.javaScriptEnabled=true
            settings.domStorageEnabled=true
            settings.allowFileAccess=false
            settings.allowContentAccess=false
            settings.javaScriptCanOpenWindowsAutomatically=false
            settings.setSupportMultipleWindows(false)
            addJavascriptInterface(Bridge(),"Study")
            webChromeClient=WebChromeClient()
            webViewClient=object:WebViewClient(){
                override fun shouldOverrideUrlLoading(view:WebView,r:WebResourceRequest)=true
                override fun shouldInterceptRequest(view:WebView,r:WebResourceRequest):WebResourceResponse{
                    val file=r.url.path.orEmpty().removePrefix("/")
                    if(r.url.toString()==SITE+file && ".." !in file){
                        val type=when(file.substringAfterLast('.')){
                            "js" -> "application/javascript"
                            "css" -> "text/css"
                            "html" -> "text/html"
                            "woff2" -> "font/woff2"
                            else -> "application/octet-stream"
                        }
                        try { return WebResourceResponse(type,if(type.startsWith("font"))null else "UTF-8",assets.open(file)) }
                        catch(_:IOException){}
                    }
                    return WebResourceResponse("text/plain","UTF-8",null)
                }
            }
            loadUrl(SITE+"index.html")
        }
        setContent {
            BackHandler { web.evaluateJavascript("window.backPage?.()") { if (it == "false") moveTaskToBack(true) } }
            Column(Modifier.fillMaxSize().background(bg).safeDrawingPadding()){
                Box(Modifier.fillMaxWidth().height(54.dp)){
                    val backdrop=rememberLayerBackdrop()
                    val brush=Brush.horizontalGradient(listOf(bg,tint.copy(alpha=.28f),bg,tint.copy(alpha=.42f),bg))
                    Box(Modifier.matchParentSize().then(if(high)Modifier.layerBackdrop(backdrop) else Modifier).background(brush))
                    val glass=if(high)Modifier.drawBackdrop(backdrop,{CircleShape},{
                        blur(5.dp.toPx());lens(12.dp.toPx(),16.dp.toPx())
                    },onDrawSurface={drawRect(bg.copy(alpha=.42f))}) else Modifier.background(bg.copy(alpha=.55f),CircleShape)
                    Row(Modifier.padding(horizontal=12.dp,vertical=4.dp).fillMaxSize().then(glass).border(1.dp,fg.copy(alpha=.16f),CircleShape).padding(horizontal=18.dp),verticalAlignment=Alignment.CenterVertically){
                        BasicText("学习   /   "+title,Modifier.weight(1f),style=TextStyle(color=fg,fontSize=16.sp))
                        BasicText("✦  AI 助手",Modifier.clickable { js("window.assistant?.()") }.padding(vertical=10.dp),style=TextStyle(color=fg,fontSize=15.sp))
                    }
                }
                AndroidView({web},Modifier.fillMaxSize())
            }
        }
    }
    override fun onDestroy(){ web.destroy(); super.onDestroy() }
}
