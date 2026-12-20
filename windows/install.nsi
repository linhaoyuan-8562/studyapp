Unicode True
Name "学习"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\StudyApp"
OutFile "..\releases\Study-Setup-x64.exe"
Page instfiles
Section
  SetOutPath "$INSTDIR"
  File "build\*.dll"
  File "build\Study.exe"
  SetOutPath "$INSTDIR\shared"
  File /r "..\shared\*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\学习.lnk" "$INSTDIR\Study.exe"
  CreateShortcut "$DESKTOP\学习.lnk" "$INSTDIR\Study.exe"
SectionEnd
Section "Uninstall"
  Delete "$SMPROGRAMS\学习.lnk"
  Delete "$DESKTOP\学习.lnk"
  Delete "$INSTDIR\Microsoft.Web.WebView2.Core.dll"
  Delete "$INSTDIR\Microsoft.Web.WebView2.WinForms.dll"
  Delete "$INSTDIR\WebView2Loader.dll"
  Delete "$INSTDIR\Uninstall.exe"
  Delete "$INSTDIR\Study.exe"
  RMDir /r "$INSTDIR\shared"
  RMDir "$INSTDIR"
SectionEnd
