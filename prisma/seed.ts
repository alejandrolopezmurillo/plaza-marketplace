import "dotenv/config";
import bcrypt from "bcryptjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { db } from "../src/server/db";
import { normalize } from "../src/lib/validation";

const categories = [
  { slug: "tecnologia", name: "Tecnología", icon: "💻", hue: 250 },
  { slug: "hogar", name: "Hogar", icon: "🛋️", hue: 25 },
  { slug: "moda", name: "Moda", icon: "👟", hue: 330 },
  { slug: "deportes", name: "Deportes", icon: "🚲", hue: 160 },
];

// [título, emoji, precio]
const catalog: Record<string, [string, string, number][]> = {
  tecnologia: [["Portátil Aero 14\"", "💻", 2899000], ["Audífonos Nube con cancelación", "🎧", 389000], ["Teléfono Lumen 5G", "📱", 1499000], ["Reloj inteligente Pulso", "⌚", 329000], ["Cámara compacta Retro", "📷", 1190000], ["Teclado mecánico Tecla", "⌨️", 269000], ["Monitor curvo 27\"", "🖥️", 989000], ["Consola portátil Pixel", "🎮", 1350000], ["Parlante Bluetooth Eco", "🔊", 179000], ["Ratón ergonómico Vértice", "🖱️", 119000]],
  hogar: [["Sofá modular Duna", "🛋️", 1890000], ["Lámpara de pie Arco", "💡", 245000], ["Cafetera de goteo Aroma", "☕", 199000], ["Silla de roble Brisa", "🪑", 320000], ["Planta monstera con matera", "🪴", 89000], ["Juego de ollas Fogón", "🍳", 279000], ["Cama doble Sueño", "🛏️", 1250000], ["Reloj de pared Minuto", "🕰️", 76000], ["Licuadora Remolino", "🥤", 159000], ["Espejo redondo Luna", "🪞", 135000]],
  moda: [["Tenis urbanos Paso", "👟", 249000], ["Chaqueta impermeable Niebla", "🧥", 219000], ["Bolso de cuero Camino", "👜", 289000], ["Gafas de sol Costa", "🕶️", 99000], ["Camiseta de algodón Básica", "👕", 45000], ["Vestido de lino Verano", "👗", 169000], ["Gorra clásica Norte", "🧢", 55000], ["Botas de montaña Roca", "🥾", 359000], ["Mochila diaria Ruta", "🎒", 145000], ["Bufanda de lana Páramo", "🧣", 68000]],
  deportes: [["Bicicleta urbana Viento", "🚲", 1190000], ["Balón de fútbol Gol", "⚽", 79000], ["Raqueta de tenis Ace", "🎾", 229000], ["Mancuernas ajustables 20 kg", "🏋️", 390000], ["Patineta Ola", "🛹", 185000], ["Guantes de boxeo Fuerza", "🥊", 129000], ["Carpa para 3 personas", "⛺", 310000], ["Balón de baloncesto Aro", "🏀", 89000], ["Casco de ciclismo Escudo", "⛑️", 139000], ["Tapete de yoga Calma", "🧘", 65000]],
};

function art(file: string, emoji: string, hue: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="hsl(${hue} 80% 94%)"/><stop offset="1" stop-color="hsl(${hue + 40} 70% 84%)"/></linearGradient></defs><rect width="600" height="600" fill="url(#g)"/><circle cx="300" cy="300" r="190" fill="#fff" opacity=".55"/><ellipse cx="300" cy="470" rx="130" ry="18" fill="hsl(${hue} 40% 40%)" opacity=".15"/><text x="300" y="315" font-size="230" text-anchor="middle" dominant-baseline="central">${emoji}</text></svg>`;
  writeFileSync(`public/seed/${file}.svg`, svg);
  return `/seed/${file}.svg`;
}

async function main() {
  if (await db.user.count()) return console.log("La base ya tiene datos; no se vuelve a sembrar.");
  mkdirSync("public/seed", { recursive: true });
  const passwordHash = await bcrypt.hash("Plaza-demo-2026", 12);
  const user = (email: string, name: string, role: "ADMIN" | "SELLER" | "BUYER") => db.user.create({ data: { email, name, role, passwordHash } });
  await user("admin@plaza.test", "Administración", "ADMIN");
  await user("comprador@plaza.test", "Camila Compradora", "BUYER");
  const seller = await user("vendedor@plaza.test", "Taller Central", "SELLER");

  let n = 0;
  for (const { hue, ...category } of categories) {
    const { id: categoryId } = await db.category.create({ data: category });
    for (const [i, [title, emoji, price]] of catalog[category.slug].entries()) {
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
          images: { create: [{ url: art(`${category.slug}-${i}`, emoji, hue), position: 0 }, { url: art(`${category.slug}-${i}-b`, emoji, hue + 90), position: 1 }] },
        },
      });
    }
  }
  console.log(`Listo: ${n} productos y 3 cuentas de prueba.`);
}

main().finally(() => db.$disconnect());
