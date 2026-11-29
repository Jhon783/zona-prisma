# Zona Prisma

Prototipo 3D de combate contra bots. La pantalla de cuenta usa Firebase Authentication y Cloud Firestore, por lo que necesita Internet y debe servirse desde un dominio HTTP/HTTPS; no abras `index.html` directamente como archivo local.

Para probarlo localmente, desde la raíz del proyecto ejecuta `python -m http.server 8000` y abre `http://localhost:8000`. Firebase permite `localhost` para desarrollo. El sitio público se publica en GitHub Pages.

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
- `src/firebase-config.js`: configuración pública de Firebase para la app web.
- `src/auth.js`: acceso, perfiles, consentimiento y reservas de apodos.
- `firestore.rules`: reglas de seguridad para perfiles privados y apodos únicos.
- `terms.html` y `privacy.html`: borradores informativos de los textos legales.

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

## Cuentas y datos

- Acceso disponible con correo/contraseña, Google o como invitado. El invitado puede vincular Google o correo más adelante para conservar el UID y el progreso futuro.
- Facebook está pendiente de una app de Meta y de configurar su App ID y App Secret directamente en Firebase Console. No introduzcas el secreto en el repositorio ni en el chat.
- Para habilitar Facebook: crea una app en Meta, agrega el producto Facebook Login y registra `https://zona-prisma.firebaseapp.com/__/auth/handler` como URI de redirección OAuth válida; después activa el proveedor en Firebase Authentication con el App ID y App Secret y cambia `facebookEnabled` a `true` en `src/firebase-config.js`.
- Se exige declarar tener al menos 18 años. Se guarda un rango de edad, no la fecha de nacimiento. Nombre real, género, país y ciudad son opcionales.
- Firebase Authentication gestiona el acceso. El perfil se guarda en Firestore en `southamerica-east1`; las reglas de producción están en `firestore.rules`.
- Antes de permitir escrituras, publica las reglas de Firestore en Firebase Console (Build → Firestore Database → Rules) o, con Firebase CLI autenticada, ejecuta `firebase deploy --only firestore:rules`.
- Los términos y la política son borradores, no asesoría legal. El correo público de soporte está incluido; revisa ambos textos legalmente antes de un lanzamiento comercial.
- El filtro de apodos es inicial; no es una herramienta de moderación exhaustiva.
