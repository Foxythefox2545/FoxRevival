# DFO package format — version 1

DFO (Device Fox Object) is a ZIP-based application bundle for the FoxRevival Android simulator. A `.dfo` package is not an APK, ROM, or firmware image.

## Package layout

```text
Example.dfo
├── manifest.json
├── icon.png                 # optional
└── app/
    ├── index.html
    ├── style.css
    └── app.js
```

## Required manifest

```json
{
  "format": "DFO",
  "formatVersion": 1,
  "id": "com.example.hello",
  "name": "Hello Fox",
  "version": "1.0.0",
  "entry": "app/index.html"
}
```

The `id` must contain only letters, digits, dots, underscores, and hyphens. The entry must be inside `app/`.

## Build a package

From the repository root, run:

```powershell
python DFO/package_dfo.py DFO/Examples/HelloFox
```

This creates `DFO/Examples/HelloFox.dfo`. Transfer it to the Android device, open FoxRevival → DFO apps → Install a .dfo package, and select the file.

## Runtime and safety

- Packages are extracted into the app's private storage; they are not installed as Android apps.
- The installer rejects absolute paths, traversal paths, malformed manifests, packages over 20 MB, and archives containing more than 300 entries.
- DFO content is served from a dedicated local HTTPS-style origin. File/content access is disabled in the simulator WebView.
- The native JavaScript bridge is removed while a DFO app is running.
- DFO apps do not receive direct access to calls, SMS, contacts, SIM, files outside their package, or Android settings.
- Only install DFO packages from sources you trust.

## Current limitations

This is an early DFO v1 runtime. Apps are HTML/CSS/JavaScript experiences. It is not a full Windows Mobile firmware emulator and cannot flash or replace a phone operating system.
