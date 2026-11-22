#nullable enable
using System;
using System.IO;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text.RegularExpressions;
using Newtonsoft.Json.Linq;

namespace CypressLauncher;

public partial class MessageHandler
{
	private const string s_updateFeedFileName = "update-feed.json";

	private async void OnCheckForUpdates()
	{
		try
		{
			string feedPath = Path.Combine(AppContext.BaseDirectory, s_updateFeedFileName);
			if (!File.Exists(feedPath))
			{
				SendUpdateUnavailable();
				return;
			}

			JObject feed = JObject.Parse(await File.ReadAllTextAsync(feedPath));
			string manifestUrl = ((string?)feed["manifestUrl"] ?? "").Trim();
			if (!Uri.TryCreate(manifestUrl, UriKind.Absolute, out Uri? manifestUri) || manifestUri.Scheme != Uri.UriSchemeHttps)
			{
				SendUpdateUnavailable();
				return;
			}

			using var request = new HttpRequestMessage(HttpMethod.Get, manifestUri);
			request.Headers.UserAgent.ParseAdd("InfinityLauncher/1.0.0");
			request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
			request.Headers.CacheControl = new CacheControlHeaderValue { NoCache = true };
			using HttpResponseMessage response = await s_httpClient.SendAsync(request);
			if (!response.IsSuccessStatusCode)
			{
				SendUpdateUnavailable();
				return;
			}

			JObject manifest = JObject.Parse(await response.Content.ReadAsStringAsync());
			string versionText = ((string?)manifest["version"] ?? "").Trim();
			string? latestText = GetVersionNumbers(versionText);
			string downloadUrl = ((string?)manifest["downloadUrl"] ?? "").Trim();
			Version? latest = latestText != null && Version.TryParse(latestText, out Version? parsedLatest) ? parsedLatest : null;
			bool validDownloadUrl = Uri.TryCreate(downloadUrl, UriKind.Absolute, out Uri? downloadUri)
				&& downloadUri.Scheme == Uri.UriSchemeHttps;
			Version current = typeof(MessageHandler).Assembly.GetName().Version ?? new Version(1, 0, 0);
			bool available = latest != null && latest > current && validDownloadUrl;
			Send(new JObject
			{
				["type"] = "updateCheckResult",
				["available"] = available,
				["version"] = latestText ?? versionText,
				["url"] = validDownloadUrl ? downloadUrl : "",
				["currentVersion"] = current.ToString(3)
			});
		}
		catch
		{
			// Update checks are best-effort; a network failure must not interrupt launcher's startup.
			SendUpdateUnavailable();
		}
	}

	private void SendUpdateUnavailable()
	{
		Send(new JObject { ["type"] = "updateCheckResult", ["available"] = false });
	}

	private static string? GetVersionNumbers(string tag)
	{
		Match match = Regex.Match(tag, @"\d+(?:\.\d+){1,3}");
		return match.Success ? match.Value : null;
	}
}
