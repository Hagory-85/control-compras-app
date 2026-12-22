# Software control compras para iPad y iPhone

Es una app web, como la del Gestor Hogar: se instala desde Safari, funciona sin internet y trabaja con tu misma `compra.db` de iCloud Drive.

## 1. Publicarla (una vez)

1. En github.com, *New repository* → nombre `control-compras-app` → **Public** → *Create*.
2. *Add file → Upload files* → arrastra **todos los archivos de esta carpeta** → *Commit changes*.
3. *Settings → Pages* → *Deploy from a branch*, rama `main`, carpeta `/ (root)` → *Save*.
4. Al minuto o dos está en `https://TU-USUARIO.github.io/control-compras-app/`.

Ahí solo se publica el programa. **No subas `compra.db` ni la carpeta `pdfs`.**

## 2. Instalarla

Abre esa dirección en **Safari** → **Compartir** → **Añadir a pantalla de inicio**. Ábrela una vez con internet.

## 3. Usarla

1. En el PC, *Datos → Abrir o crear base de datos* y créala en iCloud Drive, por ejemplo en `iCloud Drive\Compra\compra.db`.
2. En el móvil, **Abrir** → iCloud Drive → `Compra` → `compra.db`.
3. Trabaja: añade tickets, haz la lista, marca lo que metes en el carro. Todo queda guardado en el móvil.
4. **Guardar** (se pone amarillo si hay cambios) → *Guardar en Archivos* → `Compra` → **Reemplazar**.

Si iCloud te deja `compra 2.db`, no pasa nada: el PC lo une solo.

Para que el móvil vea lo que has cambiado en el PC, pulsa **Abrir** otra vez y elige `compra.db`. Se une con lo que tengas en el móvil.

## Precios

Los de Mercadona se piden desde el propio móvil. Consum puede no dejar consultar desde el navegador; entonces trae sus precios con el PC
(o con el móvil por la Wi-Fi de casa) y llegarán con `compra.db`.

## Actualizar

Sube a GitHub todos los archivos de la versión nueva y abre la app con internet.
