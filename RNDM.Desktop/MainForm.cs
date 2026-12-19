using System.Diagnostics;
using System.Drawing;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Rndm.Desktop;

/// <summary>
/// Native window that hosts the RNDM web interface in WebView2. Everything the
/// browser version did (shell, storage, exports) runs unchanged; this layer adds
/// what a browser tab cannot: its own window and icon, a persistent desktop
/// profile, single-instance activation, and native save dialogs for exports.
/// </summary>
internal sealed class MainForm : Form
{
    private const string VirtualHost = "rndm.local";
    private const string AppTitle = "RNDM";
    private const string AppVersion = "1.0.0";
    private static readonly Color Win95Teal = Color.FromArgb(0, 128, 128);

    private readonly WebView2 _web = new()
    {
        Dock = DockStyle.Fill,
        DefaultBackgroundColor = Win95Teal,
        AllowExternalDrop = false,
    };

    private bool _initialized;
    private bool _closing;

    public MainForm()
    {
        Text = AppTitle;
        BackColor = Win95Teal;
        MinimumSize = new Size(720, 520);
        StartPosition = FormStartPosition.CenterScreen;
        AutoScaleMode = AutoScaleMode.Dpi;
        TrySetIcon();
        ApplySavedBounds();
        Controls.Add(_web);

        Shown += async (_, _) =>
        {
            // DWM rejects the caption colour before the window is shown, so
            // apply it here (OnHandleCreated fires too early on some builds).
            TryTintNativeCaption();
            await InitializeWebViewAsync();
        };
        FormClosing += (_, _) =>
        {
            _closing = true;
            SaveBounds();
        };
    }

    private void TrySetIcon()
    {
        try
        {
            using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("rndm.ico");
            if (stream is not null) Icon = new Icon(stream);
        }
        catch
        {
            // Keep the executable icon; a missing form icon is cosmetic only.
        }
    }

    // ----- window geometry persistence -------------------------------------

    private sealed record WindowBounds(int Left, int Top, int Width, int Height, bool Maximized);

    private void ApplySavedBounds()
    {
        WindowBounds? saved = null;
        try
        {
            if (File.Exists(AppPaths.SettingsPath))
                saved = JsonSerializer.Deserialize<WindowBounds>(File.ReadAllText(AppPaths.SettingsPath));
        }
        catch
        {
            // A corrupt settings file falls back to the default size.
        }

        if (saved is not null)
        {
            var rect = new Rectangle(saved.Left, saved.Top, saved.Width, saved.Height);
            var onScreen = Screen.AllScreens.Any(screen =>
                screen.WorkingArea.IntersectsWith(rect) && rect.Width >= 400 && rect.Height >= 300);
            if (onScreen)
            {
                StartPosition = FormStartPosition.Manual;
                Bounds = rect;
                if (saved.Maximized) WindowState = FormWindowState.Maximized;
                return;
            }
        }

        Size = new Size(1360, 860);
    }

    private void SaveBounds()
    {
        try
        {
            var rect = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            if (rect.Width < 200 || rect.Height < 200) return;
            Directory.CreateDirectory(AppPaths.DataDir);
            var saved = new WindowBounds(rect.Left, rect.Top, rect.Width, rect.Height,
                WindowState == FormWindowState.Maximized);
            File.WriteAllText(AppPaths.SettingsPath, JsonSerializer.Serialize(saved));
        }
        catch
        {
            // Window geometry is a convenience; never block closing on it.
        }
    }

    public void BringToFrontFromSecondInstance()
    {
        if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
        Show();
        Activate();
        TopMost = true;
        TopMost = false;
        _web.Focus();
    }

    // ----- WebView2 boot ----------------------------------------------------

