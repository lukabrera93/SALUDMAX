# SaludMax — Gestión Clínica (Odontología y Fisioterapia)

Aplicación web progresiva (PWA) para consultorios de **Odontología y Fisioterapia**, con sincronización en tiempo real en **Cloud Firestore**, cifrado de extremo a extremo (**AES-256-GCM + PBKDF2-SHA256**), soporte completo sin conexión (`persistentLocalCache` + Service Worker), modo oscuro, respaldos automáticos en la nube y versión instalable en PC, Android e iOS.

---

## 1. Cómo subir el proyecto a GitHub

Creá un repositorio nuevo en GitHub (por ejemplo `saludmax`) y ejecutá en la carpeta del proyecto:

```bash
git init
git add .
git commit -m "SaludMax inicial"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/saludmax.git
git push -u origin main
```

---

## 2. Cómo publicar automáticamente en GitHub Pages

El proyecto ya incluye el flujo automático `.github/workflows/deploy-pages.yml`.

1. Abrí tu repositorio en GitHub.
2. Andá a **Settings → Pages**.
3. En **Build and deployment → Source**, elegí **GitHub Actions**.
4. Cada `git push` a `main` compilará y publicará la aplicación en:
   `https://TU-USUARIO.github.io/saludmax/`

*(Si usás un repositorio llamado `TU-USUARIO.github.io`, el flujo usa automáticamente `/` como ruta base).*

---

## 3. Paso obligatorio para usar Google Login y Firestore desde GitHub Pages

Para que el inicio de sesión con Google y la sincronización con tu base de Firestore (`ai-studio-7833c635-d2b4-4647-91b0-9b7a1c5f3005`) funcionen desde tu URL de GitHub Pages:

1. Entrá a [Firebase Console](https://console.firebase.google.com/) y seleccioná el proyecto **`project-40852ad6-2c7c-4528-9cd`**.
2. Abrí **Authentication → Settings → Authorized domains** (Dominios autorizados).
3. Hacé clic en **Add domain** y agregá tu dominio de GitHub Pages:
   `TU-USUARIO.github.io`
4. Guardá los cambios. Desde ese momento podrás iniciar sesión con tu cuenta de Google en GitHub Pages y ver exactamente los mismos pacientes, citas, odontogramas, fichas de fisioterapia y respaldos cifrados en todos tus dispositivos.

---

## 4. Desarrollo local en PC

```bash
npm install
npm run dev
```

Se abrirá en `http://localhost:3000`.

### Otros comandos útiles

- `npm run build` — Genera la compilación PWA en `dist/`.
- `npm run lint` — Verifica tipos con TypeScript (`tsc --noEmit`).
- `npm run rules:lint` — Valida `firestore.rules` con ESLint de seguridad Firebase.
- `firebase deploy --only firestore:rules` — Despliega `firestore.rules` en Firestore usando `firebase.json` y `.firebaserc`.

---

## 5. Variables de entorno opcionales

Por defecto la app usa `firebase-applet-config.json` (configuración pública web del proyecto Firebase). Si en algún momento querés usar otro proyecto Firebase en GitHub Actions sin editar código, podés cargar en **GitHub → Settings → Secrets and variables → Actions** las variables documentadas en `.env.example` (`VITE_FIREBASE_*`).
