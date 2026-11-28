#nullable enable
using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Threading.Tasks;
using Microsoft.Win32;

namespace InfinityLauncher;

/// <summary>
/// Installs Radmin VPN silently on first run (only when missing) and finds
/// the IPv4 assigned to its virtual adapter.
/// </summary>
internal static class RadminSetup
{
	private const string InstallerUrl = "https://download.radmin-vpn.com/download/files/Radmin_VPN_2.1.4952.2.exe";
	private const string VendorPage = "https://www.radmin-vpn.com/";
	private static readonly HttpClient s_httpClient = new() { Timeout = TimeSpan.FromMinutes(10) };

	internal static bool IsInstalled()
	{
		if (OperatingSystem.IsWindows())
		{
			string[] uninstallPaths =
			{
				@"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall",
				@"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall"
			};
			foreach (RegistryKey hive in new[] { Registry.LocalMachine, Registry.CurrentUser })
			{
				foreach (string subKey in uninstallPaths)
				{
					try
					{
						using RegistryKey? key = hive.OpenSubKey(subKey);
						if (key == null) continue;
						foreach (string name in key.GetSubKeyNames())
						{
							using RegistryKey? child = key.OpenSubKey(name);
							string? displayName = child?.GetValue("DisplayName") as string;
							if (!string.IsNullOrWhiteSpace(displayName)
								&& displayName.IndexOf("Radmin VPN", StringComparison.OrdinalIgnoreCase) >= 0)
								return true;
						}
					}
					catch { }
				}
			}
		}

		foreach (Environment.SpecialFolder folder in new[] { Environment.SpecialFolder.ProgramFilesX86, Environment.SpecialFolder.ProgramFiles })
		{
			try
			{
				string root = Environment.GetFolderPath(folder);
				if (!string.IsNullOrWhiteSpace(root) && File.Exists(Path.Combine(root, "Radmin VPN", "rvpn.exe")))
					return true;
			}
			catch { }
		}
		return false;
	}

	internal static string? TryGetRadminIp()
	{
		try
		{
			foreach (NetworkInterface nic in NetworkInterface.GetAllNetworkInterfaces())
			{
				if (nic.OperationalStatus != OperationalStatus.Up) continue;
				string label = (nic.Name ?? "") + " " + (nic.Description ?? "");
				if (label.IndexOf("Radmin", StringComparison.OrdinalIgnoreCase) < 0) continue;
				foreach (UnicastIPAddressInformation address in nic.GetIPProperties().UnicastAddresses)
				{
					if (address.Address.AddressFamily == AddressFamily.InterNetwork
						&& !IPAddress.IsLoopback(address.Address))
						return address.Address.ToString();
				}
			}
		}
		catch { }
		return null;
	}

	/// <summary>
	/// Downloads the official installer and runs it without showing its wizard.
	/// Returns true when Radmin VPN is present at the end.
	/// </summary>
	internal static async Task<bool> EnsureInstalledAsync()
	{
		if (IsInstalled()) return true;

		string dataDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Infinity");
		Directory.CreateDirectory(dataDir);
		string installerPath = Path.Combine(dataDir, "Radmin_VPN_installer.exe");

		try
		{
			using HttpResponseMessage response = await s_httpClient.GetAsync(InstallerUrl, HttpCompletionOption.ResponseHeadersRead);
			response.EnsureSuccessStatusCode();
			using (FileStream file = File.Create(installerPath))
				await response.Content.CopyToAsync(file);

			var startInfo = new ProcessStartInfo
			{
				FileName = installerPath,
				Arguments = "/VERYSILENT /SUPPRESSMSGBOXES /NORESTART",
				UseShellExecute = true
			};
			// Radmin VPN installs a driver, so it needs elevation. Only a UAC
			// prompt is shown; the installer wizard itself stays hidden.
			if (OperatingSystem.IsWindows()) startInfo.Verb = "runas";

			using Process? process = Process.Start(startInfo);
			if (process != null) await process.WaitForExitAsync();
			try { File.Delete(installerPath); } catch { }
			return IsInstalled();
		}
		catch
		{
			try { File.Delete(installerPath); } catch { }
			try
			{
				Process.Start(new ProcessStartInfo { FileName = VendorPage, UseShellExecute = true });
			}
			catch { }
			return false;
		}
	}
}
