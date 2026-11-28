#nullable enable
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using Newtonsoft.Json.Linq;

namespace InfinityLauncher;

public partial class MessageHandler
{
	private string GetSavedLauncherLanguage()
	{
		try
		{
			string path = Path.Combine(GetAppdataDir(), s_launcherSavedataFilename);
			if (File.Exists(path))
				return (string?)JObject.Parse(File.ReadAllText(path))["Language"] ?? "en-US";
		}
		catch { }
		return "en-US";
	}

	private static void WatchAndLocalizeDisconnectDialog(int processId, string language)
	{
		while (IsProcessRunning(processId))
		{
			try
			{
				EnumWindows((window, _) =>
				{
					GetWindowThreadProcessId(window, out uint ownerProcessId);
					if (ownerProcessId != processId) return true;

					var controls = new List<(IntPtr Handle, string Text)>();
					EnumChildWindows(window, (child, _) =>
					{
						controls.Add((child, ReadWindowText(child)));
					return true;
					}, IntPtr.Zero);

					var bodyControl = controls.Find(control =>
						control.Text.Contains("Side-channel authentication required", StringComparison.OrdinalIgnoreCase) &&
						control.Text.Contains("Kicked Out", StringComparison.OrdinalIgnoreCase));
					var translations = GetDisconnectDialogTranslation(language);
					string title;
					string body;
					string retryButton;
					string cancelButton;
					if (bodyControl.Handle != IntPtr.Zero)
					{
						title = translations.AuthTitle;
						body = translations.AuthMessage;
						retryButton = translations.AcceptButton;
						cancelButton = string.Empty;
					}
					else
					{
						bodyControl = controls.Find(control =>
							control.Text.Contains("No reason provided", StringComparison.OrdinalIgnoreCase) &&
							control.Text.Contains("No Reply", StringComparison.OrdinalIgnoreCase));
						if (bodyControl.Handle == IntPtr.Zero) return true;
						title = translations.NoReplyTitle;
						body = translations.NoReplyMessage;
						retryButton = translations.RetryButton;
						cancelButton = translations.CancelButton;
					}

					SetWindowText(window, title);
					SendMessage(bodyControl.Handle, WmSetText, IntPtr.Zero, body);
					foreach (var control in controls)
					{
						if (control.Text is "Accept" or "Aceptar" or "确定" or "確定")
							SendMessage(control.Handle, WmSetText, IntPtr.Zero, translations.AcceptButton);
						else if (!string.IsNullOrEmpty(retryButton) && control.Text is "Retry" or "Reintentar" or "重试" or "重試")
							SendMessage(control.Handle, WmSetText, IntPtr.Zero, retryButton);
						else if (!string.IsNullOrEmpty(cancelButton) && control.Text is "Cancel" or "Cancelar" or "取消")
							SendMessage(control.Handle, WmSetText, IntPtr.Zero, cancelButton);
					}
					return true;
				}, IntPtr.Zero);
			}
			catch { }
			Thread.Sleep(350);
		}
	}

	private static bool IsProcessRunning(int processId)
	{
		try
		{
			using var process = Process.GetProcessById(processId);
			return !process.HasExited;
		}
		catch { return false; }
	}

	private static (string AuthTitle, string AuthMessage, string NoReplyTitle, string NoReplyMessage, string AcceptButton, string RetryButton, string CancelButton) GetDisconnectDialogTranslation(string language) => language switch
	{
		"es-419" => ("Desconectado del servidor", "Desconexión: se requiere autenticación del canal lateral (expulsado).", "Desconectado", "Desconexión: no se indicó un motivo (sin respuesta).", "Aceptar", "Reintentar", "Cancelar"),
		"zh-CN" => ("已与服务器断开连接", "断开连接：需要通过 Side-channel 身份验证（已被踢出）。", "连接已断开", "断开连接：未提供原因（无响应）。", "确定", "重试", "取消"),
		"zh-HK" => ("已與伺服器中斷連線", "已中斷連線：需要通過 Side-channel 身分驗證（已被踢出）。", "連線已中斷", "中斷連線：未提供原因（沒有回應）。", "確定", "重試", "取消"),
		_ => ("Disconnected from Server", "Disconnect: Side-channel authentication required (Kicked Out)", "Disconnected", "Disconnect: No reason provided (No Reply)", "Accept", "Retry", "Cancel")
	};

	private static string ReadWindowText(IntPtr window)
	{
		int length = GetWindowTextLength(window);
		if (length <= 0) return string.Empty;
		var buffer = new StringBuilder(length + 1);
		GetWindowText(window, buffer, buffer.Capacity);
		return buffer.ToString();
	}

	private delegate bool EnumWindowsProc(IntPtr window, IntPtr parameter);
	private const uint WmSetText = 0x000C;

	[DllImport("user32.dll")]
	private static extern bool EnumWindows(EnumWindowsProc callback, IntPtr parameter);

	[DllImport("user32.dll")]
	private static extern bool EnumChildWindows(IntPtr parent, EnumWindowsProc callback, IntPtr parameter);

	[DllImport("user32.dll")]
	private static extern uint GetWindowThreadProcessId(IntPtr window, out uint processId);

	[DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
	private static extern int GetWindowText(IntPtr window, StringBuilder text, int maxCount);

	[DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
	private static extern int GetWindowTextLength(IntPtr window);

	[DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
	private static extern bool SetWindowText(IntPtr window, string text);

	[DllImport("user32.dll", EntryPoint = "SendMessageW", CharSet = CharSet.Unicode, SetLastError = true)]
	private static extern IntPtr SendMessage(IntPtr window, uint message, IntPtr wParam, string lParam);
}
