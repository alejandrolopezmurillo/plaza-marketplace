# plaza.

Marketplace de demostración. Los pagos y envíos son simulados.

## Arrancar

```bash
npm install
npm run setup
npm run dev
```

Abre http://localhost:3000. Requiere Node 22 o superior.

## Cuentas de prueba (solo para la demo)

Contraseña de las tres: `Plaza-demo-2026`

| Correo | Rol |
|---|---|
| comprador@plaza.test | Comprador |
| vendedor@plaza.test | Vendedor |
| admin@plaza.test | Administración |

## Seguridad

- Contraseñas con bcrypt (coste 12); sesión en cookie `httpOnly` de 8 horas.
- Rol y suspensión se releen de la base en cada operación (`src/server/authz.ts`).
- Permisos y propiedad se comprueban en los servicios de `src/server/`, no en la interfaz.
- Validación con Zod, límite de intentos, CSP con nonce y fotos verificadas por contenido.

Límites de la demo: el bloqueo por intentos es por correo (alguien podría bloquear una cuenta ajena 15 minutos), no hay verificación de correo ni recuperación de contraseña, y SQLite no está pensado para producción.

## Pruebas

```bash
npm test
```

```bash
npm run e2e
```

`npm run e2e` usa el Google Chrome instalado y una base aparte.

## Empezar de cero

Borra `dev.db` y ejecuta `npm run setup`.
