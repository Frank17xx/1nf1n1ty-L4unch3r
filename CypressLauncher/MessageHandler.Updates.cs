#nullable enable
using System;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text.RegularExpressions;
using Newtonsoft.Json.Linq;

namespace CypressLauncher;

public partial class MessageHandler
{
	private const string s_latestReleaseUrl = "https://api.github.com/repos/Frank17xx/Infinity-Launcher/releases/latest";

	private async void OnCheckForUpdates()
	{
		try
		{
			using var request = new HttpRequestMessage(HttpMethod.Get, s_latestReleaseUrl);
			request.Headers.UserAgent.ParseAdd("InfinityLauncher/1.0.0");
			request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/vnd.github+json"));
			using HttpResponseMessage response = await s_httpClient.SendAsync(request);
			if (!response.IsSuccessStatusCode)
			{
				Send(new JObject { ["type"] = "updateCheckResult", ["available"] = false });
				return;
			}

			JObject release = JObject.Parse(await response.Content.ReadAsStringAsync());
			string tag = (string?)release["tag_name"] ?? "";
			string url = (string?)release["html_url"] ?? "https://github.com/Frank17xx/Infinity-Launcher/releases";
			string? latestText = GetVersionNumbers(tag);
			Version? latest = latestText != null && Version.TryParse(latestText, out Version? parsedLatest) ? parsedLatest : null;
			Version current = typeof(MessageHandler).Assembly.GetName().Version ?? new Version(1, 0, 0);
			bool available = latest != null && latest > current;
			Send(new JObject
			{
				["type"] = "updateCheckResult",
				["available"] = available,
				["version"] = latestText ?? tag,
				["url"] = url,
				["currentVersion"] = current.ToString(3)
			});
		}
		catch
		{
			// Update checks are best-effort; a network failure must not interrupt launcher's startup.
			Send(new JObject { ["type"] = "updateCheckResult", ["available"] = false });
		}
	}

	private static string? GetVersionNumbers(string tag)
	{
		Match match = Regex.Match(tag, @"\d+(?:\.\d+){1,3}");
		return match.Success ? match.Value : null;
	}
}
