namespace Rndm.Desktop;

/// <summary>
/// Opt-in diagnostics for the native shell: set RNDM_LOG=1 before starting
/// RNDM to append to %LOCALAPPDATA%\RNDM\desktop.log. Off by default so normal
/// runs write nothing.
/// </summary>
internal static class Diag
{
    private static readonly bool Enabled = Environment.GetEnvironmentVariable("RNDM_LOG") == "1";
    private static readonly string LogPath = Path.Combine(AppPaths.DataDir, "desktop.log");

    public static void Log(string message)
    {
        if (!Enabled) return;
        try
        {
            Directory.CreateDirectory(AppPaths.DataDir);
            File.AppendAllText(LogPath, $"{DateTime.Now:yyyy-MM-dd HH:mm:ss.fff} {message}{Environment.NewLine}");
        }
        catch
        {
            // Diagnostics must never affect the app.
        }
    }
}
