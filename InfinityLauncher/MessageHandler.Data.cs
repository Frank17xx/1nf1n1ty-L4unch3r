#nullable enable
using System;
using System.IO;
using Newtonsoft.Json.Linq;

namespace InfinityLauncher;

public partial class MessageHandler
{
	private void SaveCurrentFormData(JObject msg)
	{
		try
		{
			string filePath = Path.Combine(GetAppdataDir(), s_launcherSavedataFilename);
			JObject root = new JObject();
			if (File.Exists(filePath))
				root = JObject.Parse(File.ReadAllText(filePath));

			string game = m_selectedGame.ToString();
			root["SelectedGame"] = game;

			JObject profile = root[game] as JObject ?? new JObject();
			if (msg["username"] != null) profile["Username"] = (string?)msg["username"];
			if (msg["username"] != null) root["Username"] = (string?)msg["username"];
			if (msg["avatarData"] != null) root["AvatarData"] = (string?)msg["avatarData"];
			if (msg["serverIP"] != null) profile["ServerIP"] = (string?)msg["serverIP"];
			if (msg["joinConnectionMode"] != null) profile["JoinConnectionMode"] = (string?)msg["joinConnectionMode"];
			if (msg["joinRelayPreset"] != null) profile["JoinRelayPreset"] = (string?)msg["joinRelayPreset"];
			if (msg["joinRelayAddress"] != null) profile["JoinRelayAddress"] = (string?)msg["joinRelayAddress"];
			if (msg["joinRelayKey"] != null) profile["JoinRelayKey"] = (string?)msg["joinRelayKey"];
			profile["GameDirectory"] = m_gameDirectory;
			if (msg["serverPassword"] != null) profile["ServerPassword"] = (string?)msg["serverPassword"];
			if (msg["additionalArgs"] != null) profile["AdditionalLaunchArgs"] = (string?)msg["additionalArgs"];
			if (msg["additionalArgs"] != null) root["AdditionalLaunchArgs"] = (string?)msg["additionalArgs"];
			if (msg["deviceIP"] != null) profile["DeviceIP"] = (string?)msg["deviceIP"];
			if (msg["networkInfo"] != null) profile["NetworkInfo"] = (string?)msg["networkInfo"];
			if (msg["passwordInfo"] != null) profile["PasswordInfo"] = (string?)msg["passwordInfo"];
			if (msg["hostConnectionMode"] != null) profile["HostConnectionMode"] = (string?)msg["hostConnectionMode"];
			if (msg["hostRelayPreset"] != null) profile["HostRelayPreset"] = (string?)msg["hostRelayPreset"];
			if (msg["hostRelayAddress"] != null) profile["HostRelayAddress"] = (string?)msg["hostRelayAddress"];
			if (msg["hostRelayKey"] != null) profile["HostRelayKey"] = (string?)msg["hostRelayKey"];
			if (msg["hostRelayServerName"] != null) profile["HostRelayServerName"] = (string?)msg["hostRelayServerName"];
			if (msg["hostRelayJoinLink"] != null) profile["HostRelayJoinLink"] = (string?)msg["hostRelayJoinLink"];
			if (msg["hostRelayCode"] != null) profile["HostRelayCode"] = (string?)msg["hostRelayCode"];
			if (msg["level"] != null) profile["Level"] = (string?)msg["level"];
			if (msg["inclusion"] != null) profile["Inclusion"] = (string?)msg["inclusion"];
			if (msg["dedicatedPassword"] != null) profile["DedicatedServerPassword"] = (string?)msg["dedicatedPassword"];
			if (msg["playerCount"] != null) profile["PlayerCount"] = (string?)msg["playerCount"];
			if (msg["startPoint"] != null) profile["StartPoint"] = (string?)msg["startPoint"];
			if (msg["fov"] != null) profile["FOV"] = (string?)msg["fov"];
			if (msg["fov"] != null) root["FOV"] = (string?)msg["fov"];
			if (msg["serverName"] != null) profile["ServerName"] = (string?)msg["serverName"];
			if (msg["serverIcon"] != null) profile["ServerIcon"] = (string?)msg["serverIcon"];
			root[game] = profile;

			File.WriteAllText(filePath, root.ToString());
		}
		catch { }
	}

