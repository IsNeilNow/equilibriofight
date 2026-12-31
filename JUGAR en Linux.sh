#!/bin/bash
# Abre el juego en su propia ventana, con Chrome, Chromium, Edge o Brave, y pide la tarjeta gráfica de alto rendimiento.
# No instala nada.
carpeta="$(cd "$(dirname "$0")" && pwd)"
juego="$carpeta/JUGAR.html"
if [ ! -f "$juego" ]; then
  echo "No encuentro JUGAR.html junto a este archivo. Descomprime las dos partes en la misma carpeta."
  exit 1
fi
# En las portátiles con dos tarjetas, la buena se pide así.
export DRI_PRIME=1
if command -v nvidia-smi >/dev/null 2>&1; then export __NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia; fi
for navegador in google-chrome google-chrome-stable chromium chromium-browser microsoft-edge microsoft-edge-stable brave-browser; do
  if command -v "$navegador" >/dev/null 2>&1; then
    exec "$navegador" --user-data-dir="${XDG_DATA_HOME:-$HOME/.local/share}/EquilibrioFight" --start-maximized \
      --force_high_performance_gpu --ignore-gpu-blocklist --enable-gpu-rasterization --autoplay-policy=no-user-gesture-required --no-first-run --no-default-browser-check "$juego"
  fi
done
exec xdg-open "$juego"
