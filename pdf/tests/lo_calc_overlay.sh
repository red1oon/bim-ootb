#!/bin/sh
# lo_calc_overlay.sh [dir] - LibreOffice CALC for W-PDF-STANDALONE (SHEET_FRONT_DOOR §38 D2) on a machine that has LibreOffice Writer only, WITHOUT root and WITHOUT touching the installed copy.
# Why: this machine has libreoffice-writer / -math but not libreoffice-calc, so `soffice --convert-to fods x.xlsx` says "source file could not be loaded" for ANY spreadsheet. The one-line fix is
#   `sudo apt install libreoffice-calc`; this script is the no-root way: it copies the installed LibreOffice into <dir>/lo (about 260 MB), unpacks the distro's own libreoffice-calc packages (same
#   version, `apt-get download`, nothing installed) over the copy, and points the copy's own bootstrap at itself. Debian / Ubuntu only (apt-get, dpkg-deb). Nothing is committed; <dir> may be deleted at will.
# Use:  sh pdf/tests/lo_calc_overlay.sh /tmp/lo_calc_overlay      then the witness finds it by itself (PDFSTANDALONE_LO_OVERLAY=<dir> if elsewhere, or PDFSTANDALONE_SOFFICE=<soffice> for a real install).
set -e
OV=${1:-/tmp/lo_calc_overlay}; DL="$OV/debs"; rm -rf "$OV"; mkdir -p "$DL" "$OV/root" "$OV/libs" "$OV/registry"
cp -r /usr/lib/libreoffice "$OV/lo"
( cd "$DL" && for p in libreoffice-calc libreoffice-uiconfig-calc liborcus-0.18-0 liborcus-parser-0.18-0 libetonyek-0.1-1 libmwaw-0.3-3 libodfgen-0.1-1 librevenge-0.0-0 libwps-0.4-4 lp-solve; do apt-get download "$p" >/dev/null; done )
for d in "$DL"/*.deb; do dpkg-deb -x "$d" "$OV/root"; done
cp -r "$OV/root/usr/lib/libreoffice/." "$OV/lo/"                      # calc's libraries, share/calc, share/.registry/calc.xcd, the UI config
find "$OV/root" -name '*.so*' -not -path '*/libreoffice/*' -exec cp -a {} "$OV/libs/" \;   # orcus, mwaw, etonyek, lpsolve ... (run with LD_LIBRARY_PATH=<dir>/libs)
cp -rL /etc/libreoffice/registry/. "$OV/registry/" 2>/dev/null || true; cp "$OV/lo/share/.registry/calc.xcd" "$OV/registry/"
sed -i "s|BRAND_BASE_DIR=file:///usr/lib/libreoffice|BRAND_BASE_DIR=file://$OV/lo|; s|file:///etc/libreoffice/registry|file://$OV/registry|g" "$OV/lo/program/fundamentalrc"
echo "lo_calc_overlay: $OV/lo/program/soffice  (LD_LIBRARY_PATH=$OV/libs)"
