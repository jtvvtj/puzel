; El instalador de Puzel para Windows: solo para la persona que lo abre, sin administrador. Lo arma instalador/armar.mts.
Unicode true
ManifestDPIAware true
SetCompressor /SOLID lzma
!include MUI2.nsh
!include FileFunc.nsh
Name "Puzel"
OutFile "${SALE}"
InstallDir "$LOCALAPPDATA\Programs\Puzel"
InstallDirRegKey HKCU "Software\Puzel" "carpeta"
RequestExecutionLevel user
BrandingText "Puzel ${VERSION}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "Puzel"
VIAddVersionKey "FileDescription" "Instalador de Puzel"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Licencia MIT"
!define MUI_ICON "${ICONO}"
!define MUI_UNICON "${ICONO}"
!define MUI_ABORTWARNING
!define MUI_INSTFILESPAGE_COLORS "EDEEEF 121314"
!define MUI_WELCOMEPAGE_TITLE "Instalar Puzel"
!define MUI_WELCOMEPAGE_TEXT "Con Puzel creas una app sin saber programar, o partes de una que ya existe.$\r$\n$\r$\nTodo corre en tu computador y no necesitas una cuenta.$\r$\n$\r$\nAprieta Instalar para seguir."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_TITLE "Puzel quedó instalado"
!define MUI_FINISHPAGE_TEXT "La primera vez deja todo listo y te pregunta qué IA quieres usar."
!define MUI_FINISHPAGE_RUN "$INSTDIR\Puzel.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Abrir Puzel"
!insertmacro MUI_PAGE_FINISH
!define MUI_UNCONFIRMPAGE_TEXT_TOP "Se quita el programa. Tus apps no se borran: quedan en la carpeta Puzel."
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"
!define DES "Software\Microsoft\Windows\CurrentVersion\Uninstall\Puzel"

Function .onInit
  ${GetParameters} $R0
FunctionEnd
!macro EsperaCierre
  ; si Puzel está abierto, sus archivos están ocupados: se le pide a la persona que lo cierre
  otra:
  IfFileExists "$INSTDIR\Puzel.exe" 0 sigue
  ClearErrors
  FileOpen $0 "$INSTDIR\Puzel.exe" a
  IfErrors 0 libre
  IfSilent 0 +3
  Sleep 1000
  Goto otra
  MessageBox MB_OKCANCEL|MB_ICONINFORMATION "Cierra Puzel para seguir." IDOK otra
  Abort
  libre:
  FileClose $0
  sigue:
!macroend
Section "Puzel"
  !insertmacro EsperaCierre
  RMDir /r "$INSTDIR\resources"
  SetOutPath "$INSTDIR"
  ; las partes encerradas de la ventana tienen que poder leer esta carpeta: solo leer, y solo esta. Es el mismo permiso que
  ; trae «Archivos de programa»; en la carpeta de la persona a veces falta, y sin él Puzel no abre
  nsExec::Exec '"$SYSDIR\icacls.exe" "$INSTDIR" /grant "*S-1-15-2-1:(OI)(CI)(RX)" "*S-1-15-2-2:(OI)(CI)(RX)"'
  Pop $0
  File /r "${DE}\*"
  WriteUninstaller "$INSTDIR\Quitar Puzel.exe"
  CreateShortCut "$SMPROGRAMS\Puzel.lnk" "$INSTDIR\Puzel.exe"
  CreateShortCut "$DESKTOP\Puzel.lnk" "$INSTDIR\Puzel.exe"
  WriteRegStr HKCU "Software\Puzel" "carpeta" "$INSTDIR"
  WriteRegStr HKCU "${DES}" "DisplayName" "Puzel"
  WriteRegStr HKCU "${DES}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${DES}" "Publisher" "Puzel"
  WriteRegStr HKCU "${DES}" "DisplayIcon" "$INSTDIR\Puzel.exe"
  WriteRegStr HKCU "${DES}" "UninstallString" '"$INSTDIR\Quitar Puzel.exe"'
  WriteRegDWORD HKCU "${DES}" "NoModify" 1
  WriteRegDWORD HKCU "${DES}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKCU "${DES}" "EstimatedSize" "$0"
SectionEnd
Section "Uninstall"
  !insertmacro EsperaCierre
  ; el motor que quedó en WSL también se va; la carpeta de las apps no se toca
  ClearErrors
  FileOpen $1 "$APPDATA\Puzel\linux.txt" r
  IfErrors sinmotor
  FileRead $1 $2
  FileClose $1
  StrCmp $2 "" sinmotor
  ; el desinstalador es de 32 bits: por «Sysnative» ve los programas de Windows de 64, y ahí está wsl.exe (que no acepta el nombre entre comillas)
  nsExec::Exec '"$WINDIR\Sysnative\wsl.exe" -d $2 --cd ~ --exec bash -c "rm -rf .local/share/puzel/motor && rmdir --ignore-fail-on-non-empty .local/share/puzel"'
  Pop $0
  sinmotor:
  ; solo lo que puso el instalador, nunca lo que haya en una carpeta ajena
  IfFileExists "$INSTDIR\resources\app\principal.cjs" 0 +2
  RMDir /r "$INSTDIR"
  Delete "$SMPROGRAMS\Puzel.lnk"
  Delete "$DESKTOP\Puzel.lnk"
  RMDir /r "$APPDATA\Puzel"
  DeleteRegKey HKCU "${DES}"
  DeleteRegKey HKCU "Software\Puzel"
SectionEnd
