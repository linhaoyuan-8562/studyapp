#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/../windows"
: "${SDK_ROOT:?Set SDK_ROOT to the build tool directory}"
ref="$SDK_ROOT/microsoft.netframework.referenceassemblies.net48/build/.NETFramework/v4.8"
web="$SDK_ROOT/microsoft.web.webview2"
mkdir -p build
cp "$web"/lib/net462/Microsoft.Web.WebView2.{Core,WinForms}.dll "$web"/runtimes/win-x64/native/WebView2Loader.dll build/
args=()
for name in mscorlib System System.Core System.Net.Http System.Windows.Forms System.Drawing System.Security System.Web.Extensions System.Xml; do args+=("/r:$ref/$name.dll"); done
"$SDK_ROOT/dot/dotnet" "$SDK_ROOT"/dot/sdk/8.0.408/Roslyn/bincore/csc.dll /noconfig /nostdlib /target:winexe /platform:x64 /out:build/Study.exe "${args[@]}" /r:build/Microsoft.Web.WebView2.Core.dll /r:build/Microsoft.Web.WebView2.WinForms.dll Main.cs
export NSISDIR="$SDK_ROOT/ns/usr/share/nsis"
"$SDK_ROOT/ns/usr/bin/makensis" -V2 install.nsi
