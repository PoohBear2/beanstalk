#!/bin/zsh
# render.sh <html> <png> <width> <height> : exact-pixel PNG from an HTML file with headless Chrome.
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 --window-size=$3,$4 --screenshot="$2" "file://${1:A}" >/dev/null 2>&1
