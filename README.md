# 🎁 Amigo Secreto 2026

Miniapp familiar para el sorteo del amigo secreto. Cada participante recibe **su propio enlace privado** por WhatsApp, abre una caja de regalo animada y descubre a quién le regala.

**Participantes:** Sami, Zomer, Naira, Nay, Yeyi, Nayla, Marie, Yusmi (Nay y Nayla son personas distintas).

## Cómo funciona la privacidad

- El sorteo se hace **una sola vez, en tu computadora**, con el generador criptográfico (`crypto.getRandomValues`). Nadie se saca a sí mismo y todos dan y reciben exactamente un regalo.
- Cada persona tiene un **token aleatorio de 128 bits** que va solo en su enlace, después del `#` (esa parte nunca se envía al servidor).
- Lo único que se publica es `data/sorteo.json`: 8 registros **cifrados con AES-256-GCM**, cada uno con una clave derivada de su token. No tiene nombres ni tokens. Sin el enlace no se puede leer nada, y cada enlace abre **únicamente** su registro.
- Los enlaces quedan en `privado/enlaces.txt`, que **no se sube** a GitHub (está en `.gitignore`).
- El script **no muestra en la consola** a quién le toca cada persona.
- El resultado no cambia al recargar o cerrar la página (está guardado cifrado en el sitio), y en el mismo celular la caja aparece ya abierta.

> ⚠️ Quien organiza tiene el archivo `privado/enlaces.txt`, así que técnicamente podría abrir cualquier enlace. Para no arruinarte la sorpresa: abrí **solo el tuyo**.

## Estructura

```
index.html            Página que ve cada participante
css/estilos.css       Estilos (mobile first, navideño)
js/app.js             Caja de regalo, nieve, confeti, descifrado
js/nucleo.js          Sorteo + cifrado (compartido por la web y el script)
generar-sorteo.js     Script local de Node para hacer el sorteo
data/sorteo.json      (se crea con el script) resultados cifrados — se publica
privado/              (se crea con el script) enlaces y tokens — NO se publica
pruebas/              Pruebas del algoritmo y del cifrado
```

## Paso a paso

### 1. Instalar Node.js (una sola vez)

Descargá la versión LTS desde <https://nodejs.org> o, en PowerShell:

```powershell
winget install OpenJS.NodeJS.LTS
```

Cerrá y abrí la terminal y verificá con `node --version` (se necesita 18 o superior).

### 2. Elegir la dirección del sitio

Con GitHub Pages, la dirección será:

```
https://TU-USUARIO.github.io/AmigoSecreto2026/
```

(reemplazá `TU-USUARIO` por tu usuario de GitHub; si el repositorio se llama distinto, usá ese nombre).

### 3. (Opcional) Correr las pruebas

```powershell
node pruebas/test-sorteo.js
```

Verifica 20.000 sorteos, la distribución uniforme, que Nay y Nayla sean distintas, el cifrado y que el archivo público no contenga nombres. También se pueden ver en el navegador abriendo `/pruebas/` en el sitio publicado.

### 4. Hacer el sorteo (una sola vez)

En la carpeta del proyecto:

```powershell
node generar-sorteo.js --url https://TU-USUARIO.github.io/AmigoSecreto2026/
```

Crea `data/sorteo.json` (público, cifrado) y `privado/enlaces.txt` (privado). Si volvés a ejecutarlo, **se niega a repetir el sorteo**.

- ¿Te equivocaste en la URL? Rehacé solo los enlaces, sin cambiar el sorteo:
  ```powershell
  node generar-sorteo.js --solo-enlaces --url https://LA-URL-CORRECTA/
  ```
- ¿Hay que repetir el sorteo sí o sí (por ejemplo, se perdió `privado/`)? Agregá `--forzar`. Los enlaces enviados antes dejan de funcionar.

### 5. Publicar en GitHub Pages

**Opción A — desde la web (sin instalar nada):**

1. En <https://github.com/new> creá un repositorio **público** llamado `AmigoSecreto2026`.
2. Tocá **"uploading an existing file"** y arrastrá: `index.html`, `.nojekyll`, `css/`, `js/`, `data/`, `pruebas/`, `README.md`, `package.json`, `generar-sorteo.js`, `.gitignore`.
   **No subas la carpeta `privado/`.**
3. **Commit changes**.
4. Andá a **Settings → Pages**. En *Source* elegí **Deploy from a branch**, rama **main**, carpeta **/ (root)** y **Save**.
5. En 1–2 minutos el sitio queda en `https://TU-USUARIO.github.io/AmigoSecreto2026/`.

**Opción B — con git:**

```powershell
git init
```
```powershell
git add .
```
```powershell
git commit -m "Amigo Secreto 2026"
```
```powershell
git branch -M main
```
```powershell
git remote add origin https://github.com/TU-USUARIO/AmigoSecreto2026.git
```
```powershell
git push -u origin main
```

(El `.gitignore` ya excluye `privado/`.) Después activá Pages como en el paso 4 de la opción A.

### 6. Probar antes de enviar

Abrí la dirección **sin** `#t=...`: tiene que decir «Abrí el enlace privado que te enviaron por WhatsApp». Así comprobás que el sitio está publicado **sin ver ningún resultado**. No abras los enlaces de otras personas.

### 7. Enviar los 8 enlaces por WhatsApp

Abrí `privado/enlaces.txt`. Para cada persona hay:

- **Enlace** privado.
- **Enlace de WhatsApp** (`https://wa.me/?text=...`): abrilo, elegí el chat de esa persona y enviá. El mensaje ya viene escrito.
- **Mensaje para copiar**, por si preferís pegarlo a mano.

Enviá cada enlace **solo a su dueño**, por chat individual (no al grupo familiar). Cuando todos lo hayan recibido, podés guardar `privado/enlaces.txt` en un lugar seguro por si alguien lo pierde.

## Preguntas frecuentes

- **«Este enlace no es válido»**: el enlace se cortó al copiarlo. Reenviá el enlace completo (incluye todo lo que va después de `#t=`).
- **«Todavía no hay un sorteo publicado»**: falta subir `data/sorteo.json` o GitHub Pages aún no terminó de publicar.
- **¿Puedo cambiar los participantes?** Editá la lista `PARTICIPANTES` en `generar-sorteo.js` antes de sortear.

---

Creado con amor para nuestra familia | by Impulso Digital NA 🚀
