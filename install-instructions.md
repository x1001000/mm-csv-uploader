# Chrome Extension Installation Instructions

## Quick Installation

1. **Open Chrome Extensions Page**
   - Type `chrome://extensions/` in your address bar
   - Or go to Chrome Menu → More Tools → Extensions

2. **Enable Developer Mode**
   - Toggle the "Developer mode" switch in the top right

3. **Load the Extension**
   - Click "Load unpacked"
   - Navigate to and select this folder: `/Users/pp/PHIL/mm-data-uploader`
   - Click "Select"

4. **Test the Extension**
   - Go to https://www.macromicro.me/toolbox/chart-builder/line
   - Look for the "📁 上傳 CSV" button
   - Upload the provided `sample.csv` file to test

## Troubleshooting

### Extension not loading
- Make sure all files are in the same directory
- Check that `manifest.json` is present
- Refresh the extensions page and try again

### Upload button not appearing
- Refresh the MacroMicro page
- Check browser console (F12) for error messages
- The button may appear in a fixed position if automatic placement fails

### CSV upload not working
- Ensure your CSV has a date column and at least one numeric column
- Supported date formats: YYYY-MM-DD, MM/DD/YYYY
- Check that numeric values don't contain special characters

## Files in this extension:
- `manifest.json` - Extension configuration
- `content.js` - Main functionality
- `style.css` - UI styling
- `popup.html` - Extension popup
- `popup.js` - Popup logic
- `injected.js` - Chart integration
- `sample.csv` - Test data file