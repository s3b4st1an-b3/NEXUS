# Ascension 3.0 · Rediseño e integración

La compilación web se encuentra en `releases/web` y en `../public/ghost-survivor`. El botón Jugar ahora de la página NEXUS apunta a `/ghost-survivor/index.html`. Para reproducir la compilación desde NEXUS, ejecutar `NexusMobile/scripts/release.ps1 -Web` en PowerShell.

El menú usa las seis capas de paisaje del pack V3. El arsenal comparte estadísticas, efectos y simulación con la partida y permite explorar tres grados por habilidad. Las preferencias y el progreso conservan la clave de guardado de la primera versión.

El 3 de diciembre de 2026 pasaron las cinco pruebas de Flutter y la prueba de navegador en Edge con teclado, entrada táctil emulada, pausa, reanudación y recarga sin conexión. También se comprobó el equipamiento de Hipnosis y la vista previa de su evolución. Quedan pendientes la prueba en teléfonos físicos, la distribución pública y la comprobación del QR desde un móvil.

## Fase 2 · Combate, mundos y rendimiento

Boss Rush reinicia la posición inicial, proyectiles, peligros y efectos persistentes al cambiar de arena. Cada simulación usa pasos fijos de 30 o 60 Hz según el ajuste de gráficos. El acumulador conserva el tiempo sobrante entre fotogramas y limita la recuperación a cuatro pasos para evitar sobrecargar un dispositivo que ya se ha ralentizado.

Las siete pruebas de Flutter incluyen el cambio de arena en Boss Rush, 90 combinaciones de mundo y semilla para la aparición de guardianes y una simulación de supervivencia de veinte minutos. En Edge se abrió y jugó brevemente en cada mundo en Entrenamiento. La prueba web también comprobó la reapertura y el inicio de una partida sin conexión.

Windows detectó el iPhone por USB. Queda pendiente la prueba de juego en Safari en el teléfono físico.
