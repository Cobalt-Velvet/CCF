# Clock, Calendar, Fetch

A simple Wallpaper Engine web wallpaper for late-night dev. A large clock and calendar on the left, a neofetch-style system panel on the right.

## Features

- Digital clock (12-hour) and monthly calendar in Korean
- neofetch-style panel: ASCII art logo, system info, and a 16-color palette
- System info auto-detected once on load: OS, display resolution, GPU, CPU core count, locale
- Editable from Wallpaper Engine properties — title, accent color, logo color, ASCII art, and each info row
- Empty rows are hidden; `{os}` `{display}` `{cores}` `{gpu}` `{locale}` `{timezone}` tokens are replaced with detected values

## Notes

- Static specs that the browser can't read (CPU model, memory, disk) are plain editable defaults.
- `Locale` reflects the embedded browser language (usually `en-US`), not the Windows system locale.
- To change the ASCII art from properties, separate lines with `\n`. Leave it empty for the default logo.
- To set a custom logo as the default, edit the `asciiArt` array in `script.js`.

## Install

Drop the folder into Wallpaper Engine, or copy it to your `myprojects` directory and open it in the editor.

## Files

- `index.html` — markup
- `styles.css` — layout and theme
- `script.js` — clock, calendar, detection, rendering
- `project.json` — Wallpaper Engine properties
- `preview.jpg` — workshop thumbnail


<img width="1917" height="1032" alt="preview" src="https://github.com/user-attachments/assets/7520e5b5-20a7-4617-9672-2d3dad6d54ee" />
