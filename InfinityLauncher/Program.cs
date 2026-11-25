#nullable enable
using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using Photino.NET;

namespace InfinityLauncher;

internal static class Program
{
	private static readonly bool s_isWindows = RuntimeInformation.IsOSPlatform(OSPlatform.Windows);

	[DllImport("shell32.dll", CharSet = CharSet.Unicode)]
	private static extern int SetCurrentProcessExplicitAppUserModelID(string appID);

	[DllImport("user32.dll")]
	private static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
	[DllImport("user32.dll", EntryPoint = "LoadImageW", CharSet = CharSet.Unicode, SetLastError = true)]
	private static extern IntPtr LoadImage(IntPtr hInstance, string name, uint type, int cx, int cy, uint flags);
	[DllImport("user32.dll")]
	private static extern int GetSystemMetrics(int index);
	[DllImport("user32.dll", EntryPoint = "SetClassLongPtrW", SetLastError = true)]
	private static extern IntPtr SetClassLongPtr(IntPtr hWnd, int index, IntPtr newLong);
	[DllImport("user32.dll", CharSet = CharSet.Unicode)]
	private static extern IntPtr SendMessage(IntPtr hWnd, uint message, IntPtr wParam, IntPtr lParam);
	[DllImport("user32.dll")]
	private static extern bool DestroyIcon(IntPtr hIcon);
	private const uint IMAGE_ICON = 1;
	private const uint LR_LOADFROMFILE = 0x0010;
	private const uint WM_SETICON = 0x0080;
	private const int ICON_SMALL = 0;
	private const int ICON_BIG = 1;
	private const int ICON_SMALL2 = 2;
	private const int GCLP_HICON = -14;
	private const int GCLP_HICONSM = -34;
	private const int SM_CXICON = 11;
	private const int SM_CYICON = 12;
	private const int SM_CXSMICON = 49;
	private const int SM_CYSMICON = 50;
	private static IntPtr s_windowSmallIcon;
	private static IntPtr s_windowBigIcon;
	private const int SW_HIDE = 0;
	private const int SW_SHOW = 5;



	[DllImport("user32.dll")]
	private static extern short GetAsyncKeyState(int vKey);
	private const int VK_MENU = 0x12;

	[DllImport("user32.dll")]
	private static extern IntPtr MonitorFromWindow(IntPtr hwnd, uint dwFlags);
	[DllImport("shcore.dll")]
	private static extern int GetDpiForMonitor(IntPtr hMon, int dpiType, out uint dpiX, out uint dpiY);
	[DllImport("user32.dll")]
	private static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
	private const uint SWP_NOMOVE = 0x0002;
	private const uint SWP_NOZORDER = 0x0004;

	private static void LogStartup(string message)
	{
		try
		{
			string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Cypress");
			Directory.CreateDirectory(dir);
			string path = Path.Combine(dir, "launcher-startup.log");
			string line = $"{DateTime.Now:yyyy-MM-dd HH:mm:ss.fff} pid={Environment.ProcessId} {message}{Environment.NewLine}";
			if (message == "start") File.WriteAllText(path, line);
			else File.AppendAllText(path, line);
		}
		catch { }
	}

	private static string LoadColorThemePreference()
	{
		try
		{
			string filePath = Path.Combine(
				Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
				"Cypress",
				"launcherdata.json");
			if (!File.Exists(filePath)) return "vortex";
			using JsonDocument document = JsonDocument.Parse(File.ReadAllText(filePath));
			if (document.RootElement.TryGetProperty("ColorTheme", out JsonElement value) && value.ValueKind == JsonValueKind.String)
			{
				string? theme = value.GetString();
				if (theme is "vortex" or "aurora" or "ocean" or "sunset" or "berry" or "emerald" or "crimson" or "galaxy" or "candy" or "arctic" or "neon" or "volcanic") return theme;
			}
		}
		catch { }
		return "vortex";
	}

