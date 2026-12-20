#!/usr/bin/env bash
# Linux x86-64. Download pinned build tools outside of the checkout.
set -eu
: "${SDK_ROOT:?Set SDK_ROOT to an empty, private directory}"
mkdir -p "$SDK_ROOT/dot"
cd "$SDK_ROOT"
curl -fsSLO https://builds.dotnet.microsoft.com/dotnet/Sdk/8.0.408/dotnet-sdk-8.0.408-linux-x64.tar.gz
tar xf dotnet-sdk-8.0.408-linux-x64.tar.gz -C dot
for deb in nsis-common_3.11-1_all.deb nsis_3.11-1_amd64.deb; do
  curl -fsSLO "https://deb.debian.org/debian/pool/main/n/nsis/$deb"
  dpkg-deb -x "$deb" ns
done
for package in microsoft.netframework.referenceassemblies.net48/1.0.3 microsoft.web.webview2/1.0.2903.40; do
  name="${package%/*}"
  version="${package#*/}"
  curl -fsSL "https://api.nuget.org/v3-flatcontainer/$package/$name.$version.nupkg" -o "$name.zip"
  unzip -oq "$name.zip" -d "$name"
done
