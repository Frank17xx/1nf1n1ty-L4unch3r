#nullable enable
using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Threading.Tasks;
using Photino.NET;
#if WINDOWS
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;
#endif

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
			string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Infinity");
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
				"Infinity",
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

	private static string LoadLanguagePreference()
	{
		try
		{
			string filePath = Path.Combine(
				Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
				"Infinity",
				"launcherdata.json");
			if (File.Exists(filePath))
			{
				using JsonDocument document = JsonDocument.Parse(File.ReadAllText(filePath));
				if (document.RootElement.TryGetProperty("Language", out JsonElement value)
					&& value.ValueKind == JsonValueKind.String)
				{
					string? language = value.GetString();
					if (language is "en-US" or "es-419" or "zh-CN" or "zh-HK") return language;
				}
			}
		}
		catch { }
		return "en-US";
	}

	private static string GetTrayText(string key)
	{
		string language = LoadLanguagePreference();
		try
		{
			string resource = ResourceBuilder.ReadEmbeddedResource(
				Assembly.GetExecutingAssembly(),
				$"wwwroot.translations.{language}.json");
			using JsonDocument translations = JsonDocument.Parse(resource);
			if (translations.RootElement.TryGetProperty(key, out JsonElement value)
				&& value.ValueKind == JsonValueKind.String)
				return value.GetString() ?? key;
		}
		catch { }

		return key switch
		{
			"tray.show" => "Show Infinity Launcher",
			"tray.exit" => "Exit",
			_ => key
		};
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

	private static void CleanupLegacyCypressTempFiles()
	{
		try
		{
			string temp = Path.GetTempPath();
			foreach (string file in Directory.GetFiles(temp, "cypress_*.port"))
				try { File.Delete(file); } catch { }
			string log = Path.Combine(temp, "cypress_ea_auth.log");
			if (File.Exists(log)) try { File.Delete(log); } catch { }
		}
		catch { }
	}

	[STAThread]
	private static void Main(string[] args)
	{
		MessageHandler? radminHandler = null;
		Velopack.VelopackApp.Build()
			.OnFirstRun(version =>
			{
				// The setup already opens the launcher. On that first launch make
				// sure Radmin VPN is present, without blocking the UI.
				Task.Run(async () =>
				{
					bool installed = await RadminSetup.EnsureInstalledAsync();
					radminHandler?.NotifyRadminReady(installed);
				});
			})
			.Run();
		try
		{
#if WINDOWS
			SetCurrentProcessExplicitAppUserModelID("Infinity.Launcher.Desktop.v1_0_1");
#endif

			string colorTheme = LoadColorThemePreference();
			var handler = new MessageHandler();
			radminHandler = handler;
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
			CleanupLegacyCypressTempFiles();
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

// ===== Paleta (cámbiala aquí si quieres otro tono) =====
	private static readonly Color s_menuBackground = Color.FromArgb(32, 32, 32);
	private static readonly Color s_menuBorder     = Color.FromArgb(65, 65, 65);
	private static readonly Color s_menuHover      = Color.FromArgb(58, 58, 58);
	private static readonly Color s_menuSeparator  = Color.FromArgb(74, 74, 74);
	private static readonly Color s_menuText       = Color.FromArgb(245, 245, 245);

	// ===== API de Windows 11 para esquinas redondeadas nativas =====
	[DllImport("dwmapi.dll")]
	private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

	private const int DWMWA_USE_IMMERSIVE_DARK_MODE = 20;
	private const int DWMWA_WINDOW_CORNER_PREFERENCE = 33;
	private const int DWMWA_BORDER_COLOR = 34;
	private const int DWMWCP_ROUND = 2;

	private static bool IsWindows11 => OperatingSystem.IsWindowsVersionAtLeast(10, 0, 22000);

	[System.Runtime.Versioning.SupportedOSPlatform("windows")]
	private static IDisposable SetupWindowsTray(MessageHandler handler, string iconPath)
	{
		var trayIcon = new System.Windows.Forms.NotifyIcon();
		if (File.Exists(iconPath))
			trayIcon.Icon = new System.Drawing.Icon(iconPath);
		trayIcon.Text = "Infinity Launcher";
		trayIcon.Visible = false;

		var trayMenu = new ContextMenuStrip
		{
			RenderMode = ToolStripRenderMode.Professional,
			Renderer = new TrayMenuRenderer(),
			ShowImageMargin = false,
			ShowCheckMargin = false,
			BackColor = s_menuBackground,
			ForeColor = s_menuText,
			Padding = Padding.Empty,
			Font = new Font("Segoe UI", 10f, FontStyle.Regular),
			DropShadowEnabled = true
		};
		var showItem = new ToolStripMenuItem
		{
			Text = GetTrayText("tray.show"),
			ForeColor = s_menuText,
			Padding = new Padding(10, 4, 16, 4),
			// El margen del propio ítem es lo que separa el resaltado de los bordes del menú.
			Margin = new Padding(4, 4, 4, 0)
		};
		showItem.Click += (_, _) =>
		{
			trayIcon.Visible = false;
			ShowWindow(handler.Window!.WindowHandle, SW_SHOW);
			handler.Window.SetMinimized(false);
		};
		var exitItem = new ToolStripMenuItem
		{
			Text = GetTrayText("tray.exit"),
			ForeColor = s_menuText,
			Padding = new Padding(10, 4, 16, 4),
			Margin = new Padding(4, 0, 4, 4)
		};
		exitItem.Click += (_, _) =>
		{
			trayIcon.Visible = false;
			trayIcon.Dispose();
			handler.KillAllInstances();
			Environment.Exit(0);
		};
		var separator = new ToolStripSeparator { Margin = new Padding(4, 0, 4, 0), Padding = Padding.Empty };
		trayMenu.Items.Add(showItem);
		trayMenu.Items.Add(separator);
		trayMenu.Items.Add(exitItem);
		trayMenu.Opening += (_, _) =>
		{
			showItem.Text = GetTrayText("tray.show");
			exitItem.Text = GetTrayText("tray.exit");
		};
		// Esquinas redondeadas nativas (antialiased) en Windows 11.
		// Ya NO usamos menu.Region, que era lo que dejaba las esquinas dentadas.
		trayMenu.HandleCreated += (_, _) => ApplyWin11MenuStyle(trayMenu);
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

	private static void ApplyWin11MenuStyle(ContextMenuStrip menu)
	{
		if (!IsWindows11) return; // En Windows 10 se queda con esquinas cuadradas, igual que el sistema.

		int corner = DWMWCP_ROUND;
		DwmSetWindowAttribute(menu.Handle, DWMWA_WINDOW_CORNER_PREFERENCE, ref corner, sizeof(int));

		int dark = 1;
		DwmSetWindowAttribute(menu.Handle, DWMWA_USE_IMMERSIVE_DARK_MODE, ref dark, sizeof(int));

		// COLORREF = 0x00BBGGRR
		int border = s_menuBorder.R | (s_menuBorder.G << 8) | (s_menuBorder.B << 16);
		DwmSetWindowAttribute(menu.Handle, DWMWA_BORDER_COLOR, ref border, sizeof(int));
	}

	private static GraphicsPath CreateRoundedTrayPath(Rectangle bounds, int radius)
	{
		var path = new GraphicsPath();
		int diameter = Math.Max(1, Math.Min(radius * 2, Math.Min(bounds.Width, bounds.Height)));
		path.AddArc(bounds.Left, bounds.Top, diameter, diameter, 180, 90);
		path.AddArc(bounds.Right - diameter, bounds.Top, diameter, diameter, 270, 90);
		path.AddArc(bounds.Right - diameter, bounds.Bottom - diameter, diameter, diameter, 0, 90);
		path.AddArc(bounds.Left, bounds.Bottom - diameter, diameter, diameter, 90, 90);
		path.CloseFigure();
		return path;
	}

	private sealed class TrayMenuRenderer : ToolStripProfessionalRenderer
	{
		internal TrayMenuRenderer() : base(new TrayMenuColorTable()) { }

		protected override void OnRenderToolStripBackground(ToolStripRenderEventArgs e)
		{
			// Relleno cuadrado completo: Windows 11 recorta las esquinas redondeadas.
			using var brush = new SolidBrush(s_menuBackground);
			e.Graphics.FillRectangle(brush, new Rectangle(Point.Empty, e.ToolStrip.Size));
		}

		protected override void OnRenderToolStripBorder(ToolStripRenderEventArgs e)
		{
			// En Windows 11 el borde lo dibuja el sistema (DWMWA_BORDER_COLOR).
			if (IsWindows11) return;
			using var pen = new Pen(s_menuBorder);
			e.Graphics.DrawRectangle(pen, 0, 0, e.ToolStrip.Width - 1, e.ToolStrip.Height - 1);
		}

		// El ancho real del ítem puede salirse del menú por la derecha, así que el ancho
		// se calcula desde el menú, dejando el mismo margen a izquierda y derecha.
		private static Rectangle GetSymmetricItemBounds(ToolStripItem item)
		{
			int width = (item.Owner?.Width ?? item.Width) - item.Bounds.X * 2 - 1;
			return new Rectangle(0, 0, Math.Max(1, width), Math.Max(1, item.Height - 1));
		}

		protected override void OnRenderMenuItemBackground(ToolStripItemRenderEventArgs e)
		{
			if (!e.Item.Selected || !e.Item.Enabled) return;

			// Resaltado redondeado y suave, como el menú de Windows 11.
			Rectangle bounds = GetSymmetricItemBounds(e.Item);
			if (bounds.Width < 1 || bounds.Height < 1) return;

			SmoothingMode previous = e.Graphics.SmoothingMode;
			e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
			using GraphicsPath path = CreateRoundedTrayPath(bounds, 5);
			using var brush = new SolidBrush(s_menuHover);
			e.Graphics.FillPath(brush, path);
			e.Graphics.SmoothingMode = previous;
		}

		protected override void OnRenderItemText(ToolStripItemTextRenderEventArgs e)
		{
			// Misma posición horizontal de siempre (la calcula el layout); solo se centra en vertical
			// usando toda la altura del ítem, que es la misma altura del resaltado.
			var textBounds = new Rectangle(e.TextRectangle.X, 0, e.TextRectangle.Width, e.Item.Height);
			TextFormatFlags flags = e.TextFormat;
			flags &= ~(TextFormatFlags.Top | TextFormatFlags.Bottom);
			flags |= TextFormatFlags.VerticalCenter;
			TextRenderer.DrawText(e.Graphics, e.Text, e.TextFont, textBounds, s_menuText, flags);
		}

		protected override void OnRenderSeparator(ToolStripSeparatorRenderEventArgs e)
		{
			int y = e.Item.Height / 2;
			using var pen = new Pen(s_menuSeparator);
			e.Graphics.DrawLine(pen, 0, y, GetSymmetricItemBounds(e.Item).Width, y);
		}
	}

	private sealed class TrayMenuColorTable : ProfessionalColorTable
	{
		public override Color ToolStripDropDownBackground => s_menuBackground;
		public override Color ToolStripBorder => s_menuBorder;
		public override Color MenuBorder => s_menuBorder;
		public override Color MenuItemSelected => s_menuHover;
		public override Color MenuItemSelectedGradientBegin => s_menuHover;
		public override Color MenuItemSelectedGradientEnd => s_menuHover;
		public override Color MenuItemBorder => s_menuHover;
		public override Color SeparatorDark => s_menuSeparator;
		public override Color SeparatorLight => s_menuSeparator;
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
