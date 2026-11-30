#nullable enable
using System;
using System.Threading;
using System.Threading.Tasks;
using Newtonsoft.Json.Linq;
using Velopack;
using Velopack.Sources;

namespace InfinityLauncher;

public partial class MessageHandler
{
	private const string s_updateRepository = "https://github.com/Frank17xx/1nf1n1ty-L4unch3r";
	private static readonly SemaphoreSlim s_updateCheckGate = new(1, 1);

	private async void OnCheckForUpdates(bool automatic)
	{
		if (!await s_updateCheckGate.WaitAsync(0))
		{
			if (!automatic) SendUpdateStatus("busy");
			return;
		}

		try
		{
			var manager = new UpdateManager(new GithubSource(s_updateRepository, null, false));
			if (!manager.IsInstalled)
			{
				SendUpdateStatus("installOnly");
				return;
			}

			string currentVersion = manager.CurrentVersion?.ToString() ?? "";
			SendUpdateStatus("checking", currentVersion);
			UpdateInfo? update = await manager.CheckForUpdatesAsync();
			if (update == null)
			{
				SendUpdateStatus("upToDate", currentVersion);
				return;
			}

			string targetVersion = update.TargetFullRelease.Version.ToString();
			SendUpdateStatus("downloading", targetVersion, 0);
			int lastReportedStep = -1;
			await manager.DownloadUpdatesAsync(update, progress =>
			{
				int reportedStep = Math.Clamp(progress / 10, 0, 10);
				if (reportedStep <= lastReportedStep && progress < 100) return;
				lastReportedStep = reportedStep;
				SendUpdateStatus("downloading", targetVersion, progress);
			});

			// Velopack applies the downloaded package on the next launch. This avoids
			// closing the launcher while a game or dedicated server may still be running.
			SendUpdateStatus("ready", targetVersion);
		}
		catch (Exception ex)
		{
			Console.Error.WriteLine("Update check failed: " + ex.Message);
			SendUpdateStatus("failed");
		}
		finally
		{
			s_updateCheckGate.Release();
		}
	}

	private void SendUpdateStatus(string state, string version = "", int? progress = null)
	{
		JObject response = new() { ["type"] = "updateStatus", ["state"] = state };
		if (version.Length > 0) response["version"] = version;
		if (progress.HasValue) response["progress"] = Math.Clamp(progress.Value, 0, 100);
		Send(response);
	}
}
