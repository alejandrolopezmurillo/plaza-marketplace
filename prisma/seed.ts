import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "../src/server/db";
import { normalize } from "../src/lib/validation";

const categories = [
  { slug: "tecnologia", name: "Tecnología", icon: "💻" },
  { slug: "hogar", name: "Hogar", icon: "🛋️" },
  { slug: "moda", name: "Moda", icon: "👟" },
  { slug: "deportes", name: "Deportes", icon: "🚲" },
];

// [título, precio]; la posición decide la foto
const catalog: Record<string, [string, number][]> = {
  tecnologia: [["Portátil Aero 14\"", 2899000], ["Audífonos Nube con cancelación", 389000], ["Teléfono Lumen 5G", 1499000], ["Reloj inteligente Pulso", 329000], ["Cámara compacta Retro", 1190000], ["Teclado mecánico Tecla", 269000], ["Monitor curvo 27\"", 989000], ["Consola portátil Pixel", 1350000], ["Parlante Bluetooth Eco", 179000], ["Ratón ergonómico Vértice", 119000]],
  hogar: [["Sofá modular Duna", 1890000], ["Lámpara de pie Arco", 245000], ["Cafetera de goteo Aroma", 199000], ["Silla de roble Brisa", 320000], ["Planta monstera con matera", 89000], ["Juego de ollas Fogón", 279000], ["Cama doble Sueño", 1250000], ["Reloj de pared Minuto", 76000], ["Licuadora Remolino", 159000], ["Espejo redondo Luna", 135000]],
  moda: [["Tenis urbanos Paso", 249000], ["Chaqueta impermeable Niebla", 219000], ["Bolso de cuero Camino", 289000], ["Gafas de sol Costa", 99000], ["Camiseta de algodón Básica", 45000], ["Vestido de lino Verano", 169000], ["Gorra clásica Norte", 55000], ["Botas de montaña Roca", 359000], ["Mochila diaria Ruta", 145000], ["Bufanda de lana Páramo", 68000]],
  deportes: [["Bicicleta urbana Viento", 1190000], ["Balón de fútbol Gol", 79000], ["Raqueta de tenis Ace", 229000], ["Mancuernas ajustables 20 kg", 390000], ["Patineta Ola", 185000], ["Guantes de boxeo Fuerza", 129000], ["Carpa para 3 personas", 310000], ["Balón de baloncesto Aro", 89000], ["Casco de ciclismo Escudo", 139000], ["Tapete de yoga Calma", 65000]],
};

/** Las fotos están en public/seed (créditos en CREDITOS.md). */
const photo = (name: string) => `/seed/${name}.jpg`;

/** Bases sembradas con las antiguas ilustraciones: pasan a la foto sin tocar nada más. */
async function refreshPhotos() {
  const old = await db.productImage.findMany({ where: { url: { startsWith: "/seed/", endsWith: ".svg" } } });
  for (const { id, url } of old) {
    if (url.endsWith("-b.svg")) await db.productImage.delete({ where: { id } });
    else await db.productImage.update({ where: { id }, data: { url: url.replace(/svg$/, "jpg") } });
  }
}

async function main() {
  if (await db.user.count()) {
    await refreshPhotos();
    return console.log("La base ya tiene datos; no se vuelve a sembrar.");
  }
  const passwordHash = await bcrypt.hash("Plaza-demo-2026", 12);
  const user = (email: string, name: string, role: "ADMIN" | "SELLER" | "BUYER") => db.user.create({ data: { email, name, role, passwordHash } });
  await user("admin@plaza.test", "Administración", "ADMIN");
  await user("comprador@plaza.test", "Camila Compradora", "BUYER");
  const seller = await user("vendedor@plaza.test", "Taller Central", "SELLER");

  let n = 0;
  for (const category of categories) {
    const { id: categoryId } = await db.category.create({ data: category });
    for (const [i, [title, price]] of catalog[category.slug].entries()) {
      n++;
      const description = `${title}: pieza de demostración del catálogo de Plaza. Incluye garantía de ejemplo de 12 meses y empaque original.`;
      await db.product.create({
        data: {
          title, description, price, categoryId, sellerId: seller.id,
          searchText: normalize(`${title} ${description}`),
          compareAtPrice: i % 3 === 0 ? Math.round((price * 1.25) / 1000) * 1000 : null,
          stock: 3 + ((n * 7) % 20),
          condition: i % 7 === 6 ? "USED" : "NEW",
          featured: i < 2,
          createdAt: new Date(Date.now() - n * 3_600_000),
          images: { create: [{ url: photo(`${category.slug}-${i}`), position: 0 }] },
        },
      });
    }
  }
  console.log(`Listo: ${n} productos y 3 cuentas de prueba.`);
}

main().finally(() => db.$disconnect());
