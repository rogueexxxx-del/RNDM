using System.Windows.Forms;

namespace Rndm.Desktop;

internal static class AppPaths
{
    public static string DataDir { get; } = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "RNDM");

    public static string WebView2Dir => Path.Combine(DataDir, "WebView2");

    public static string SettingsPath => Path.Combine(DataDir, "settings.json");
}
