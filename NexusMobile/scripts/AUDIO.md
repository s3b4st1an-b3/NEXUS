# Audio de Ghost Survivor — Ascension

El juego reproduce las ocho composiciones MP3 y los 37 efectos WAV incluidos en el kit Nexus Ascension Assets V3 suministrado con el proyecto. Su README identifica estas pistas como síntesis original y solicita el crédito «Creado por Sebastian Bedoya Valencia». Los efectos cubren hechizos, ataques de guardianes, pasos dimensionales, recogida de objetos, menús y resultados.

Las ocho texturas adicionales de ambiente son composiciones procedurales originales de este proyecto. El generador combina osciladores, gotas y ruido filtrado con una semilla reproducible. No utiliza grabaciones externas. Los bucles son archivos AAC-LC estéreo a 32 kHz de doce segundos, mezclados independientemente de la música.

| Escena | Música | Ambiente |
| --- | --- | --- |
| Menú | menu.mp3 | Aire suspendido |
| Bosque | bosque.mp3 | Hojas y grillos |
| Cementerio | cementerio.mp3 | Viento |
| Castillo | castillo.mp3 | Antorchas |
| Cavernas | cavernas.mp3 | Gotas |
| Reino infernal | infernal.mp3 | Brasas |
| Dimensión NEXUS | dimension.mp3 | Resonancia |
| Jefe | jefe.mp3 | Retumbo grave |

Desde NexusMobile se pueden reinstalar las pistas del kit y regenerar los ambientes en un entorno virtual Python.

```sh
python -m pip install numpy imageio-ffmpeg
python scripts/score.py
```

Las dependencias de síntesis y FFmpeg intervienen únicamente durante la preparación de los recursos. Flame Audio reproduce los archivos empaquetados en la aplicación. Soundscape controla música, ambiente, volumen general y efectos, con transiciones entre escenas y separación de voces para anticipar ataques peligrosos.
