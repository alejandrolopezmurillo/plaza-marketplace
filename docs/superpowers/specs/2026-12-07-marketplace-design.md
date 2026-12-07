# Plaza — marketplace de demostración

Fecha: 2026-12-07. Estado: pendiente de aprobación.

## Intención

Un marketplace moderno inspirado en Mercado Libre, para portafolio. Debe verse muy bien y demostrar base de datos, autenticación, control de acceso y seguridad. Pagos y envíos son simulados.

## Objetivos

- Recorrido completo: publicar, buscar, comprar, ver la venta y moderar.
- Diseño propio, adaptable a móvil y accesible.
- Permisos aplicados en el servidor y cubiertos por pruebas.
- Se ejecuta en local con `npm install`, `npm run setup` y `npm run dev`.

## Fuera de alcance

Pagos y envíos reales, chat, preguntas y reseñas, cupones, correo (verificación y recuperación de contraseña), inicio de sesión social, varios idiomas o monedas, despliegue.

## Sería un fracaso si

- Parece una plantilla genérica o una copia de la marca de Mercado Libre.
- Los permisos solo se ocultan en la interfaz.
- Hay botones o páginas que no hacen nada.

## Enfoques considerados

| Enfoque | A favor | En contra |
|---|---|---|
| **A. Next.js + SQLite (elegido)** | Nada extra que instalar; la seguridad queda en el código propio | Publicarlo requiere pasar a PostgreSQL |
| B. Next.js + Supabase | Fácil de publicar | Requiere cuenta; delega parte del trabajo |
| C. Frontend y API separados | Más arquitectura a la vista | Casi el doble de trabajo |

Elegido por el usuario: A.

## Decisiones técnicas (propuestas por Claude)

Next.js (App Router) con TypeScript, Tailwind CSS, Prisma con SQLite, Auth.js con correo y contraseña, Zod para validar, Vitest y Playwright para probar.

## Roles

| Acción | Visitante | Comprador | Vendedor | Admin |
|---|---|---|---|---|
| Ver y buscar | sí | sí | sí | sí |
| Carrito y compra | no | sí | sí, salvo sus productos | no |
| Publicar y editar | no | no | solo lo suyo | no |
| Ver ventas | no | no | solo las suyas | todas |
| Pausar publicaciones, suspender usuarios, categorías | no | no | no | sí |

Un comprador se convierte en vendedor desde su cuenta, sin aprobación. El rol admin solo se crea con los datos de ejemplo.

## Pantallas

- Inicio: buscador, categorías, destacados y ofertas.
- Resultados: filtros por categoría, precio y condición; orden y paginación.
- Producto: galería, precio, existencias, vendedor y productos relacionados.
- Carrito, compra (dirección y pago simulado), mis compras.
- Registro, inicio de sesión, mi cuenta.
- Panel del vendedor: publicaciones, formulario con fotos, ventas y su estado (pagado, enviado, entregado).
- Panel de administración: usuarios, publicaciones, categorías y registro de acciones.

## Datos

Usuario, categoría, producto, imagen, ítem de carrito, pedido, línea de pedido, dirección, registro de auditoría y límite de intentos. Los precios se guardan como enteros (pesos colombianos). Cada línea de pedido copia título y precio del momento de la compra. Un pedido puede incluir varios vendedores; el estado de envío va por línea.

## Seguridad

- Contraseñas con Argon2id o bcrypt; mínimo 10 caracteres.
- Sesión en cookie `httpOnly`, `SameSite=Lax`. El rol y la suspensión se vuelven a leer de la base en cada operación protegida.
- Autorización en una sola capa del servidor, que comprueba rol y propiedad del recurso.
- Validación con Zod en cada entrada.
- Límite de intentos en registro e inicio de sesión.
- Precios y totales calculados en el servidor; descuento de existencias en una transacción.
- Fotos: solo JPG, PNG o WebP verificados por contenido, máximo 2 MB, 5 por producto, con nombre generado.
- Cabeceras de seguridad (CSP, `X-Content-Type-Options`, `Referrer-Policy`, protección contra iframes) y comprobación de origen en las escrituras.
- Secretos en `.env`, fuera del repositorio.
- El formulario de pago no pide datos de tarjeta: solo se elige un método de prueba.

## Datos de ejemplo

Unos 40 productos de tecnología, hogar, moda y deportes, con fotos de Unsplash guardadas en el proyecto (cambio pedido el 2026-12-07; antes eran ilustraciones), y una cuenta por rol con credenciales de prueba documentadas en el README.

## Pruebas

- Unitarias: permisos, validación, totales y existencias.
- De extremo a extremo: comprar, publicar, moderar, y accesos indebidos rechazados.
- Revisión visual en escritorio y móvil.

## Lo que decide quien construye

Paleta, tipografía, composición, estructura de carpetas y componentes.