	private static string GetInitialThemeBackground(string theme) => theme switch
	{
		"aurora" => "#10252b",
		"ocean" => "#102641",
		"sunset" => "#371d2b",
		"berry" => "#2a1b3e",
		"emerald" => "#10291f",
		"crimson" => "#2b1018",
		"galaxy" => "#171b38",
		"candy" => "#341b36",
		"arctic" => "#122a38",
		"neon" => "#1e2a15",
		"volcanic" => "#211714",
		_ => "#21080d"
	};

	private static void ApplyPhysicalSize(PhotinoWindow window, int logicalW, int logicalH)
	{
		var hwnd = window.WindowHandle;
		var mon = MonitorFromWindow(hwnd, 2); // MONITOR_DEFAULTTONEAREST
		GetDpiForMonitor(mon, 0, out uint dpiX, out _);
		int physW = (int)Math.Round(logicalW * dpiX / 96.0);
		int physH = (int)Math.Round(logicalH * dpiX / 96.0);
		Console.Error.WriteLine($"[debug] dpi={dpiX} phys={physW}x{physH}");
		SetWindowPos(hwnd, IntPtr.Zero, 0, 0, physW, physH, SWP_NOMOVE | SWP_NOZORDER);
	}

	[System.Runtime.Versioning.SupportedOSPlatform("windows")]
	private static void ApplyWindowsTaskbarIcon(PhotinoWindow window, string iconPath)
	{
		if (!File.Exists(iconPath)) return;
		if (s_windowSmallIcon != IntPtr.Zero && s_windowBigIcon != IntPtr.Zero)
		{
			SendMessage(window.WindowHandle, WM_SETICON, (IntPtr)ICON_SMALL, s_windowSmallIcon);
			SendMessage(window.WindowHandle, WM_SETICON, (IntPtr)ICON_BIG, s_windowBigIcon);
			SendMessage(window.WindowHandle, WM_SETICON, (IntPtr)ICON_SMALL2, s_windowSmallIcon);
			SetClassLongPtr(window.WindowHandle, GCLP_HICONSM, s_windowSmallIcon);
			SetClassLongPtr(window.WindowHandle, GCLP_HICON, s_windowBigIcon);
			return;
		}

		IntPtr smallIcon = LoadImage(IntPtr.Zero, iconPath, IMAGE_ICON,
			GetSystemMetrics(SM_CXSMICON), GetSystemMetrics(SM_CYSMICON), LR_LOADFROMFILE);
		IntPtr bigIcon = LoadImage(IntPtr.Zero, iconPath, IMAGE_ICON,
			GetSystemMetrics(SM_CXICON), GetSystemMetrics(SM_CYICON), LR_LOADFROMFILE);
		if (smallIcon == IntPtr.Zero || bigIcon == IntPtr.Zero)
		{
			if (smallIcon != IntPtr.Zero) DestroyIcon(smallIcon);
			if (bigIcon != IntPtr.Zero) DestroyIcon(bigIcon);
			return;
		}

		s_windowSmallIcon = smallIcon;
		s_windowBigIcon = bigIcon;
		SendMessage(window.WindowHandle, WM_SETICON, (IntPtr)ICON_SMALL, s_windowSmallIcon);
		SendMessage(window.WindowHandle, WM_SETICON, (IntPtr)ICON_BIG, s_windowBigIcon);
		SendMessage(window.WindowHandle, WM_SETICON, (IntPtr)ICON_SMALL2, s_windowSmallIcon);
		SetClassLongPtr(window.WindowHandle, GCLP_HICONSM, s_windowSmallIcon);
		SetClassLongPtr(window.WindowHandle, GCLP_HICON, s_windowBigIcon);
	}

	private static void CleanupStaleWebViewSessions(string sessionsRoot, int currentProcessId)
	{
		string root = Path.GetFullPath(sessionsRoot).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
		try
		{
			LogStartup("start");
			foreach (string candidate in Directory.GetDirectories(root, "session-*", SearchOption.TopDirectoryOnly))
			{
				string fullPath = Path.GetFullPath(candidate);
				if (!fullPath.StartsWith(root, StringComparison.OrdinalIgnoreCase))
					continue;
				string leaf = Path.GetFileName(fullPath);
				if (!leaf.StartsWith("session-", StringComparison.Ordinal) ||
					!int.TryParse(leaf.Substring("session-".Length), out int processId) || processId == currentProcessId)
					continue;

				bool isRunning;
				try
				{
					using Process process = Process.GetProcessById(processId);
					isRunning = !process.HasExited && string.Equals(process.ProcessName, "Infinity Launcher", StringComparison.OrdinalIgnoreCase);
				}
				catch { isRunning = false; }

				if (!isRunning)
					try { Directory.Delete(fullPath, recursive: true); } catch { }
			}
		}
		catch { }
	}

