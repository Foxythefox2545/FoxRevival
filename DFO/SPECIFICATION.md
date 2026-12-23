# DFO package format — draft 0.1

A `.dfo` file is a ZIP archive containing a FoxRevival app manifest and web assets. It is not an Android APK and cannot access Android APIs directly.

## Required files

```text
Example.dfo
├── manifest.json
├── icon.png
└── app/
    ├── index.html
    ├── style.css
    └── app.js
```

## Manifest example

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

## Security rules

- Treat package contents as untrusted.
- Validate the manifest and reject missing or invalid required fields.
- Reject absolute paths and `..` path traversal entries during extraction.
- Run app content in an isolated WebView with file access disabled.
- Do not expose Android JavaScript bridges to third-party DFO apps by default.
- Do not grant direct access to contacts, calls, SMS, storage, or device settings.

The first simulator preview does not yet install or execute DFO packages.
