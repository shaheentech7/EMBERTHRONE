# Installing Emberthrone

Emberthrone runs on the web with full offline caching (PWA), or as a standalone Windows desktop program (`.exe` Installer + Portable `.exe`).

---

## Option 1: Install Directly From Your Web Browser (Easiest)

No downloads or extra tools required. Works offline after the first visit!

### Windows / Mac / Chromebook (Chrome or Microsoft Edge)
1. Open Emberthrone in **Chrome** or **Microsoft Edge**.
2. Click the green **"Download / Install"** button on the top-right of the Home Hub (or **"Get App"** on the center card).
3. Click **"Install App Now"** (or the install icon in your address bar).
4. Emberthrone opens in its own app window and pins to your Desktop / Start Menu.

### Android (Chrome / Edge)
1. Open Emberthrone in **Chrome**.
2. Tap **"Download / Install"** → **"Install App Now"** (or browser menu `⋮` → **Add to Home screen**).

### iPhone / iPad (Safari)
1. Open Emberthrone in **Safari**.
2. Tap **Share** (`□↑`) → **Add to Home Screen**.

---

## Option 2: Build the Windows Desktop Program (`.exe` Installer & Portable)

Run these commands from your Emberthrone project folder on Windows 10 or Windows 11 (requires **Node.js 20+** from https://nodejs.org):

1. **Install dependencies:**
   ```cmd
   npm install
   ```
2. **Test the desktop window locally:**
   ```cmd
   npm run electron:dev
   ```
   *(Includes splash screen, saved window size/position, `F11` fullscreen toggle, and automatic local backups.)*
3. **Build the Windows installer & portable `.exe`:**
   ```cmd
   npm run dist
   ```

When finished, open the **`release/`** folder inside your project:
- **`Emberthrone Setup 1.0.0.exe`** — Standard Windows installer (adds Start Menu + Desktop shortcut + uninstaller).
- **`Emberthrone 1.0.0.exe`** — Portable single-file `.exe` (no installation needed).

---

## Accounts & Saving Your World

- **Play Casually (Guest):** Starts immediately with zero sign-up. Progress is saved in `localStorage` and backed up in IndexedDB automatically.
- **Sign In with Name and Password:** Create a unique Ruler Name (`3–20` letters, numbers, or `_`) and Password (`8+` characters). **No email, phone number, or Google login is needed.**
- **Recovery Code:** Save your one-time `XXXX-XXXX-XXXX-XXXX` Recovery Card image right after sign-up in case you forget your password.
- **Cloud Backups:** Up to the last 5 cloud save snapshots per world are kept automatically under **My Worlds → Restore an older save**, alongside local JSON export/import in **Settings**.
