using System;
using System.IO;
using System.Text;
using System.Drawing;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Collections.Generic;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

sealed class Study : Form {
    const string Page="https://study.invalid/index.html";
    static readonly string Data=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"StudyLocal");
    static readonly string Vault=Path.Combine(Data,"api.bin");
    readonly JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=18000000};
    readonly WebView2 view=new WebView2{Dock=DockStyle.Fill};
    CancellationTokenSource active;

    [STAThread]
    static void Main(){
        Application.EnableVisualStyles();
        Application.Run(new Study());
    }

    Study(){
        Text="学习";
        MinimumSize=new Size(380,420);
        Size=new Size(1260,860);
        StartPosition=FormStartPosition.CenterScreen;
        Controls.Add(view);
        Shown+=async delegate {
            try{
                Directory.CreateDirectory(Data);
                var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Data,"web"));
                await view.EnsureCoreWebView2Async(env);
                var core=view.CoreWebView2;
                core.Settings.AreDevToolsEnabled=false;
                core.Settings.AreDefaultContextMenusEnabled=false;
                core.Settings.IsPasswordAutosaveEnabled=false;
                core.Settings.IsGeneralAutofillEnabled=false;
                core.SetVirtualHostNameToFolderMapping("study.invalid", Path.Combine(Application.StartupPath,"shared"),CoreWebView2HostResourceAccessKind.Deny);
                core.NavigationStarting+=(s,e)=>e.Cancel=e.Uri!=Page;
                core.NewWindowRequested+=(s,e)=>e.Handled=true;
                core.WebMessageReceived+=Receive;
                core.Navigate(Page);
            } catch(Exception){
                MessageBox.Show("请检查 Microsoft Edge WebView2 运行时是否已安装。","学习");
                Close();
            }
        };
    }
    string[] Credentials(){
        if(!File.Exists(Vault))return new[]{"",""};
        return json.Deserialize<string[]>(Encoding.UTF8.GetString(ProtectedData.Unprotect(File.ReadAllBytes(Vault),null,DataProtectionScope.CurrentUser)));
    }
    async Task<string> Request(string url,string body){
        var auth=Credentials();
        if(auth[0]!=url||String.IsNullOrEmpty(auth[1]))return "请重新配置密钥";
        using(var token=new CancellationTokenSource(TimeSpan.FromSeconds(45)))
        using(var client=new HttpClient(new HttpClientHandler{AllowAutoRedirect=false})){
            active=token;
            try{
                client.MaxResponseContentBufferSize=1000000;
                client.DefaultRequestHeaders.Authorization=new AuthenticationHeaderValue("Bearer",auth[1]);
                using(var response=await client.PostAsync(url+"/chat/completions",new StringContent(body,Encoding.UTF8,"application/json"),token.Token)){
                    if(!response.IsSuccessStatusCode)throw new HttpRequestException("HTTP "+(int)response.StatusCode);
                    return await response.Content.ReadAsStringAsync();
                }
            } finally{if(active==token)active=null;}
        }
    }
    async void Receive(object sender,CoreWebView2WebMessageReceivedEventArgs e){
        if(e.Source!=Page)return;
        int id=0;
        string result="文件或服务访问失败";
        bool ok=false;
        try{
            var p=json.Deserialize<Dictionary<string,object>>(e.TryGetWebMessageAsString());
            id=(int)p["id"];
            string Get(string name)=>(string)p[name];
            switch(Get("op")){
                case "status":result=Credentials()[0];break;
                case "configure":
                    if(Get("key")==""){File.Delete(Vault);result="已清除";break;}
                    var u=new Uri(Get("url"));
                    if(u.Scheme!="https"||u.UserInfo!=""||u.Query!=""||u.Fragment!="")throw new InvalidDataException();
                    var data=Encoding.UTF8.GetBytes(json.Serialize(new[]{Get("url"),Get("key")}));
                    File.WriteAllBytes(Vault,ProtectedData.Protect(data,null,DataProtectionScope.CurrentUser));
                    result="已加密保存";break;
                case "request":result=await Request(Get("url"),Get("body"));break;
                case "cancel":active?.Cancel();result="已取消";break;
                case "export":
                    using(var d=new SaveFileDialog{FileName="学习备份.json",Filter="JSON|*.json"}){
                        if(d.ShowDialog(this)!=DialogResult.OK)throw new OperationCanceledException();
                        File.WriteAllText(d.FileName,Get("data"),new UTF8Encoding(false));
                        result="已导出";
                    }
                    break;
                case "import":
                    using(var d=new OpenFileDialog{Filter="JSON|*.json"}){
                        if(d.ShowDialog(this)!=DialogResult.OK)throw new OperationCanceledException();
                        if(new FileInfo(d.FileName).Length>8000000)throw new InvalidDataException();
                        result=File.ReadAllText(d.FileName);
                    }
                    break;
                default:throw new InvalidDataException();
            }
            ok=true;
        }catch(OperationCanceledException){result="超时或取消";}
        catch(HttpRequestException x){result=x.Message.StartsWith("HTTP ")?x.Message:"网络连接失败";}
        catch(Exception){}
        if(!IsDisposed)view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new object[]{id,ok,result}));
    }
}
