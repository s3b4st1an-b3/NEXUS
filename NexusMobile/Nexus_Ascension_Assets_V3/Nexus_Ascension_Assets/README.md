# NEXUS: Ghost Survivor — ASCENSION / Asset kit v3

Kit procedimental original para iteración de arte 2D; sprites con celdas exactas, texturas, efectos, interfaz y audio sintetizado. No es un juego ejecutable ni un pack comercial pintado a mano.

## Integración
1. Haz una copia del proyecto actual. Conserva el Gengar existente y sus sprites; este kit no incluye un nuevo protagonista.
2. Copia solamente las carpetas que uses al directorio de assets Flutter. Excluye `references`, `previews` y recursos sin uso del APK. Registra rutas en `pubspec.yaml`.
3. Lee `manifest.json`: PNG RGBA, tiras horizontales sin margen, frame 0 a la izquierda. Poderes: 128×128, 16 frames, tres variantes por habilidad. Efectos: 128×128, 16 frames. Pickups: 48×48, 12 frames. Enemigos: 64×64, 12 frames por estado. Jefes: 128×128, 16 frames por estado. Enemigos y jefes son poses estilizadas frontales; no tienen sets completos de orientación.
4. Flame: configura SpriteAnimationData.sequenced con amount, stepTime=frame_ms/1000, textureSize y loop según los metadatos; usa FilterQuality.none para pixel art. Respeta el anchor y rota los proyectiles según su dirección (arte base hacia la derecha). Usa hitboxes independientes de la ilustración. No escales todos los efectos al tamaño de la pantalla.
5. Los paneles tienen margen nine-slice de 23 px; escala bordes y esquinas por separado. Los tiles de suelo de 32 px y los props de 64 px están en atlas distintos. No son mapas ni incluyen autotiling, colisiones o Tiled. Los previews muestran composiciones orientativas. Las capas del menú son de 640×360, con sugerencias de parallax.
6. Los WAV de SFX son mono a 44.1 kHz. La música MP3 estéreo es original, sintetizada por código; son bucles musicales cortos, no una banda sonora orquestal. Configura bucle y comprueba posibles pausas por padding MP3. Normaliza mezcla, evita stacking y respeta el volumen.
7. No se han integrado ni probado estos assets en tu proyecto. No contiene APK, PWA, QR ni URL de publicación; Codex debe generarlos y verificarlos.
8. Los mockups anteriores son referencias visuales, no recursos de producción. Revisa las licencias y permisos de cualquier material de terceros antes de publicar.

## Crédito solicitado en el videojuego
Creado por Sebastian Bedoya Valencia

## Rendimiento
Carga solo recursos necesarios por mundo. Reutiliza instancias, baja partículas y usa perfiles gráficos. Los previews y referencias NO deben incluirse en el build.
