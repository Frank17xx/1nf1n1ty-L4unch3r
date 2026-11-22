#ifndef SourceDir
  #error SourceDir must point to the self-contained publish folder
#endif

#define MyAppName "Infinity Launcher"
#define MyAppVersion "1.0.0"
#define MyAppExeName "Infinity Launcher.exe"

[Setup]
AppId={{A2B89D27-8056-4A42-9B26-F30505C4A4E1}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher=Infinity
DefaultDirName={localappdata}\Programs\Infinity Launcher
DefaultGroupName=Infinity Launcher
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir={#SourceDir}\..\..\build-infinity-serverlist-fix
OutputBaseFilename=Infinity-Launcher-Setup-{#MyAppVersion}
SetupIconFile={#SourceDir}\Infinity.ico
UninstallDisplayIcon={app}\Infinity Launcher.exe
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
ArchitecturesInstallIn64BitMode=x64
CloseApplications=yes
RestartApplications=no

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Additional shortcuts:"; Flags: unchecked

[Files]
Source: "{#SourceDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs; Excludes: "*.pdb"

[Icons]
Name: "{group}\Infinity Launcher"; Filename: "{app}\{#MyAppExeName}"
Name: "{autodesktop}\Infinity Launcher"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "Launch Infinity Launcher"; Flags: postinstall nowait skipifsilent
