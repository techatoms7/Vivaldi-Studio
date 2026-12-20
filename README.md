# Vivaldi Studio · Windhawk Edition 0.2.1

[Download the Windows preview](https://github.com/techatoms7/Vivaldi-Studio/archive/refs/heads/windhawk-edition.zip) · [Windhawk source](vivaldi-studio.wh.cpp) · [Browser companion](vivaldi-studio.js)

Two independently removable components. Windhawk requests a Windows material for eligible Vivaldi windows. The companion styles the browser UI and adds an in-window settings dialog with an optional separate window. It uses the original preview's preferences. No listening port, scheduled task or remote script.

**Start with Classic, a vertical sidebar and a standalone Vivaldi installation.** This preview has not been verified inside a live Vivaldi or Windhawk session. Profiles sharing one installation share the modified UI files. The native mod can apply to all Vivaldi installations targeted by Windhawk.

## If Studio does not open

Windhawk controls Windows backdrops only. Install the companion below, even if you already compiled the mod. To update from 0.2.0, extract a fresh copy, exit Vivaldi completely and run `.\Studio.ps1 -Launch`. The Windhawk component is unchanged.

Click **Studio** on the address toolbar or look at the bottom right if the toolbar is absent. The settings dialog no longer requires an external popup. You can still choose **Open in separate window**. If focus is inside a webpage, click the address field before using **Ctrl + Alt + Shift + V**.

If the button is missing, run `.\Studio.ps1 -Check` from the new download while Vivaldi is running. The check reads the installation path, version, script hash and tag count without modifying files. Expected output is **True**, **True**, **1**. For multiple installations pass the actual -Application path. Matching files alone cannot verify script execution.

## 1 · Install the browser companion

1. Extract the ZIP. Review the script before installing. It runs inside Vivaldi's privileged interface. In Vivaldi, choose a left or right tab bar, turn off **Show Pinned Tabs at Full Width**, and create a named stack containing at least two tabs.
2. Exit Vivaldi completely. In PowerShell in the extracted folder run `.\Studio.ps1`. To select a specific installation use `.\Studio.ps1 -Application 'D:\Browsers\Vivaldi\Application'`, pointing at the directory containing vivaldi.exe.
3. The installer backs up changed window.html, adds one script tag in the version's resources\vivaldi directory, and copies the companion there. It also initializes **Documents → Vivaldi Studio → backdrop.txt**. Keep the extracted folder for removal and future upgrades.

**After browser updates** use `.\Studio.ps1 -Launch` with Vivaldi closed to check the detected version, repair the script if needed and launch the browser. Include the same -Application path for a standalone install. The normal Vivaldi shortcut does not perform this step. If PowerShell is unavailable, see the manual fallback below.

## 2 · Install the Windhawk component

1. Use Windows 11 22H2 or later with Windows transparency enabled. Disable the older Vivaldi Acrylic Titlebar mod and other mods that change the same DWM material.
2. In Windhawk choose **Create a new mod**, replace the template with the full contents of **vivaldi-studio.wh.cpp**, then compile and enable it. If you installed Studio after enabling the mod, reload the mod.
3. Start Vivaldi. For the first native test turn on **Use Native Window** in Appearance and restart. Look at the title bar over another window. Windows handles native caption buttons in this mode.
4. Press **Ctrl + Alt + Shift + V**. Choose a Windows backdrop and click **Save Windows backdrop**. Select the installer's existing **backdrop.txt** on the first save. The mod watches this folder and applies valid changes without polling. A saved file does not confirm the visible result.
5. To try Vivaldi's own frame, turn off Use Native Window, restart and enable **Try custom frame**. Save the Windows backdrop again. Test **Clear theme backing** with a low theme tint. Revert this switch if the frame becomes solid black or white. The Windows material can remain hidden behind Chromium; theme blur is the reliable visual fallback. Webpage opacity is left alone.

**Windows controls** apply across browser windows. Browser sliders preview immediately. For Windows changes, including reset, click Save separately. Select Original and save to release the backdrop. If the picker is unavailable, turn off **Read Studio backdrop preferences** in Windhawk and use Windhawk's own material and frame settings. The file overrides those settings while reading is enabled. The initial file selects Acrylic on native frames. It contains only seven ASCII characters, e.g. `VS1:1:0`. Material values 0–3 select Original, Acrylic, Mica and Mica Alt. The last digit enables custom frames when 1. No tab data is stored there.

## Browser controls

- **Classic** keeps the toolbar across the top. **Zen** experimentally positions the address toolbar over the sidebar and hides its separate search and extensions containers. Widen the sidebar if buttons don't fit. **Compact** narrows the sidebar to 54 px until hover or keyboard focus.
- **Essentials** styles native pinned tabs. Set 0 for automatic wrapping or 1–12 for a visible row target. For eight pins, two rows can fit four per row if space permits. Narrow windows scroll instead of shrinking icons further. The 45% window-height limit keeps regular tabs accessible.
- **Stack folders** mirrors recognized stacks in the active workspace. Click a tile to show its tabs below the complete row. Click a title to activate the tab. A single stack spans the width. Use native stacks for dragging, renaming and closing. Names fall back to the first tab title. No extra tab records are stored. The grid relies on Vivaldi exposing group metadata through the browser UI. Missing metadata means missing shortcuts.
- **Glass** adjusts theme tint and blur. Give the browser a theme background to see the difference. **Compact window buttons** targets Vivaldi's own header.
- **Enable Studio** toggles the browser changes. Save while disabled to also restore native material. The keyboard shortcut remains available.
- **Compatibility** · Existing CSS and Windhawk mods are not rewritten. Modern Menu and Tab Supercharge are separate and untested here. Disable overlapping grid or toolbar rules temporarily if you see duplicate spacing or missed clicks.

## Manual fallback and removal

With Vivaldi closed, back up window.html, copy vivaldi-studio.js into the same directory and insert `<script src="vivaldi-studio.js"></script>` once before `</body>`. Use Windhawk's own settings if the preference file is absent.

Disable the Windhawk mod to restore captured backdrops. With Vivaldi closed run `.\Studio.ps1 -Uninstall` with the same optional -Application argument. This preserves preferences. For manual recovery remove only the Studio tag and script or restore a matching same-version .original backup after checking for later changes. Do not copy older UI HTML into a new version.

## Checks

Run `node test.cjs` for grid, stack, validation and file bridge tests. Windows CI uses host stubs to compile and link the C++ against Windows SDK libraries. Live checks still needed include Windhawk compilation, frame appearance, settings popup, stack drag targets, workspace isolation, fullscreen and restart.
