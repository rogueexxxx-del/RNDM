; RNDM — Inno Setup 6 installer script
; Build first with scripts\build.ps1, which produces release\publish\RNDM.exe
; and then compiles this script with ISCC.exe.

#define AppName "RNDM"
#define AppVersion "1.0.0"
#define AppPublisher "ROGUEX"
#define AppExe "RNDM.exe"

[Setup]
AppId={{B7E4C9A1-5D2F-4C36-9A61-2F7C8E0D4B95}
AppName={#AppName}
AppVersion={#AppVersion}
AppVerName={#AppName} {#AppVersion}
AppPublisher={#AppPublisher}
VersionInfoVersion={#AppVersion}
DefaultDirName={autopf}\{#AppName}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir=..\release
OutputBaseFilename=RNDM-Setup-{#AppVersion}
SetupIconFile=..\RNDM.Desktop\Assets\rndm.ico
UninstallDisplayIcon={app}\{#AppExe}
UninstallDisplayName={#AppName}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
; Matches the mutex in RNDM.Desktop/Program.cs: setup asks to close a running copy.
AppMutex=RNDM.Desktop.SingleInstance
CloseApplications=yes
RestartApplications=no
DisableWelcomePage=no
SetupLogging=yes

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "..\release\publish\{#AppExe}"; DestDir: "{app}"; Flags: ignoreversion
; Microsoft WebView2 Fixed Version runtime: the app runs on these binaries, so
; the target PC needs no WebView2 install (and no network at install time).
Source: "..\vendor\webview2\runtime\*"; DestDir: "{app}\WebView2Runtime"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\{#AppName}"; Filename: "{app}\{#AppExe}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\{#AppExe}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#AppExe}"; Description: "{cm:LaunchProgram,{#AppName}}"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
; Only the extracted web bundle cache is removed. Settings and the browser
; profile (IndexedDB documents, localStorage) under %LOCALAPPDATA%\RNDM are
; user data and are deliberately kept on uninstall.
Type: filesandordirs; Name: "{localappdata}\RNDM\web"