	[STAThread]
	private static void Main(string[] args)
	{
		Velopack.VelopackApp.Build().Run();
		try
		{
#if WINDOWS
			SetCurrentProcessExplicitAppUserModelID("Infinity.Launcher.Desktop.v1_0_1");
#endif

			string colorTheme = LoadColorThemePreference();
			var handler = new MessageHandler();
			string html = ResourceBuilder.BuildHtml(Assembly.GetExecutingAssembly())
				.Replace("{{COLOR_THEME}}", colorTheme)
				.Replace("{{INITIAL_BACKGROUND}}", GetInitialThemeBackground(colorTheme));
			// Set WebView2's initial surface before Photino creates its browser control.
			// This prevents the default white frame from showing before the HTML paints.
			Environment.SetEnvironmentVariable(
				"WEBVIEW2_DEFAULT_BACKGROUND_COLOR",
				"FF" + GetInitialThemeBackground(colorTheme).TrimStart('#').ToUpperInvariant(),
				EnvironmentVariableTarget.Process);
			string iconPath = Path.Combine(AppContext.BaseDirectory, "assets", "infinityicons", "ico", "Infinity.ico");
			string webViewSessionsRoot = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "InfinityLauncher", "WebView2Sessions");
			CleanupStaleWebViewSessions(webViewSessionsRoot, Environment.ProcessId);
			string webViewDataPath = Path.Combine(webViewSessionsRoot, "session-" + Environment.ProcessId);
			Directory.CreateDirectory(webViewDataPath);
			LogStartup($"webview profile prepared");

			IDisposable? trayCleanup = null;
#if WINDOWS
			trayCleanup = SetupWindowsTray(handler, iconPath);
#endif

			var window = new PhotinoWindow()
				// The trailing space avoids a Photino/Windows taskbar identity collision with
				// the earlier published build that cached a generic icon. It is not visible.
				.SetTitle("Infinity Launcher ")
				.SetSize(1280, 800)
				.SetMinSize(900, 600)
				.Center()
				.SetResizable(true)
				.SetContextMenuEnabled(false)
				.SetDevToolsEnabled(false)
				.SetFileSystemAccessEnabled(false)
				.SetGrantBrowserPermissions(false)
				.SetTemporaryFilesPath(webViewDataPath)
				.SetLogVerbosity(2);

			if (File.Exists(iconPath))
				window.SetIconFile(iconPath);

			window.RegisterWebMessageReceivedHandler((sender, message) =>
			{
				string type = "unknown";
				try { type = Newtonsoft.Json.Linq.JObject.Parse(message)["type"]?.ToString() ?? type; } catch { }
				handler.HandleMessage(sender, message);
				if (type is "checkTos" or "init" or "loadUserData" or "getTranslations" or "getTranslationsList" or "eaLogin")
					LogStartup($"web message {type}");
			});

			window.RegisterWindowCreatedHandler((_, _) =>
			{
				if (s_isWindows)
					ApplyWindowsTaskbarIcon(window, iconPath);
				float scale = window.ScreenDpi / 96f;
				Console.Error.WriteLine($"[debug] ScreenDpi={window.ScreenDpi} scale={scale} size={window.Size}");
				ApplyPhysicalSize(window, 1280, 800);
				window.Center();
				LogStartup("native window created");
			});

#if WINDOWS
			SetupWindowsWindowHooks(window, handler);
#endif

			string tempHtml = Path.Combine(Path.GetTempPath(), "infinity_launcher_" + Guid.NewGuid().ToString("N") + ".html");
			File.WriteAllText(tempHtml, html);
			LogStartup($"loading html bytes={new FileInfo(tempHtml).Length}");
			window.Load(tempHtml);
			LogStartup("enter wait-for-close");
			window.WaitForClose();
			LogStartup("wait-for-close returned");
#if WINDOWS
			if (s_windowSmallIcon != IntPtr.Zero) DestroyIcon(s_windowSmallIcon);
			if (s_windowBigIcon != IntPtr.Zero) DestroyIcon(s_windowBigIcon);
			s_windowSmallIcon = IntPtr.Zero;
			s_windowBigIcon = IntPtr.Zero;
#endif

			handler.KillAllInstances();
			try { File.Delete(tempHtml); } catch { }
			try { Directory.Delete(webViewDataPath, recursive: true); } catch { }
			trayCleanup?.Dispose();
		}
		catch (Exception ex)
		{
			LogStartup("fatal " + ex.GetType().Name + ": " + ex.Message);
			Console.Error.WriteLine("Fatal error: " + ex);
#if WINDOWS
			WindowsMessageBox("Fatal error:\n" + ex.ToString(), "Infinity Launcher Error");
#endif
		}
	}

