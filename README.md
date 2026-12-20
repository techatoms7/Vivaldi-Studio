# Vivaldi Studio · 0.1 preview

A local UI mod for Vivaldi on Windows. Start with **Classic** and a vertical tab bar. Press **Ctrl + Alt + Shift + V** in the browser window to open Studio. Changes apply immediately. If Vivaldi blocks a separate popup, Studio uses an in-window dialog. No background service, external downloads or telemetry.

**Preview status** · Tested with JavaScript logic checks and a simulated browser UI. The Windows installer, real Vivaldi selectors, drag targets, popups and third-party mod compatibility still need live testing. Try a separate standalone Vivaldi installation first. A separate profile under the same installation shares the modified UI.

## Installation

1. [Download the preview ZIP](https://github.com/techatoms7/Vivaldi-Studio/archive/refs/heads/studio-preview.zip) and extract it. Review the script before installing. It runs inside Vivaldi's privileged interface.
2. In Vivaldi, choose a left or right tab bar and turn off **Settings → Tabs → Tab Features → Pinned Tabs → Show Pinned Tabs at Full Width**. Set a theme background and enable its display behind the tab bar. Create a named stack with at least two tabs to try folders.
3. Exit all Vivaldi processes. Open PowerShell in the extracted folder containing Studio.ps1 and run

   ```powershell
   .\Studio.ps1
   ```

   For a standalone copy use the exact folder containing vivaldi.exe, for example

   ```powershell
   .\Studio.ps1 -Application 'D:\Browsers\Vivaldi\Application'
   ```

4. Restart Vivaldi and press **Ctrl + Alt + Shift + V**. The status line at the bottom reports sidebar, pins and detected stack shortcuts. If your existing CSS already changes pinned positioning or toolbar geometry, test with those rules disabled before combining them.

The installer copies vivaldi-studio.js alongside the current version's resources\vivaldi\window.html and adds one script tag before the closing body tag. It backs up changed HTML beside the original. Existing profile CSS, Windhawk settings and Zen files are left alone. Browser updates can replace window.html. Check compatibility and rerun the installer after an update.

**Manual installation** · With Vivaldi closed, back up the version's window.html, copy vivaldi-studio.js into that directory, and put `<script src="vivaldi-studio.js"></script>` once before `</body>`. Use this method if local PowerShell policy blocks scripts.

## Controls

- **Classic** keeps the toolbar across the top. **Zen** experimentally positions the address toolbar over the sidebar and hides its separate search and extensions containers. Widen the sidebar if buttons don't fit. **Compact** narrows the sidebar to 54 px until hover or keyboard focus.
- **Essentials** styles native pinned tabs. Set 0 for automatic wrapping or 1–12 for a visible row target. For eight pins, two rows can fit four per row if space permits. Narrow windows scroll instead of shrinking icons further. The 45% window-height limit keeps regular tabs accessible.
- **Stack folders** mirrors recognized stacks in the active workspace. Click a tile to show its tabs below the complete row. Click a title to activate the tab. A single stack spans the width. Use native stacks for dragging, renaming and closing. Names fall back to the first tab title. No extra tab records are stored. The grid relies on Vivaldi exposing group metadata through the browser UI. Missing metadata means missing shortcuts.
- **Glass** blends the browser theme behind the toolbar and sidebar. Opaque parent layers can reduce the effect. No Windows desktop Acrylic or Windhawk integration is bundled.
- **Reset defaults** restores the Studio preset. **Enable Studio** switches its changes off without removing the keyboard shortcut. Preferences use browser UI local storage.

## Recovery

Close Vivaldi and run `.\Studio.ps1 -Uninstall` with the same optional -Application path. This removes the exact Studio tag and matching script. If necessary, remove that tag manually or restore the matching same-version window.html.studio-*.original backup after checking for later customizations. Never restore an older version's HTML to a newer browser.

## Verification

Run `node test.cjs` for layout, grouping and preference checks. For live testing check startup, tab drag and drop, stack switching, workspace isolation, address suggestions, maximizing, fullscreen, switching presets and uninstall. If any geometry breaks, turn off the matching section or switch back to Classic.