    private async Task InitializeWebViewAsync()
    {
        if (_initialized) return;
        _initialized = true;

        try
        {
            var webDir = WebAssets.EnsureExtracted();

            var options = new CoreWebView2EnvironmentOptions();
            var debugPort = Environment.GetEnvironmentVariable("RNDM_REMOTE_DEBUG");
            if (!string.IsNullOrWhiteSpace(debugPort))
                options.AdditionalBrowserArguments = "--remote-debugging-port=" + debugPort.Trim();

            var bundledRuntime = ResolveBundledRuntime();
            CoreWebView2Environment environment;
            if (bundledRuntime is not null)
            {
                try
                {
                    environment = await CoreWebView2Environment.CreateAsync(bundledRuntime, AppPaths.WebView2Dir, options);
                    Diag.Log($"webview2 runtime: bundled fixed version '{bundledRuntime}'");
                }
                catch (Exception ex) when (ex is not WebView2RuntimeNotFoundException)
                {
                    // A damaged or incomplete bundled runtime must not brick the app.
                    Diag.Log($"bundled runtime failed: {ex.Message}; falling back to the system runtime");
                    environment = await CoreWebView2Environment.CreateAsync(null, AppPaths.WebView2Dir, options);
                    Diag.Log("webview2 runtime: system (evergreen), fallback");
                }
            }
            else
            {
                environment = await CoreWebView2Environment.CreateAsync(null, AppPaths.WebView2Dir, options);
                Diag.Log("webview2 runtime: system (evergreen)");
            }
            await _web.EnsureCoreWebView2Async(environment);

            var core = _web.CoreWebView2;
            var devTools = Environment.GetEnvironmentVariable("RNDM_DEVTOOLS") == "1";
            var settings = core.Settings;
            settings.IsStatusBarEnabled = false;
            settings.AreDevToolsEnabled = devTools;
            settings.AreDefaultContextMenusEnabled = devTools;
            settings.AreBrowserAcceleratorKeysEnabled = false;
            settings.IsZoomControlEnabled = false;
            settings.IsPinchZoomEnabled = false;
            settings.IsSwipeNavigationEnabled = false;
            settings.IsGeneralAutofillEnabled = false;
            settings.IsPasswordAutosaveEnabled = false;
            settings.IsWebMessageEnabled = true;
            settings.IsBuiltInErrorPageEnabled = true;

            core.SetVirtualHostNameToFolderMapping(
                VirtualHost, webDir, CoreWebView2HostResourceAccessKind.DenyCors);

            // Tells the bundle it is running inside the desktop shell (the
            // service worker/offline installer is skipped there).
            await core.AddScriptToExecuteOnDocumentCreatedAsync(
                $"window.__RNDM_DESKTOP__ = true; window.__RNDM_DESKTOP_VERSION__ = '{AppVersion}';");

            core.NavigationStarting += OnNavigationStarting;
            core.NewWindowRequested += OnNewWindowRequested;
            core.DownloadStarting += OnDownloadStarting;
            core.ScriptDialogOpening += OnScriptDialogOpening;
            core.PermissionRequested += OnPermissionRequested;
            core.WebMessageReceived += OnWebMessageReceived;
            core.ProcessFailed += OnProcessFailed;

            core.Navigate($"https://{VirtualHost}/index.html");
            Diag.Log($"initialized; webDir='{webDir}'");
        }
        catch (WebView2RuntimeNotFoundException)
        {
            MessageBox.Show(
                this,
                "RNDM needs the Microsoft Edge WebView2 Runtime, which is not installed on this PC.\n\n" +
                "Install it from https://developer.microsoft.com/microsoft-edge/webview2/ and start RNDM again.",
                AppTitle, MessageBoxButtons.OK, MessageBoxIcon.Error);
            Close();
        }
        catch (Exception ex)
        {
            MessageBox.Show(
                this,
                "RNDM could not open its window.\n\n" + ex.Message,
                AppTitle, MessageBoxButtons.OK, MessageBoxIcon.Error);
            Close();
        }
    }

    // ----- navigation / links ------------------------------------------------

    private static bool IsInternal(string uri) =>
        Uri.TryCreate(uri, UriKind.Absolute, out var parsed) &&
        parsed.Scheme == Uri.UriSchemeHttps &&
        string.Equals(parsed.Host, VirtualHost, StringComparison.OrdinalIgnoreCase);

    private void OnNavigationStarting(object? sender, CoreWebView2NavigationStartingEventArgs e)
    {
        if (IsInternal(e.Uri)) return;
        if (e.Uri.StartsWith("about:", StringComparison.OrdinalIgnoreCase)) return;
        if (e.Uri.StartsWith("data:", StringComparison.OrdinalIgnoreCase)) return;
        e.Cancel = true;
        OpenExternal(e.Uri);
    }

