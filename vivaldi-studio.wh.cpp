// ==WindhawkMod==
// @id              vivaldi-studio
// @name            Vivaldi Studio Windhawk Edition
// @description     Windows 11 backdrops for Vivaldi with optional Studio integration
// @version         0.2.0
// @author          OpenAI
// @license         MIT
// @include         vivaldi.exe
// @compilerOptions -DWINVER=0x0A00 -D_WIN32_WINNT=0x0A00 -ldwmapi -lshell32
// ==/WindhawkMod==

// ==WindhawkModReadme==
/*
# Vivaldi Studio
Windows 11 22H2 or newer. Enable Windows transparency effects. Disable
other titlebar backdrop mods for Vivaldi first. Use Native Window in
Vivaldi for a Windows caption. Custom frames are experimental. Opaque
Chromium surfaces may completely cover the material.

Install the companion script from the windhawk-edition branch of
[Studio](https://github.com/techatoms7/Vivaldi-Studio/tree/windhawk-edition)
for Ctrl+Alt+Shift+V, layout presets and optional backdrop controls.
The mod alone works without the script. It never edits browser files.
Based on Vivaldi Acrylic Titlebar. Inspired by AJCrowley and shiinamachi.
*/
// ==/WindhawkModReadme==

// ==WindhawkModSettings==
/*
- studio: true
  $name: Read Studio backdrop preferences
  $description: A valid Documents/Vivaldi Studio/backdrop.txt overrides both options below. Turn this off to use Windhawk alone.
- backdrop: acrylic
  $name: Windows material
  $options:
  - off: Restore original
  - acrylic: Acrylic
  - mica: Mica
  - micaAlt: Mica Alt
- customFrame: false
  $name: Also try custom frames (experimental)
  $description: Chromium may obscure the backdrop. Does not lower page opacity.
*/
// ==/WindhawkModSettings==

#include <windows.h>
#include <shlobj.h>
#include <string>
#include <cstring>
#include <dwmapi.h>
#include <shellapi.h>


#include <cwchar>

