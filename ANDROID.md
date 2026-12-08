# SARUS en Android (Google Play)

Primera versión: el juego web de siempre, empaquetado con **Capacitor 9** en una app Android nativa. Todo va dentro del paquete (modelos, música, fuentes, efectos), así que **funciona sin conexión** y no hay servidores ni datos que salgan del teléfono.

## Qué hay
- `capacitor.config.json`: identificador de la app (`com.visualnexusberlin.sarus`, **definitivo tras la primera subida a Play**) y nombre.
- `android/`: proyecto Android. Pantalla completa apaisada, sin barras del sistema, pantalla siempre encendida, mando opcional, WebGL 2 obligatorio. Target SDK 37 (Play exige 36 o más).
- `npm run build:android`: genera `www/` (como `dist/`, sin `single.html`).
- `npm run android:sync`: `www/` + copia al proyecto Android.
- `privacidad.html`: política de privacidad ES/EN. Se publica también en la web (Firebase) para enlazarla en la ficha de Play.
- `store/play_icon_512.png`: icono de la ficha (rayo dorado sobre negro), provisional.
- `.github/workflows/android.yml`: en cada push a `android/**` o `claude/google-play**` compila el **APK de prueba** y el **AAB para Play**, y los deja para descargar en la pestaña Actions.

## Probar en un móvil
1. GitHub → Actions → «Android SARUS» → última ejecución → descargar `sarus-N-apk-prueba`.
2. Pasar el `.apk` al móvil y abrirlo (Android pedirá permitir «instalar apps desconocidas»).

## Compilar en el ordenador (opcional)
Node 24, JDK 21 y Android Studio. `npm ci && npm run android:sync && npm run android:open`, y Run en Android Studio.

## Firma para Play
Play App Signing guarda la clave de la app; tú solo necesitas una **clave de subida** (upload key):
```
keytool -genkeypair -v -keystore sarus-upload.jks -alias sarus -keyalg RSA -keysize 4096 -validity 10000
```
Guárdala fuera del repositorio con copia de seguridad. Para que GitHub firme el AAB, añade en Settings → Secrets → Actions:
`SARUS_UPLOAD_KEYSTORE_B64` (`base64 -i sarus-upload.jks`), `SARUS_UPLOAD_STORE_PASSWORD`, `SARUS_UPLOAD_KEY_ALIAS` (`sarus`), `SARUS_UPLOAD_KEY_PASSWORD`.
En local: `android/keystore.properties` con `storeFile`, `storePassword`, `keyAlias`, `keyPassword` (ignorado por git).

## Pendiente
- Versión Lite gratuita + completa de pago: segunda app (`…sarus.lite`) con menos fases; aún no hecha.
- Tamaño: ~127 MB de contenido, sobre todo `ships45.glb` (62 MB, flota completa). Comprimir la flota o dejar fuera la completa en móvil lo bajaría a la mitad.
- Rendimiento en móvil: ver la auditoría de noviembre (naves con muchos materiales, `?nolog`).
