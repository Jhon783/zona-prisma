# Zona Prisma

Prototipo 3D local de combate contra bots. Abre `index.html` en el navegador para jugar; no necesita servidor, base de datos ni recursos externos.

## Estructura

- `index.html`: estructura del lobby, HUD, controles y carga los módulos.
- `styles.css`: estilos y diseño adaptable a escritorio y móvil.
- `src/main.js`: coordina la partida, el HUD, las compras y los estados de lobby/pausa.
- `src/scene.js`: dibuja el escenario, los personajes, los modelos de armas y equipo recogible y el minimapa.
- `src/renderer.js`: funciones WebGL de bajo nivel para dibujar geometría.
- `src/level.js`: mapas, obstáculos, botín y posiciones iniciales de bots.
- `src/player.js`: movimiento, salud, blindaje y equipamiento del jugador.
- `src/input.js`: teclado, ratón, cámara táctil por deslizamiento y controles en pantalla.
- `src/audio.js`: efectos de disparos, impactos, compras, recargas y eventos de partida con Web Audio.
- `src/weapons.js`: atributos de las armas.

## Modos y controles

- **Isla abierta:** partida de 20 participantes contra bots, sin tienda en el lobby.
- **Duelo por equipos:** gana la primera escuadra que alcance cuatro rondas. Los equipos aparecen en lados opuestos y tienen 15 segundos para comprar antes de cada ronda; también puedes desplegar antes. Los bots mejoran su equipo. Empiezas con $100 y el arma Pulso es gratuita. Cada baja da $100.
- **Blindaje:** en la armería del 4 vs 4 puedes mejorar a 25 ($100), 50 ($200) o 100 ($350); las mejoras cobran solo la diferencia. En la Isla abierta se mantiene el blindaje como botín.
- **Botiquines:** compra pequeños ($100, curan 30) o grandes ($250, curan 90) en la armería; puedes llevar hasta tres en total. El botiquín del suelo es pequeño.
- **Armas y resultados:** el daño por disparo progresa de calibre bajo a alto; los tiros a la cabeza hacen el doble de daño. Al final del 4 vs 4 aparecen las estadísticas de cada aliado y enemigo (bajas, asistencias, muertes y armas usadas); ambos modos conservan el resumen personal y el botón para volver al lobby.
- **Botín:** las armas aparecen con siluetas propias y el blindaje como chaleco en Isla abierta. En 4 vs 4 no hay armas recogibles en el suelo.
- **Esc:** pausa. Desde ahí puedes continuar o salir; salir abre una pregunta de motivo antes de volver al lobby. El comentario no se envía ni se guarda.
- **Móvil:** usa los botones en pantalla para moverte, saltar, disparar, recargar, curarte e interactuar; desliza sobre la partida para girar la cámara y apunta manualmente. No hay autoapuntado. El lobby muestra al personaje elegido en una escena 3D.
- **Sonido:** efectos sintetizados para disparos, impactos, bajas, recargas, curación, botín, compras y cierre de zona; el navegador los activa con la primera interacción.
- **WASD**, **Espacio**, **Shift**, **E**, **Q**, **R**, **1/2** y clic izquierdo/derecho: movimiento, salto, correr, vehículo, botiquín, recarga, cambio de arma, disparo y apuntado.
