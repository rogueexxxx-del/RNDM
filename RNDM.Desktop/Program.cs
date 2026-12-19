using System.Windows.Forms;

namespace Rndm.Desktop;

internal static class Program
{
    // Names match AppMutex in installer/RNDM.iss so the installer can detect a
    // running copy before replacing files.
    private const string MutexName = "RNDM.Desktop.SingleInstance";
    private const string ActivateEventName = "RNDM.Desktop.Activate";

    [STAThread]
    private static void Main()
    {
        ApplicationConfiguration.Initialize();

        using var mutex = new Mutex(initiallyOwned: true, MutexName, out var isFirstInstance);
        if (!isFirstInstance)
        {
            // Hand the already-running window to the foreground instead of
            // opening a second copy of the app.
            try
            {
                using var signal = EventWaitHandle.OpenExisting(ActivateEventName);
                signal.Set();
            }
            catch (WaitHandleCannotBeOpenedException) { }
            return;
        }

        using var activateEvent = new EventWaitHandle(false, EventResetMode.AutoReset, ActivateEventName);
        using var form = new MainForm();

        var listener = new Thread(() =>
        {
            while (true)
            {
                try
                {
                    if (!activateEvent.WaitOne()) continue;
                    if (form.IsDisposed) break;
                    form.BeginInvoke(form.BringToFrontFromSecondInstance);
                }
                catch (ObjectDisposedException) { break; }
                catch (InvalidOperationException) { break; }
            }
        })
        { IsBackground = true, Name = "RNDM single-instance listener" };
        listener.Start();

        Application.Run(form);
    }
}
