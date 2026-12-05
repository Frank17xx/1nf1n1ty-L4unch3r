# Infinity

A desktop launcher for *Plants vs. Zombies: Garden Warfare 1*, *Garden Warfare 2*, and *Battle for Neighborville*.

This version uses Radmin VPN for hosting and joining games. The server browser displays public community servers as well as servers based on Radmin VPN.

## Launcher Features

- **Join a Server**: Enter the host's address or double-click a saved server.
- **Server Browser**: Filters by game and type, search, colored MOTD text and password prompts.
- **Host a Server**: Automatic detection of the Radmin VPN address; `Red:` and `Contraseña:` notes are shown on the server card, along with map, mode, options and playlist.
- **Playlists**: Editor for custom level and mode rotations.
- **Documentation**: Quick start, joining/hosting guides, server commands and map/mode references.
- **Tutorials**: Video guide catalog with game tags, preview cards, and an in-app player that remembers playback position and volume. The catalog can be updated without a new launcher release.
- **Instances**: Process list, console, players and server/moderation panel.
- **Profile**: Display name, avatar, language and color theme.
- **Automatic Updates**: Checks the public GitHub Releases feed and downloads updates in the background when enabled.
- **Radmin VPN**: Installed automatically on first launch if missing.
- **Saved Servers**: Every server you create is saved for one-click rejoin.
- **Languages**: English, Spanish, Simplified Chinese and Traditional Chinese.

## Supported Games

| Game | Version | Server DLL |
|------|---------|-----------|
| Garden Warfare 1 | v1.0.3.0 | `Infinity_GW1.dll` |
| Garden Warfare 2 | v1.0.12 (PreEAAC) | `Infinity_GW2.dll` |
| Battle for Neighborville | 1.0.55.50001 (PreEAAC) | `Infinity_BFN.dll` |

## Requirements

- Windows 10 or later
- .NET 8 (included in self-contained builds)
- Radmin VPN (installed by the launcher if missing)

## Building

**Requirements:** .NET 8 SDK. The Velopack CLI and `rcedit` used by the scripts are already in `tools/`.

```powershell
# Launcher, installer and portable package
.\build-velopack-installer.ps1 -Configuration Release
```

The script publishes the launcher, copies the prepared server DLLs and generates the installer in `build-infinity-serverlist-fix\Velopack`.

To publish an update, set the version in `Properties/AssemblyInfo.cs` and push a matching stable version tag (for example, `v1.0.2`). The GitHub Actions workflow builds and publishes the Velopack release assets. Installed launchers check that release feed when automatic updates are enabled.

`build.ps1` builds the launcher and can also build the server DLLs when their C++ sources and Visual Studio 2022+ (Desktop development with C++) are available.

### Server Build Configurations

Each game uses its own configuration:

| Configuration | Output |
|---------------|--------|
| `Release - GW1` | `Infinity_GW1.dll` |
| `Release - GW2` | `Infinity_GW2.dll` |
| `Release - BFN` | `Infinity_BFN.dll` |

## How It Works

1. The server DLL is placed in the game directory as `dinput8.dll` (DirectInput hijack)
2. The game loads the DLL, which installs MinHook hooks into Frostbite engine functions
3. The hooks reimplement dedicated server functionality (player connections, level loading, console commands)
4. A side-channel TCP protocol provides real-time events to the launcher
5. The host registers the server with the master server using its Radmin VPN address, so players on the same Radmin network can join from the browser

## Project Structure

```
assets/                      Images, fonts and prepared server DLLs
build.ps1                    Launcher and server DLL build script
build-velopack-installer.ps1 Installer/package build script
Docs/                        Hosting, joining and playlist guides
InfinityLauncher/            C# launcher backend (Photino.NET, .NET 8)
wwwroot/                     Frontend (HTML/CSS/JS)
tutorials.json               Live video tutorial catalog
tools/                       rcedit and Velopack CLI
Properties/                  Assembly info
.github/workflows/           Versioned release publishing
```

## Terms of Service

[TOS.md](TOS.md)