    private void OnNewWindowRequested(object? sender, CoreWebView2NewWindowRequestedEventArgs e)
    {
        // The interface never opens popups (printing renders into the page
        // itself), so anything asking for a window is a link: hand external
        // URLs to the default browser and refuse the rest.
        e.Handled = true;
        Diag.Log($"new window blocked: '{e.Uri}'");
        if (!string.IsNullOrEmpty(e.Uri)) OpenExternal(e.Uri);
    }

    /// <summary>
    /// The installer ships Microsoft's WebView2 Fixed Version runtime under
    /// WebView2Runtime\ next to the exe, so other PCs need no separate runtime
    /// install. A portable copy of the exe without that folder falls back to
    /// the machine's Evergreen runtime.
    /// </summary>
    private static string? ResolveBundledRuntime()
    {
        var dir = Path.Combine(AppContext.BaseDirectory, "WebView2Runtime");
        return File.Exists(Path.Combine(dir, "msedgewebview2.exe")) ? dir : null;
    }

    private void OpenExternal(string uri)
    {
        if (!Uri.TryCreate(uri, UriKind.Absolute, out var parsed)) return;
        if (parsed.Scheme != Uri.UriSchemeHttp && parsed.Scheme != Uri.UriSchemeHttps &&
            parsed.Scheme != "mailto") return;
        try
        {
            Process.Start(new ProcessStartInfo(parsed.AbsoluteUri) { UseShellExecute = true });
        }
        catch
        {
            // No browser registered for the scheme; nothing sensible to do.
        }
    }

    // ----- downloads (exports) ----------------------------------------------

    private void OnDownloadStarting(object? sender, CoreWebView2DownloadStartingEventArgs e)
    {
        var suggested = e.ResultFilePath;
        var fileName = string.IsNullOrWhiteSpace(suggested) ? "RNDM-export" : Path.GetFileName(suggested);
        var autoDir = Environment.GetEnvironmentVariable("RNDM_AUTO_SAVE_DIR");
        Diag.Log($"download starting: suggested='{suggested}' file='{fileName}' autoDir='{autoDir}'");
        string? target = null;

        if (!string.IsNullOrWhiteSpace(autoDir))
        {
            // Headless test hook: save exports without the dialog.
            Directory.CreateDirectory(autoDir);
            target = Path.Combine(autoDir, fileName);
        }
        else
        {
            using var dialog = new SaveFileDialog
            {
                Title = "Save export",
                FileName = fileName,
                Filter = "All files (*.*)|*.*",
                OverwritePrompt = true,
                AddExtension = false,
                RestoreDirectory = true,
            };
            if (dialog.ShowDialog(this) == DialogResult.OK) target = dialog.FileName;
        }

        if (string.IsNullOrEmpty(target))
        {
            e.Cancel = true;
            e.Handled = true;
            return;
        }

        // Normalise separators: WebView2 rejects mixed "C:/dir\file" paths
        // with FileFailed even though .NET accepts them.
        target = Path.GetFullPath(target);

        e.ResultFilePath = target;
        // We already asked where to put it, so suppress WebView2's own download
        // shelf; the transfer still runs to ResultFilePath.
        e.Handled = true;
        Diag.Log($"download target set: '{target}'");

        var operation = e.DownloadOperation;
        operation.StateChanged += (_, _) =>
        {
            Diag.Log($"download state: {operation.State}");
            if (operation.State != CoreWebView2DownloadState.Interrupted) return;
            Diag.Log($"download interrupted: {operation.InterruptReason}");
            if (IsDisposed || _closing) return;
            BeginInvoke(() => MessageBox.Show(
                this,
                $"The file could not be saved:\n{operation.InterruptReason}",
                AppTitle, MessageBoxButtons.OK, MessageBoxIcon.Warning));
        };
    }

    // ----- dialogs & permissions ---------------------------------------------