	private void SaveProfile(JObject msg)
	{
		try
		{
			string filePath = Path.Combine(GetAppdataDir(), s_launcherSavedataFilename);
			JObject root = File.Exists(filePath) ? JObject.Parse(File.ReadAllText(filePath)) : new JObject();
			if (msg["game"] != null && Enum.TryParse<PVZGame>((string?)msg["game"], out PVZGame selectedGame))
			{
				JObject profile = root[selectedGame.ToString()] as JObject ?? new JObject();
				if (msg["fov"] != null) profile["FOV"] = (string?)msg["fov"];
				if (msg["serverName"] != null) profile["ServerName"] = (string?)msg["serverName"];
				if (msg["serverIcon"] != null) profile["ServerIcon"] = (string?)msg["serverIcon"];
				root[selectedGame.ToString()] = profile;
			}
			if (msg["username"] != null) root["Username"] = (string?)msg["username"];
			if (msg["avatarData"] != null) root["AvatarData"] = (string?)msg["avatarData"];
			if (msg["fov"] != null) root["FOV"] = (string?)msg["fov"];
			if (msg["additionalArgs"] != null) root["AdditionalLaunchArgs"] = (string?)msg["additionalArgs"];
			if (msg["darkMode"] != null) root["DarkMode"] = (bool?)msg["darkMode"];
			if (msg["colorTheme"] != null && IsValidColorTheme((string?)msg["colorTheme"])) root["ColorTheme"] = (string?)msg["colorTheme"];
			if (msg["language"] != null) root["Language"] = (string?)msg["language"];
			if (msg["tutorialVolume"]?.Type is JTokenType.Float or JTokenType.Integer)
			{
				double tutorialVolume = (double)msg["tutorialVolume"]!;
				if (double.IsFinite(tutorialVolume)) root["TutorialVolume"] = Math.Clamp(tutorialVolume, 0d, 1d);
			}
			if (msg["tutorialId"]?.Type == JTokenType.String && msg["tutorialPosition"]?.Type is JTokenType.Float or JTokenType.Integer)
			{
				string tutorialId = ((string?)msg["tutorialId"] ?? "").Trim();
				double tutorialPosition = (double)msg["tutorialPosition"]!;
				if (tutorialId.Length is > 0 and <= 100 && double.IsFinite(tutorialPosition) && tutorialPosition >= 0)
				{
					JObject positions = root["TutorialPositions"] as JObject ?? new JObject();
					positions[tutorialId] = tutorialPosition;
					root["TutorialPositions"] = positions;
				}
			}
			File.WriteAllText(filePath, root.ToString());
		}
		catch { }
	}

	private void SaveAutoUpdatePreference(JObject msg)
	{
		string filePath = Path.Combine(GetAppdataDir(), s_launcherSavedataFilename);
		string tempPath = filePath + ".tmp";
		try
		{
			if (msg["enabled"]?.Type != JTokenType.Boolean)
				throw new InvalidDataException("Missing automatic update preference");

			JObject root = File.Exists(filePath) ? JObject.Parse(File.ReadAllText(filePath)) : new JObject();
			root["AutoUpdatesEnabled"] = (bool)msg["enabled"]!;
			File.WriteAllText(tempPath, root.ToString());
			File.Move(tempPath, filePath, overwrite: true);
			Send(new JObject { ["type"] = "updatePreferenceSaved", ["success"] = true });
		}
		catch (Exception ex)
		{
			try { if (File.Exists(tempPath)) File.Delete(tempPath); } catch { }
			Send(new JObject { ["type"] = "updatePreferenceSaved", ["success"] = false });
			Console.Error.WriteLine("Could not save update preference: " + ex.Message);
		}
	}

