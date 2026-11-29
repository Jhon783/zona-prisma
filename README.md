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
- **Duelo por equipos:** tras elegir el modo en el lobby, entra a la armería para comprar el arma inicial; empiezas con $100, el arma Pulso es gratuita y cada baja da $100.
- **Botín:** las armas aparecen con siluetas propias, el blindaje como chaleco y los botiquines como bolsas médicas.
- **Esc:** pausa. Desde ahí puedes continuar o salir; salir abre una pregunta de motivo antes de volver al lobby. El comentario no se envía ni se guarda.
- **Móvil:** usa los botones en pantalla para moverte, saltar, disparar, recargar, curarte e interactuar; desliza sobre la partida para girar la cámara y apunta manualmente. No hay autoapuntado. El lobby muestra al personaje elegido en una escena 3D.
- **Sonido:** efectos sintetizados para disparos, impactos, bajas, recargas, curación, botín, compras y cierre de zona; el navegador los activa con la primera interacción.
- **WASD**, **Espacio**, **Shift**, **E**, **Q**, **R**, **1/2** y clic izquierdo/derecho: movimiento, salto, correr, vehículo, botiquín, recarga, cambio de arma, disparo y apuntado.