namespace {

constexpr wchar_t kBackdropProperty[] = L"Windhawk.VivaldiStudio.PreviousBackdrop";

// Only the worker reads or writes the active policy.
struct Policy {
    DWM_SYSTEMBACKDROP_TYPE material;
    bool custom;
};
Policy active{DWMSBT_AUTO, false};
std::wstring directory;

void ReadSettings() {
    active = {DWMSBT_AUTO, Wh_GetIntSetting(L"customFrame") != 0};
    auto s = Wh_GetStringSetting(L"backdrop");
    if (s) {
        if (!wcscmp(s, L"acrylic")) active.material = DWMSBT_TRANSIENTWINDOW;
        if (!wcscmp(s, L"mica")) active.material = DWMSBT_MAINWINDOW;
        if (!wcscmp(s, L"micaAlt")) active.material = DWMSBT_TABBEDWINDOW;
        Wh_FreeStringSetting(s);
    }
    if (directory.empty() || !Wh_GetIntSetting(L"studio")) return;
    const auto path = directory + L"\\backdrop.txt";
    HANDLE file = CreateFileW(path.c_str(), GENERIC_READ,
        FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE, nullptr,
        OPEN_EXISTING, FILE_FLAG_OPEN_REPARSE_POINT, nullptr);
    if (file == INVALID_HANDLE_VALUE) return;
    char buf[16]{};
    DWORD len = 0;
    BOOL ok = ReadFile(file, buf, sizeof(buf), &len, nullptr);
    CloseHandle(file);
    // Accept exactly VS1:<material 0-3>:<custom frame 0-1>.
    if (!ok || len != 7 || memcmp(buf, "VS1:", 4) || buf[5] != ':' ||
        buf[4] < '0' || buf[4] > '3' || (buf[6] != '0' && buf[6] != '1')) return;
    constexpr DWM_SYSTEMBACKDROP_TYPE modes[] = {DWMSBT_AUTO, DWMSBT_TRANSIENTWINDOW,
        DWMSBT_MAINWINDOW, DWMSBT_TABBEDWINDOW};
    active = {modes[buf[4] - '0'], buf[6] == '1'};
}
HANDLE g_stop = nullptr;
HANDLE g_refresh = nullptr;
HANDLE g_worker = nullptr;

bool IsBrowserProcess() {
    int count = 0;
    auto args = CommandLineToArgvW(GetCommandLineW(), &count);
    if (!args) {
        return false;
    }

    bool browser = true;
    for (int i = 1; i < count; ++i) {
        if (wcscmp(args[i], L"--") == 0 || wcscmp(args[i], L"--single-argument") == 0) {
            break;
        }
        if (wcsncmp(args[i], L"--type=", 7) == 0 || wcscmp(args[i], L"--type") == 0) {
            browser = false;
            break;
        }
    }
    LocalFree(args);
    return browser;
}

bool IsVivaldiWindow(HWND window) {
    DWORD process = 0;
    GetWindowThreadProcessId(window, &process);
    if (process != GetCurrentProcessId()) {
        return false;
    }

    wchar_t name[32]{};
    return GetClassNameW(window, name, ARRAYSIZE(name)) &&
           wcscmp(name, L"Chrome_WidgetWin_1") == 0 &&
           GetAncestor(window, GA_ROOT) == window &&
           GetWindow(window, GW_OWNER) == nullptr &&
           !(GetWindowLongPtrW(window, GWL_EXSTYLE) & WS_EX_TOOLWINDOW);
}

bool HasNativeTitleBar(HWND window) {
    const auto style = GetWindowLongPtrW(window, GWL_STYLE);
    if ((style & WS_CAPTION) != WS_CAPTION || !(style & WS_MAXIMIZEBOX)) {
        return false;
    }

    // A Chromium custom frame can also advertise WS_CAPTION. Check whether
    // the caption occupies actual non-client space above the top of the UI.
    const UINT dpi = GetDpiForWindow(window);
    POINT clientOrigin{};
    RECT bounds{};
    return dpi && ClientToScreen(window, &clientOrigin) &&
           GetWindowRect(window, &bounds) &&
           clientOrigin.y - bounds.top >= GetSystemMetricsForDpi(SM_CYCAPTION, dpi);
}

void RestoreBackdrop(HWND window) {
    const auto saved = reinterpret_cast<ULONG_PTR>(GetPropW(window, kBackdropProperty));
    if (saved) {
        const auto original = static_cast<DWM_SYSTEMBACKDROP_TYPE>(saved - 1);
        if (SUCCEEDED(DwmSetWindowAttribute(window, DWMWA_SYSTEMBACKDROP_TYPE,
                                            &original, sizeof(original)))) {
            RemovePropW(window, kBackdropProperty);
        }
    }
}

void UpdateBackdrop(HWND window) {
    if (!IsVivaldiWindow(window)) return;
    if (active.material == DWMSBT_AUTO) {
        RestoreBackdrop(window);
        return;
    }
    if (!IsWindowVisible(window) || IsIconic(window)) return;
    if (!(GetWindowLongPtrW(window, GWL_STYLE) & WS_MAXIMIZEBOX) ||
        (!active.custom && !HasNativeTitleBar(window))) {
        RestoreBackdrop(window);
        return;
    }

    auto current = DWMSBT_AUTO;
    const auto requested = active.material;
    if (FAILED(DwmGetWindowAttribute(window, DWMWA_SYSTEMBACKDROP_TYPE,
                                     &current, sizeof(current))) ||
        current == requested) {
        return;
    }

    const bool firstApply = !GetPropW(window, kBackdropProperty);
    if (firstApply &&
        !SetPropW(window, kBackdropProperty,
                  reinterpret_cast<HANDLE>(static_cast<ULONG_PTR>(current) + 1))) {
        return;
    }

    const HRESULT result = DwmSetWindowAttribute(window, DWMWA_SYSTEMBACKDROP_TYPE,
                                                 &requested, sizeof(requested));
    if (FAILED(result)) {
        if (firstApply) {
            RemovePropW(window, kBackdropProperty);
        }
        Wh_Log(L"Could not apply Vivaldi backdrop: 0x%08lX", static_cast<ULONG>(result));
    } else {
        Wh_Log(L"Requested Vivaldi window backdrop (%d) to %p", requested, window);
    }
}

BOOL CALLBACK VisitWindow(HWND window, LPARAM restore) {
    if (restore) {
        // Use process ownership here so we also restore hidden windows and
        // windows that changed frame type while the mod was active.
        DWORD process = 0;
        GetWindowThreadProcessId(window, &process);
        if (process == GetCurrentProcessId()) {
            RestoreBackdrop(window);
        }
    } else {
        UpdateBackdrop(window);
    }
    return TRUE;
}

void CALLBACK OnWindowEvent(HWINEVENTHOOK, DWORD, HWND window,
                            LONG object, LONG child, DWORD, DWORD) {
    if (window && object == OBJID_WINDOW && child == CHILDID_SELF) {
        UpdateBackdrop(window);
    }
}

DWORD WINAPI WatchWindows(void*) {
    // Out-of-context WinEvent callbacks run on the thread that pumps messages.
    SetThreadDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
    MSG message{};
    PeekMessageW(&message, nullptr, 0, 0, PM_NOREMOVE);
    const DWORD pid = GetCurrentProcessId();
    const auto show = SetWinEventHook(EVENT_OBJECT_SHOW, EVENT_OBJECT_SHOW, nullptr,
                                      OnWindowEvent, pid, 0, WINEVENT_OUTOFCONTEXT);
    const auto move = SetWinEventHook(EVENT_OBJECT_LOCATIONCHANGE,
                                      EVENT_OBJECT_LOCATIONCHANGE, nullptr,
                                      OnWindowEvent, pid, 0, WINEVENT_OUTOFCONTEXT);
    if (!show || !move) {
        Wh_Log(L"Vivaldi window event registration was incomplete");
    }

    wchar_t docs[MAX_PATH]{};
    HANDLE events[3] = {g_stop, g_refresh, INVALID_HANDLE_VALUE};
    DWORD countHandles = 2;
    if (SUCCEEDED(SHGetFolderPathW(nullptr, CSIDL_PERSONAL, nullptr, SHGFP_TYPE_CURRENT, docs))) {
        directory = std::wstring(docs) + L"\\Vivaldi Studio";
        events[2] = FindFirstChangeNotificationW(directory.c_str(), FALSE,
            FILE_NOTIFY_CHANGE_FILE_NAME | FILE_NOTIFY_CHANGE_LAST_WRITE | FILE_NOTIFY_CHANGE_SIZE);
        if (events[2] != INVALID_HANDLE_VALUE) countHandles = 3;
        else Wh_Log(L"Studio folder unavailable. Install the companion then reload the mod.");
    }
    ReadSettings();
    EnumWindows(VisitWindow, FALSE);
    for (;;) {
        const DWORD result = MsgWaitForMultipleObjectsEx(countHandles, events,
                                                         INFINITE, QS_ALLINPUT,
                                                         MWMO_INPUTAVAILABLE);
        if (result == WAIT_OBJECT_0 + 1 ||
            (countHandles == 3 && result == WAIT_OBJECT_0 + 2)) {
            if (result == WAIT_OBJECT_0 + 2 && !FindNextChangeNotification(events[2])) {
                FindCloseChangeNotification(events[2]);
                countHandles = 2;
            }
            ReadSettings();
            EnumWindows(VisitWindow, FALSE);
        } else if (result == WAIT_OBJECT_0 + countHandles) {
            // Yield to the stop and settings events between message batches.
            for (int count = 0; count < 64 &&
                 PeekMessageW(&message, nullptr, 0, 0, PM_REMOVE); ++count) {
                DispatchMessageW(&message);
            }
        } else {
            break;
        }
    }

    if (countHandles == 3) FindCloseChangeNotification(events[2]);
    if (move) {
        UnhookWinEvent(move);
    }
    if (show) {
        UnhookWinEvent(show);
    }
    EnumWindows(VisitWindow, TRUE);
    return 0;
}

}  // namespace

BOOL Wh_ModInit() {
    if (!IsBrowserProcess()) {
        return FALSE;
    }
    g_stop = CreateEventW(nullptr, TRUE, FALSE, nullptr);
    g_refresh = CreateEventW(nullptr, FALSE, FALSE, nullptr);
    if (g_stop && g_refresh) {
        g_worker = CreateThread(nullptr, 0, WatchWindows, nullptr, 0, nullptr);
    }
    if (g_worker) {
        return TRUE;
    }
    if (g_refresh) {
        CloseHandle(g_refresh);
    }
    if (g_stop) {
        CloseHandle(g_stop);
    }
    return FALSE;
}

void Wh_ModSettingsChanged() {
    SetEvent(g_refresh);
}

void Wh_ModUninit() {
    SetEvent(g_stop);
    WaitForSingleObject(g_worker, INFINITE);
    CloseHandle(g_worker);
    CloseHandle(g_refresh);
    CloseHandle(g_stop);
}