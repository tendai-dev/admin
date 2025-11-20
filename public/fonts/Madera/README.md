# Madera Font Files

This directory should contain the Madera font files used by the Mukuru components:

- `Monotype-Madera-Regular.otf` (font-weight: 400)
- `Monotype-Madera-Bold.otf` (font-weight: 700)
- `Monotype-Madera-ExtraBold.otf` (font-weight: 800)

**Note:** The application will use fallback fonts (`Helvetica Neue`, `Arial`, `sans-serif`) if these files are not present. The typography will still render correctly, but without the custom Madera font.

To add the fonts:
1. Obtain the Madera font files from your design team or font provider
2. Place the `.otf` files in this directory
3. The fonts will be automatically loaded by the GlobalStyles component

