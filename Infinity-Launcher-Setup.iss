#ifndef SourceDir
  #error SourceDir must point to the self-contained publish folder
#endif

#define MyAppName "Infinity Launcher"
#ifndef MyAppVersion
  #define MyAppVersion "1.0.0"
#endif
#define MyAppExeName "Infinity Launcher.exe"

[Setup]
AppId={{A2B89D27-8056-4A42-9B26-F30505C4A4E1}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher=Infinity
DefaultDirName={localappdata}\Programs\Infinity Launcher
DisableDirPage=no
UsePreviousAppDir=yes
UsePreviousLanguage=no
LanguageDetectionMethod=uilanguage
ShowLanguageDialog=no
DefaultGroupName=Infinity Launcher
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir={#SourceDir}\..\..\build-infinity-serverlist-fix
OutputBaseFilename=Infinity-Launcher-Setup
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
Name: "arabic"; MessagesFile: "compiler:Languages\Arabic.isl"
Name: "armenian"; MessagesFile: "compiler:Languages\Armenian.isl"
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"
Name: "bulgarian"; MessagesFile: "compiler:Languages\Bulgarian.isl"
Name: "catalan"; MessagesFile: "compiler:Languages\Catalan.isl"
Name: "corsican"; MessagesFile: "compiler:Languages\Corsican.isl"
Name: "czech"; MessagesFile: "compiler:Languages\Czech.isl"
Name: "danish"; MessagesFile: "compiler:Languages\Danish.isl"
Name: "dutch"; MessagesFile: "compiler:Languages\Dutch.isl"
Name: "finnish"; MessagesFile: "compiler:Languages\Finnish.isl"
Name: "french"; MessagesFile: "compiler:Languages\French.isl"
Name: "german"; MessagesFile: "compiler:Languages\German.isl"
Name: "hebrew"; MessagesFile: "compiler:Languages\Hebrew.isl"
Name: "hungarian"; MessagesFile: "compiler:Languages\Hungarian.isl"
Name: "italian"; MessagesFile: "compiler:Languages\Italian.isl"
Name: "japanese"; MessagesFile: "compiler:Languages\Japanese.isl"
Name: "korean"; MessagesFile: "compiler:Languages\Korean.isl"
Name: "norwegian"; MessagesFile: "compiler:Languages\Norwegian.isl"
Name: "polish"; MessagesFile: "compiler:Languages\Polish.isl"
Name: "portuguese"; MessagesFile: "compiler:Languages\Portuguese.isl"
Name: "russian"; MessagesFile: "compiler:Languages\Russian.isl"
Name: "slovak"; MessagesFile: "compiler:Languages\Slovak.isl"
Name: "slovenian"; MessagesFile: "compiler:Languages\Slovenian.isl"
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"
Name: "swedish"; MessagesFile: "compiler:Languages\Swedish.isl"
Name: "tamil"; MessagesFile: "compiler:Languages\Tamil.isl"
Name: "thai"; MessagesFile: "compiler:Languages\Thai.isl"
Name: "turkish"; MessagesFile: "compiler:Languages\Turkish.isl"
Name: "ukrainian"; MessagesFile: "compiler:Languages\Ukrainian.isl"

[CustomMessages]
english.AlreadyInstalled=Infinity Launcher is already installed at:%n%n%1%n%nContinue to update or repair this installation?
spanish.AlreadyInstalled=Infinity Launcher ya está instalado en:%n%n%1%n%n¿Quieres actualizar o reparar esta instalación?
brazilianportuguese.AlreadyInstalled=O Infinity Launcher já está instalado em:%n%n%1%n%nDeseja atualizar ou reparar esta instalação?
french.AlreadyInstalled=Infinity Launcher est déjà installé dans :%n%n%1%n%nVoulez-vous mettre à jour ou réparer cette installation ?
german.AlreadyInstalled=Infinity Launcher ist bereits installiert unter:%n%n%1%n%nMöchten Sie diese Installation aktualisieren oder reparieren?
italian.AlreadyInstalled=Infinity Launcher è già installato in:%n%n%1%n%nVuoi aggiornare o riparare questa installazione?
japanese.AlreadyInstalled=Infinity Launcher は次の場所にインストールされています:%n%n%1%n%nこのインストールを更新または修復しますか？
korean.AlreadyInstalled=Infinity Launcher가 다음 위치에 이미 설치되어 있습니다:%n%n%1%n%n이 설치를 업데이트하거나 복구하시겠습니까?
polish.AlreadyInstalled=Infinity Launcher jest już zainstalowany w:%n%n%1%n%nCzy chcesz zaktualizować lub naprawić tę instalację?
portuguese.AlreadyInstalled=O Infinity Launcher já está instalado em:%n%n%1%n%nPretende atualizar ou reparar esta instalação?
russian.AlreadyInstalled=Infinity Launcher уже установлен в:%n%n%1%n%nОбновить или восстановить эту установку?
turkish.AlreadyInstalled=Infinity Launcher zaten şu konumda yüklü:%n%n%1%n%nBu kurulumu güncellemek veya onarmak istiyor musunuz?

english.CreateDesktopIcon=Create a desktop shortcut
spanish.CreateDesktopIcon=Crear un acceso directo en el escritorio
brazilianportuguese.CreateDesktopIcon=Criar um atalho na área de trabalho
french.CreateDesktopIcon=Créer un raccourci sur le bureau
german.CreateDesktopIcon=Eine Desktopverknüpfung erstellen
italian.CreateDesktopIcon=Crea un collegamento sul desktop
japanese.CreateDesktopIcon=デスクトップにショートカットを作成する
korean.CreateDesktopIcon=바탕 화면 바로 가기 만들기
polish.CreateDesktopIcon=Utwórz skrót na pulpicie
portuguese.CreateDesktopIcon=Criar um atalho no ambiente de trabalho
russian.CreateDesktopIcon=Создать ярлык на рабочем столе
turkish.CreateDesktopIcon=Masaüstü kısayolu oluştur

english.AdditionalShortcuts=Additional shortcuts:
spanish.AdditionalShortcuts=Accesos directos adicionales:
brazilianportuguese.AdditionalShortcuts=Atalhos adicionais:
french.AdditionalShortcuts=Raccourcis supplémentaires :
german.AdditionalShortcuts=Zusätzliche Verknüpfungen:
italian.AdditionalShortcuts=Collegamenti aggiuntivi:
japanese.AdditionalShortcuts=追加のショートカット:
korean.AdditionalShortcuts=추가 바로 가기:
polish.AdditionalShortcuts=Dodatkowe skróty:
portuguese.AdditionalShortcuts=Atalhos adicionais:
russian.AdditionalShortcuts=Дополнительные ярлыки:
turkish.AdditionalShortcuts=Ek kısayollar:

english.LaunchInfinity=Launch Infinity Launcher
spanish.LaunchInfinity=Iniciar Infinity Launcher
brazilianportuguese.LaunchInfinity=Iniciar o Infinity Launcher
french.LaunchInfinity=Lancer Infinity Launcher
german.LaunchInfinity=Infinity Launcher starten
italian.LaunchInfinity=Avvia Infinity Launcher
japanese.LaunchInfinity=Infinity Launcher を起動
korean.LaunchInfinity=Infinity Launcher 실행
polish.LaunchInfinity=Uruchom Infinity Launcher
portuguese.LaunchInfinity=Iniciar o Infinity Launcher
russian.LaunchInfinity=Запустить Infinity Launcher
turkish.LaunchInfinity=Infinity Launcher'ı başlat

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalShortcuts}"; Flags: unchecked

[Files]
Source: "{#SourceDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs; Excludes: "*.pdb"

[Icons]
Name: "{group}\Infinity Launcher"; Filename: "{app}\{#MyAppExeName}"
Name: "{autodesktop}\Infinity Launcher"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchInfinity}"; Flags: postinstall nowait skipifsilent

[Code]
function InitializeSetup(): Boolean;
var
  InstallLocation: String;
  UninstallKey: String;
begin
  Result := True;
  UninstallKey := 'Software\Microsoft\Windows\CurrentVersion\Uninstall\{A2B89D27-8056-4A42-9B26-F30505C4A4E1}_is1';

  if not RegQueryStringValue(HKCU, UninstallKey, 'InstallLocation', InstallLocation) then
    RegQueryStringValue(HKLM, UninstallKey, 'InstallLocation', InstallLocation);

  if InstallLocation <> '' then
    Result := MsgBox(FmtMessage(CustomMessage('AlreadyInstalled'), [InstallLocation]),
      mbInformation, MB_YESNO) = IDYES;
end;