	private static bool IsValidColorTheme(string? theme) => theme is "vortex" or "aurora" or "ocean" or "sunset" or "berry" or "emerald" or "crimson" or "galaxy" or "candy" or "arctic" or "neon" or "volcanic";

	private void SaveDarkModePreference(JObject msg)
	{
		string filePath = Path.Combine(GetAppdataDir(), s_launcherSavedataFilename);
		string tempPath = filePath + ".tmp";
		try
		{
			if (msg["enabled"]?.Type != JTokenType.Boolean)
				throw new InvalidDataException("Missing dark mode value");

			JObject root = File.Exists(filePath) ? JObject.Parse(File.ReadAllText(filePath)) : new JObject();
			root["DarkMode"] = (bool)msg["enabled"]!;
			File.WriteAllText(tempPath, root.ToString());
			File.Move(tempPath, filePath, overwrite: true);
		}
		catch (Exception ex)
		{
			try { if (File.Exists(tempPath)) File.Delete(tempPath); } catch { }
			SendStatus("No se pudo guardar el tema: " + ex.Message, "error");
		}
	}

	private void SaveUserData(string? previousGame)
	{
		try
		{
			string filePath = Path.Combine(GetAppdataDir(), s_launcherSavedataFilename);
			JObject root = new JObject();
			if (File.Exists(filePath))
				root = JObject.Parse(File.ReadAllText(filePath));

			if (previousGame != null)
			{
				JObject profile = root[previousGame] as JObject ?? new JObject();
				profile["GameDirectory"] = m_gameDirectory;
				root[previousGame] = profile;
			}
			root["SelectedGame"] = m_selectedGame.ToString();
			File.WriteAllText(filePath, root.ToString());
		}
		catch { }
	}

	private void GetLastSelectedGame(out PVZGame selectedGame)
	{
		string filePath = Path.Combine(GetAppdataDir(), s_launcherSavedataFilename);
		if (File.Exists(filePath))
		{
			try
			{
				JObject root = JObject.Parse(File.ReadAllText(filePath));
				if (root.ContainsKey("SelectedGame") && Enum.TryParse<PVZGame>((string?)root["SelectedGame"], out PVZGame result))
				{
					selectedGame = result;
					return;
				}
			}
			catch { }
		}
		selectedGame = PVZGame.GW2;
	}

