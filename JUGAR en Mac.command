#!/bin/bash
# Abre el juego en su propia ventana, con Chrome, Edge o Brave, y pide la tarjeta gráfica de alto rendimiento.
# No instala nada. La primera vez, macOS puede pedir permiso: clic derecho sobre este archivo → Abrir.
carpeta="$(cd "$(dirname "$0")" && pwd)"
juego="$carpeta/JUGAR.html"
if [ ! -f "$juego" ]; then
  echo "No encuentro JUGAR.html junto a este archivo. Descomprime las dos partes en la misma carpeta."
  read -r -p "Pulsa Entrar para salir. " _
  exit 1
fi
for app in "Google Chrome" "Microsoft Edge" "Brave Browser" "Chromium"; do
  for sitio in "/Applications" "$HOME/Applications"; do
    if [ -d "$sitio/$app.app" ]; then
      open -na "$sitio/$app.app" --args --user-data-dir="$HOME/Library/Application Support/EquilibrioFight" --start-maximized \
        --force_high_performance_gpu --ignore-gpu-blocklist --enable-gpu-rasterization --autoplay-policy=no-user-gesture-required --no-first-run --no-default-browser-check "$juego"
      exit 0
    fi
  done
done
open "$juego"
