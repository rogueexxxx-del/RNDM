using System.IO.Compression;
using System.Reflection;
using System.Security.Cryptography;

namespace Rndm.Desktop;

/// <summary>
/// The web bundle ships inside the executable as a zip resource. It is unpacked
/// once per build into %LOCALAPPDATA%\RNDM\web\&lt;hash&gt;; the hash keeps
/// user data (IndexedDB, localStorage) stable across app updates because the
/// virtual origin never changes while the files on disk do.
/// </summary>
internal static class WebAssets
{
    public static string EnsureExtracted()
    {
        using var resource = Assembly.GetExecutingAssembly().GetManifestResourceStream("web.zip")
            ?? throw new InvalidOperationException("Embedded web bundle (web.zip) is missing from this build.");
        using var buffer = new MemoryStream();
        resource.CopyTo(buffer);
        var zipBytes = buffer.ToArray();

        var hash = Convert.ToHexString(SHA256.HashData(zipBytes))[..12].ToLowerInvariant();
        var webRoot = Path.Combine(AppPaths.DataDir, "web");
        var target = Path.Combine(webRoot, hash);
        Directory.CreateDirectory(webRoot);

        if (!File.Exists(Path.Combine(target, "index.html")))
        {
            var temp = Path.Combine(webRoot, $"{hash}.tmp-{Environment.ProcessId}");
            if (Directory.Exists(temp)) Directory.Delete(temp, recursive: true);
            Directory.CreateDirectory(temp);
            using (var zip = new ZipArchive(new MemoryStream(zipBytes), ZipArchiveMode.Read))
            {
                zip.ExtractToDirectory(temp, overwriteFiles: true);
            }
            if (Directory.Exists(target)) Directory.Delete(target, recursive: true);
            Directory.Move(temp, target);
        }

        // Best-effort cleanup of bundles left behind by older versions.
        foreach (var dir in Directory.EnumerateDirectories(webRoot))
        {
            if (string.Equals(Path.GetFileName(dir), hash, StringComparison.Ordinal)) continue;
            try { Directory.Delete(dir, recursive: true); }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
        }

        return target;
    }
}