    private void OnScriptDialogOpening(object? sender, CoreWebView2ScriptDialogOpeningEventArgs e)
    {
        switch (e.Kind)
        {
            case CoreWebView2ScriptDialogKind.Beforeunload:
                e.Accept();
                break;
            case CoreWebView2ScriptDialogKind.Alert:
                e.Accept();
                MessageBox.Show(this, e.Message, AppTitle, MessageBoxButtons.OK, MessageBoxIcon.Information);
                break;
            case CoreWebView2ScriptDialogKind.Confirm:
                if (MessageBox.Show(this, e.Message, AppTitle, MessageBoxButtons.OKCancel,
                        MessageBoxIcon.Question) == DialogResult.OK)
                    e.Accept();
                break;
            case CoreWebView2ScriptDialogKind.Prompt:
                // The app does not use prompt(); treat it as cancelled rather
                // than showing a browser-styled dialog.
                break;
        }
    }

    private void OnPermissionRequested(object? sender, CoreWebView2PermissionRequestedEventArgs e)
    {
        // Only the local bundle runs here, and it is trusted: clipboard copy
        // (WORD export) and similar requests are granted without Edge's prompt.
        if (!e.Uri.StartsWith($"https://{VirtualHost}/", StringComparison.OrdinalIgnoreCase)) return;
        e.State = CoreWebView2PermissionState.Allow;
        e.Handled = true;
    }

    private void OnWebMessageReceived(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        try
        {
            using var doc = JsonDocument.Parse(e.WebMessageAsJson);
            var root = doc.RootElement;
            if (root.ValueKind != JsonValueKind.Object) return;
            if (!root.TryGetProperty("type", out var type) || type.ValueKind != JsonValueKind.String) return;
            if (type.GetString() == "open-external" &&
                root.TryGetProperty("url", out var url) && url.ValueKind == JsonValueKind.String)
            {
                OpenExternal(url.GetString() ?? string.Empty);
            }
        }
        catch (JsonException)
        {
            // Ignore messages that are not part of the bridge protocol.
        }
    }

    // ----- crash recovery ------------------------------------------------------

    private void OnProcessFailed(object? sender, CoreWebView2ProcessFailedEventArgs e)
    {
        if (_closing || IsDisposed || Disposing) return;
        if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited)
        {
            Diag.Log($"process failed: {e.ProcessFailedKind}");
            BeginInvoke(() =>
            {
                if (IsDisposed || _closing) return;
                MessageBox.Show(
                    this,
                    "The RNDM window closed unexpectedly.\n\nSaved work is kept on disk; start RNDM again to continue.",
                    AppTitle, MessageBoxButtons.OK, MessageBoxIcon.Error);
                Close();
            });
            return;
        }

        BeginInvoke(() =>
        {
            if (IsDisposed || _closing) return;
            var choice = MessageBox.Show(
                this,
                "Something went wrong inside the RNDM window.\n\nSaved work is kept on disk. Reload the interface?",
                AppTitle, MessageBoxButtons.RetryCancel, MessageBoxIcon.Warning);
            if (choice == DialogResult.Retry) _web.CoreWebView2?.Reload();
        });
    }

    // ----- native chrome -----------------------------------------------------

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        TryTintNativeCaption();
    }

    /// <summary>
    /// Windows 11 lets an app colour its native caption bar. Tinting it to the
    /// Windows 95 teal makes the OS window read as part of the in-app desktop.
    /// Older Windows builds ignore these attributes; failure is harmless.
    /// </summary>
    private void TryTintNativeCaption()
    {
        const int DWMWA_BORDER_COLOR = 34;
        const int DWMWA_CAPTION_COLOR = 35;
        const int DWMWA_TEXT_COLOR = 36;
        var teal = ColorRef(Win95Teal);
        var white = ColorRef(Color.White);
        _ = DwmSetWindowAttribute(Handle, DWMWA_CAPTION_COLOR, ref teal, sizeof(int));
        _ = DwmSetWindowAttribute(Handle, DWMWA_BORDER_COLOR, ref teal, sizeof(int));
        _ = DwmSetWindowAttribute(Handle, DWMWA_TEXT_COLOR, ref white, sizeof(int));
    }

    private static int ColorRef(Color color) => color.R | (color.G << 8) | (color.B << 16);

    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attribute, ref int value, int size);
}