#if WINDOWS
	[System.Runtime.Versioning.SupportedOSPlatform("windows")]
	private static void WindowsMessageBox(string text, string caption)
	{
		System.Windows.Forms.MessageBox.Show(text, caption);
	}

	[System.Runtime.Versioning.SupportedOSPlatform("windows")]
	private static IDisposable SetupWindowsTray(MessageHandler handler, string iconPath)
	{
		var trayIcon = new System.Windows.Forms.NotifyIcon();
		if (File.Exists(iconPath))
			trayIcon.Icon = new System.Drawing.Icon(iconPath);
		trayIcon.Text = "Infinity Launcher";
		trayIcon.Visible = false;

		var trayMenu = new System.Windows.Forms.ContextMenuStrip();
		trayMenu.Items.Add("Show Infinity Launcher", null, (_, _) =>
		{
			trayIcon.Visible = false;
			ShowWindow(handler.Window!.WindowHandle, SW_SHOW);
			handler.Window.SetMinimized(false);
		});
		trayMenu.Items.Add("-");
		trayMenu.Items.Add("Exit", null, (_, _) =>
		{
			trayIcon.Visible = false;
			trayIcon.Dispose();
			handler.KillAllInstances();
			Environment.Exit(0);
		});
		trayIcon.ContextMenuStrip = trayMenu;
		trayIcon.DoubleClick += (_, _) =>
		{
			trayIcon.Visible = false;
			ShowWindow(handler.Window!.WindowHandle, SW_SHOW);
			handler.Window.SetMinimized(false);
		};

		handler.TrayIcon = trayIcon;
		return new TrayCleanup(trayIcon);
	}

	[System.Runtime.Versioning.SupportedOSPlatform("windows")]
	private static void SetupWindowsWindowHooks(PhotinoWindow window, MessageHandler handler)
	{
		// alt+f4 -> actually close, X button -> minimize to tray
		window.WindowClosing += (_, _) =>
		{
			bool altHeld = (GetAsyncKeyState(VK_MENU) & 0x8000) != 0;
			if (altHeld)
			{
				// fire deregisters in background, give them up to 1.5s, then hard exit
				var deregTask = System.Threading.Tasks.Task.Run(() => handler.DeregisterAllHeartbeats());
				deregTask.Wait(TimeSpan.FromMilliseconds(1500));
				handler.KillAllInstances(skipHeartbeatShutdown: true);
				Environment.Exit(0);
				return false;
			}
			ShowWindow(window.WindowHandle, SW_HIDE);
			if (handler.TrayIcon != null)
				((dynamic)handler.TrayIcon).Visible = true;
			return true;
		};
	}

	private sealed class TrayCleanup : IDisposable
	{
		private readonly System.Windows.Forms.NotifyIcon _icon;
		public TrayCleanup(System.Windows.Forms.NotifyIcon icon) => _icon = icon;
		[System.Runtime.Versioning.SupportedOSPlatform("windows")]
		public void Dispose()
		{
			_icon.Visible = false;
			_icon.Dispose();
		}
	}
#endif
}
