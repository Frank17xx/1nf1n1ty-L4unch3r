# Adding tutorial videos

The launcher reads `tutorials.json` from the repository's `main` branch whenever someone opens **Tutoriales**. New entries appear without rebuilding or releasing the launcher. The last downloaded catalog is kept as an offline fallback.

## Add a video

1. Upload the MP4 and a 16:9 thumbnail image to a public GitHub Release (the existing `Frank17xx/public` repository is fine) and copy their direct download URLs.
2. Add an entry to the `tutorials` array in `tutorials.json`:

```json
{
  "id": "unique-lowercase-id",
  "title": {
    "es-419": "Título en español",
    "en-US": "English title",
    "zh-CN": "简体中文标题",
    "zh-HK": "繁體中文標題"
  },
  "gameLabels": ["PVZ GW 2"],
  "videoUrl": "https://github.com/OWNER/REPOSITORY/releases/download/TAG/video.mp4",
  "thumbnailUrl": "https://github.com/OWNER/REPOSITORY/releases/download/TAG/thumbnail.jpg"
}
```

3. Commit and push the catalog change to `main`. The launcher fetches it the next time a user opens **Tutoriales**. Use `previewUrl` only when you want a muted video preview to autoplay in the card; a thumbnail keeps browsing lighter for users with slower connections.

Use a unique `id` containing only letters, numbers, and hyphens. Video, preview, and thumbnail links must use HTTPS.
