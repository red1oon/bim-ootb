#!/usr/bin/env bash
# ⚠ DO NOT REMOVE — W-NWD-R4 (prompts/NWD_PRIOR_ART.md §NWD-R4). Builds the stream-dump / node-table tool against a LOCAL COPY of NwcIO
# (MIT, IOExtend / mahach666, pinned v0.22.0 = bf51cf9). The copy gets ONE added line (InternalsVisibleTo this tool) so it can reach NwcIO's
# internal container classes; nothing is pushed to NwcIO. Offline: the restore uses an empty package source (NwcIO has no package references).
# usage: NWCIO_SRC=<NwcIO checkout> WORK=<build dir> bash build.sh     -> prints the path of the built executable
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
SRC=${NWCIO_SRC:-$HOME/.cache/rvt_bridge/src/NwcIO-0.22.0}; WORK=${WORK:-$HOME/.cache/rvt_bridge/work/nwd_r4_dump}
export DOTNET_ROOT=${DOTNET_ROOT:-$HOME/.dotnet} PATH=$HOME/.dotnet:$PATH DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_EnableDiagnostics=0
mkdir -p "$WORK/dump" "$WORK/emptysrc"
if [ ! -d "$WORK/NwcIO_copy" ]; then
  cp -r "$SRC/src/NwcIO" "$WORK/NwcIO_copy"; rm -rf "$WORK/NwcIO_copy/bin" "$WORK/NwcIO_copy/obj"
  cp "$SRC/Directory.Build.props" "$SRC/Directory.Packages.props" "$SRC/global.json" "$WORK/"
  sed -i 's#<InternalsVisibleTo Include="NwcIO.Tests" />#<InternalsVisibleTo Include="NwcIO.Tests" /><InternalsVisibleTo Include="dump" />#' "$WORK/NwcIO_copy/NwcIO.csproj"
fi
cp "$HERE/Program.cs" "$HERE/Tree.cs" "$HERE/dump.csproj" "$WORK/dump/"
cd "$WORK/dump"
dotnet restore --source "$WORK/emptysrc" >/dev/null
dotnet build -c Release --no-restore 2>&1 | grep -E "error|Build succeeded" || true
echo "$WORK/dump/bin/Release/net10.0/dump"