	private void LoadAndSendUserData(string? profileName)
	{
		string filePath = Path.Combine(GetAppdataDir(), s_launcherSavedataFilename);
		JObject response = new JObject { ["type"] = "loadUserData" };
		response["game"] = m_selectedGame.ToString();
		response["autoUpdatesEnabled"] = true;
		string detectedDeviceIp = RadminSetup.TryGetRadminIp() ?? "";
		if (!string.IsNullOrWhiteSpace(detectedDeviceIp))
			response["detectedDeviceIP"] = detectedDeviceIp;

		if (File.Exists(filePath))
		{
			try
			{
				JObject root = JObject.Parse(File.ReadAllText(filePath));
				if (root["AutoUpdatesEnabled"]?.Type == JTokenType.Boolean)
					response["autoUpdatesEnabled"] = (bool)root["AutoUpdatesEnabled"]!;
				if (root["DarkMode"] != null) response["darkMode"] = root["DarkMode"];
				response["colorTheme"] = IsValidColorTheme((string?)root["ColorTheme"]) ? (string?)root["ColorTheme"] : "vortex";
				if (root["Language"] != null) response["language"] = (string?)root["Language"];
				if (root["TutorialVolume"]?.Type is JTokenType.Float or JTokenType.Integer)
				{
					double tutorialVolume = (double)root["TutorialVolume"]!;
					if (double.IsFinite(tutorialVolume)) response["tutorialVolume"] = Math.Clamp(tutorialVolume, 0d, 1d);
				}
				if (root["TutorialPositions"] is JObject tutorialPositions)
					response["tutorialPositions"] = tutorialPositions.DeepClone();
				if (root["Username"] != null) response["username"] = (string?)root["Username"];
				if (root["AvatarData"] != null) response["avatarData"] = (string?)root["AvatarData"];
				if (root["FOV"] != null) response["fov"] = (string?)root["FOV"];
				if (root["AdditionalLaunchArgs"] != null) response["additionalArgs"] = (string?)root["AdditionalLaunchArgs"];
				string name = profileName ?? m_selectedGame.ToString();
				if (root[name] is JObject profile)
				{
					if (response["username"] == null && profile["Username"] != null) response["username"] = (string?)profile["Username"];
					if (profile["ServerIP"] != null) response["serverIP"] = (string?)profile["ServerIP"];
					if (profile["JoinConnectionMode"] != null) response["joinConnectionMode"] = (string?)profile["JoinConnectionMode"];
					if (profile["JoinRelayPreset"] != null) response["joinRelayPreset"] = (string?)profile["JoinRelayPreset"];
					if (profile["JoinRelayAddress"] != null) response["joinRelayAddress"] = (string?)profile["JoinRelayAddress"];
					if (profile["JoinRelayKey"] != null) response["joinRelayKey"] = (string?)profile["JoinRelayKey"];
					response["gameDir"] = (string?)profile["GameDirectory"] ?? "";
					m_gameDirectory = (string?)profile["GameDirectory"] ?? "";
					if (profile["ServerPassword"] != null) response["serverPassword"] = (string?)profile["ServerPassword"];
					if (response["additionalArgs"] == null && profile["AdditionalLaunchArgs"] != null) response["additionalArgs"] = (string?)profile["AdditionalLaunchArgs"];
					if (profile["DeviceIP"] != null) response["deviceIP"] = (string?)profile["DeviceIP"];
					if (profile["NetworkInfo"] != null) response["networkInfo"] = (string?)profile["NetworkInfo"];
					if (profile["PasswordInfo"] != null) response["passwordInfo"] = (string?)profile["PasswordInfo"];
					if (profile["HostConnectionMode"] != null) response["hostConnectionMode"] = (string?)profile["HostConnectionMode"];
					if (profile["HostRelayPreset"] != null) response["hostRelayPreset"] = (string?)profile["HostRelayPreset"];
					if (profile["HostRelayAddress"] != null) response["hostRelayAddress"] = (string?)profile["HostRelayAddress"];
					if (profile["HostRelayKey"] != null) response["hostRelayKey"] = (string?)profile["HostRelayKey"];
					if (profile["HostRelayServerName"] != null) response["hostRelayServerName"] = (string?)profile["HostRelayServerName"];
					if (profile["HostRelayJoinLink"] != null) response["hostRelayJoinLink"] = (string?)profile["HostRelayJoinLink"];
					if (profile["HostRelayCode"] != null) response["hostRelayCode"] = (string?)profile["HostRelayCode"];
					if (profile["Level"] != null) response["level"] = (string?)profile["Level"];
					if (profile["Inclusion"] != null) response["inclusion"] = (string?)profile["Inclusion"];
					if (profile["DedicatedServerPassword"] != null) response["dedicatedPassword"] = (string?)profile["DedicatedServerPassword"];
					if (profile["PlayerCount"] != null) response["playerCount"] = (string?)profile["PlayerCount"];
					if (profile["StartPoint"] != null) response["startPoint"] = (string?)profile["StartPoint"];
					if (profile["FOV"] != null) response["fov"] = (string?)profile["FOV"];
					if (profile["ServerName"] != null) response["serverName"] = (string?)profile["ServerName"];
					if (profile["ServerIcon"] != null) response["serverIcon"] = (string?)profile["ServerIcon"];
				}

				if (root["ServerList"] is JArray sl)
					response["serverList"] = sl;
			}
			catch
			{
				try { File.Delete(filePath); } catch { }
			}
		}

		// Only the Radmin VPN adapter is used. Local/LAN and saved addresses are ignored.
		response["deviceIP"] = detectedDeviceIp;

		if (response["gameDir"] == null)
		{
			response["gameDir"] = "";
			m_gameDirectory = "";
		}

		Send(response);
	}
}
