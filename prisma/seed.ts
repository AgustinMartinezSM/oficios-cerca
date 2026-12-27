// ============================================================
// OficiosCerca — seed de desarrollo
// Idempotente: catálogos y usuarios por upsert (email/slug);
// datos transaccionales se borran y regeneran (convergen siempre).
// Cubre TODOS los estados para probar los 15 criterios sin crear nada a mano.
// ============================================================
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { CITIES } from "../src/lib/data/cities";

const prisma = new PrismaClient();
const BCRYPT_COST = 10;

// Mismo criterio que tests/integration/global-setup.ts: solo clusters locales.
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "::1"];

/**
 * El chequeo de NODE_ENV no alcanza: ningún script, .env ni config del repo la define,
 * así que en la práctica llega `undefined` y nunca frena nada. El guard real es el
 * DESTINO — el seed borra y regenera datos transaccionales, y crea usuarios con
 * contraseñas publicadas en el README.
 */
function assertLocalTarget() {
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    throw new Error(
      "Falta DATABASE_URL. Copiá .env.example a .env (cp .env.example .env), ajustá el puerto si hace falta y volvé a correr npm run db:seed."
    );
  }

  let hostname: string;
  try {
    // URL devuelve las IPv6 entre corchetes ("[::1]"); se quitan para comparar.
    hostname = new URL(raw).hostname.replace(/^\[|\]$/g, "");
  } catch {
    throw new Error(
      "DATABASE_URL no es una URL válida. Usá el formato de .env.example: postgresql://postgres:postgres@localhost:5433/oficios_dev"
    );
  }

  if (!LOCAL_HOSTS.includes(hostname) && process.env.SEED_CONFIRM !== "1") {
    throw new Error(
      `El seed borra datos y crea usuarios con contraseñas de ejemplo: solo corre contra una base local, y DATABASE_URL apunta a "${hostname}". ` +
        "Apuntá DATABASE_URL a localhost, o si de verdad querés sembrar ese destino volvé a correr con SEED_CONFIRM=1."
    );
  }
}

const daysAgo = (n: number, hours = 0) =>
  new Date(Date.now() - n * 86_400_000 - hours * 3_600_000);

// ---------- Catálogo de categorías (14; 6 destacadas) ----------
const CATEGORIES = [
  { name: "Electricidad", slug: "electricidad", icon: "zap", isFeatured: true, sortOrder: 1, description: "Instalaciones, tableros, tomas, iluminación y urgencias eléctricas." },
  { name: "Plomería", slug: "plomeria", icon: "droplets", isFeatured: true, sortOrder: 2, description: "Pérdidas, destapaciones, grifería, termotanques y cañerías." },
  { name: "Gas", slug: "gas", icon: "flame", isFeatured: true, sortOrder: 3, description: "Gasistas matriculados: instalaciones, estufas, calefones y habilitaciones." },
  { name: "Albañilería", slug: "albanileria", icon: "brick-wall", isFeatured: true, sortOrder: 4, description: "Refacciones, paredes, revoques, pisos y obra en general." },
  { name: "Pintura", slug: "pintura", icon: "paint-roller", isFeatured: true, sortOrder: 5, description: "Pintura de interiores y exteriores, frentes y trabajos finos." },
  { name: "Aire acondicionado", slug: "aire-acondicionado", icon: "air-vent", isFeatured: true, sortOrder: 6, description: "Instalación, service y reparación de equipos de aire." },
  { name: "Cerrajería", slug: "cerrajeria", icon: "key-round", sortOrder: 7, description: "Aperturas, cambio de cerraduras, copias y urgencias 24 h." },
  { name: "Jardinería", slug: "jardineria", icon: "leaf", sortOrder: 8, description: "Mantenimiento de jardines, poda, césped y paisajismo." },
  { name: "Carpintería", slug: "carpinteria", icon: "hammer", sortOrder: 9, description: "Muebles a medida, puertas, ventanas y reparaciones." },
  { name: "Herrería", slug: "herreria", icon: "anvil", sortOrder: 10, description: "Rejas, portones, soldaduras y estructuras metálicas." },
  { name: "Techos e impermeabilización", slug: "techos", icon: "home", sortOrder: 11, description: "Goteras, membranas, zinguería y arreglos de techo." },
  { name: "Durlock y yesería", slug: "durlock", icon: "panels-top-left", sortOrder: 12, description: "Paredes y cielorrasos de durlock, molduras y yeso." },
  { name: "Electrodomésticos", slug: "electrodomesticos", icon: "washing-machine", sortOrder: 13, description: "Reparación de heladeras, lavarropas y línea blanca." },
  { name: "Montajes e instalaciones", slug: "montajes", icon: "wrench", sortOrder: 14, description: "Colgado de muebles, TV, cortinas y armados en general." },
] as const;

// ---------- Clientes ----------
const CLIENTS = [
  { email: "cliente@oficios.local", name: "Carla Gómez", city: "buenos-aires" },
  { email: "cliente2@oficios.local", name: "Julián Torres", city: "rosario" },
  { email: "cliente3@oficios.local", name: "Marta Suárez", city: "cordoba" },
  { email: "cliente4@oficios.local", name: "Romina Castro", city: "la-plata" },
  { email: "cliente5@oficios.local", name: "Esteban Molina", city: "mendoza" },
  { email: "cliente6@oficios.local", name: "Verónica Aguirre", city: "buenos-aires" },
] as const;

// ---------- Profesionales (32: 26 VERIFICADO / 4 PENDIENTE / 2 RECHAZADO) ----------
type ProSpec = {
  email: string; name: string; businessName: string; slug: string; bio: string; phrase?: string;
  years: number; cats: string[]; base: string; areas: string[];
  verif: "VERIFICADO" | "PENDIENTE" | "RECHAZADO";
  phoneVisible: boolean; urgent?: boolean; featured?: boolean; portfolio?: number;
  rejectNote?: string;
};

const PROS: ProSpec[] = [
  { email: "profesional@oficios.local", name: "Martín Pérez", businessName: "Electricidad Pérez", slug: "electricidad-perez", phrase: "Instalaciones con garantía", bio: "Electricista matriculado con 12 años de experiencia en instalaciones domiciliarias y comerciales. Trabajo prolijo, con materiales certificados y garantía por escrito.", years: 12, cats: ["electricidad", "montajes"], base: "buenos-aires", areas: ["buenos-aires", "la-plata"], verif: "VERIFICADO", phoneVisible: true, urgent: true, featured: true, portfolio: 3 },
  { email: "pro02@oficios.local", name: "Jorge Rodríguez", businessName: "Plomería Rodríguez", slug: "plomeria-rodriguez", phrase: "Tercera generación", bio: "Plomero de oficio, tercera generación. Destapaciones, pérdidas y renovación de baños completos. Presupuesto sin cargo en CABA.", years: 18, cats: ["plomeria"], base: "buenos-aires", areas: ["buenos-aires"], verif: "VERIFICADO", phoneVisible: true, featured: true, portfolio: 2 },
  { email: "pro03@oficios.local", name: "Sergio Almada", businessName: "Gasista Almada", slug: "gasista-almada", phrase: "Matrícula al día", bio: "Gasista matriculado (matrícula al día). Instalaciones nuevas, conversiones, estufas y calefones. Trámites de habilitación incluidos.", years: 15, cats: ["gas", "plomeria"], base: "buenos-aires", areas: ["buenos-aires"], verif: "VERIFICADO", phoneVisible: true, urgent: true },
  { email: "pro04@oficios.local", name: "Laura Benítez", businessName: "Pinturas Benítez", slug: "pinturas-benitez", phrase: "Interiores y frentes", bio: "Pintora profesional. Interiores, frentes y trabajos de terminación fina. Trabajo con látex y esmaltes de primera marca, protección total de muebles y pisos.", years: 9, cats: ["pintura", "durlock"], base: "buenos-aires", areas: ["buenos-aires"], verif: "VERIFICADO", phoneVisible: false, featured: true, portfolio: 2 },
  { email: "pro05@oficios.local", name: "Claudio Funes", businessName: "Clima Sur", slug: "clima-sur", phrase: "Aires de todas las marcas", bio: "Técnico en refrigeración y aire acondicionado. Instalación y service de splits de todas las marcas. Atendemos urgencias en el día.", years: 11, cats: ["aire-acondicionado", "electrodomesticos"], base: "buenos-aires", areas: ["buenos-aires", "la-plata"], verif: "VERIFICADO", phoneVisible: true, urgent: true, featured: true, portfolio: 2 },
  { email: "pro06@oficios.local", name: "Diego Herrera", businessName: "Cerrajería 24hs Herrera", slug: "cerrajeria-herrera", phrase: "Aperturas sin romper", bio: "Cerrajero con urgencias las 24 horas. Aperturas sin romper, cambio de combinación y cerraduras de alta seguridad.", years: 14, cats: ["cerrajeria"], base: "buenos-aires", areas: ["buenos-aires"], verif: "VERIFICADO", phoneVisible: true, urgent: true },
  { email: "pro07@oficios.local", name: "Rubén Sosa", businessName: "Construcciones Sosa", slug: "construcciones-sosa", phrase: "Refacciones completas", bio: "Albañil y constructor. Refacciones integrales, ampliaciones, revoques y colocación de pisos. Equipo propio y cumplimiento de plazos.", years: 22, cats: ["albanileria", "techos"], base: "la-plata", areas: ["la-plata", "buenos-aires"], verif: "VERIFICADO", phoneVisible: true, urgent: true, portfolio: 2 },
  { email: "pro08@oficios.local", name: "Anahí Luna", businessName: "Jardines Luna", slug: "jardines-luna", phrase: "Poda en altura", bio: "Jardinera y paisajista. Mantenimiento mensual, poda en altura y diseño de espacios verdes.", years: 7, cats: ["jardineria"], base: "la-plata", areas: ["la-plata"], verif: "VERIFICADO", phoneVisible: false },
  { email: "pro09@oficios.local", name: "Pablo Giménez", businessName: "Electricidad Giménez", slug: "electricidad-gimenez", bio: "Electricista domiciliario. Cableados, tableros y colocación de artefactos. Respuesta rápida en La Plata y alrededores.", years: 6, cats: ["electricidad"], base: "la-plata", areas: ["la-plata"], verif: "PENDIENTE", phoneVisible: true },
  { email: "pro10@oficios.local", name: "Marcos Villalba", businessName: "Sanitarios Villalba", slug: "sanitarios-villalba", bio: "Plomero y gasista matriculado en Rosario. Instalaciones sanitarias completas, pérdidas y service de calefones.", years: 13, cats: ["plomeria", "gas"], base: "rosario", areas: ["rosario", "santa-fe"], verif: "VERIFICADO", phoneVisible: true, urgent: true },
  { email: "pro11@oficios.local", name: "Carina Ferreyra", businessName: "Pintura y Deco Ferreyra", slug: "pintura-ferreyra", bio: "Pintura decorativa y tradicional. Técnicas de revestimiento, empapelado y asesoramiento de color sin cargo.", years: 10, cats: ["pintura"], base: "rosario", areas: ["rosario"], verif: "VERIFICADO", phoneVisible: false, featured: true, portfolio: 2 },
  { email: "pro12@oficios.local", name: "Oscar Medina", businessName: "Electro Medina", slug: "electro-medina", bio: "Electricista y técnico en electrodomésticos. Diagnóstico en el día, repuestos originales y garantía de 6 meses.", years: 16, cats: ["electricidad", "electrodomesticos"], base: "rosario", areas: ["rosario"], verif: "VERIFICADO", phoneVisible: true, urgent: true },
  { email: "pro13@oficios.local", name: "Hugo Ríos", businessName: "Carpintería Ríos", slug: "carpinteria-rios", phrase: "Muebles a medida", bio: "Carpintero de banco. Muebles a medida, restauración y colocación de aberturas. Taller propio en Córdoba.", years: 25, cats: ["carpinteria", "montajes"], base: "cordoba", areas: ["cordoba"], verif: "VERIFICADO", phoneVisible: true },
  { email: "pro14@oficios.local", name: "Valeria Quiroga", businessName: "Clima Córdoba", slug: "clima-cordoba", bio: "Técnica matriculada en climatización. Instalación de splits, mantenimiento preventivo y carga de gas.", years: 8, cats: ["aire-acondicionado"], base: "cordoba", areas: ["cordoba"], verif: "VERIFICADO", phoneVisible: false },
  { email: "pro15@oficios.local", name: "Nicolás Bustos", businessName: "Albañilería Bustos", slug: "albanileria-bustos", bio: "Albañilería general y durlock. Refacciones de baños y cocinas, tabiques y cielorrasos.", years: 5, cats: ["albanileria", "durlock"], base: "cordoba", areas: ["cordoba"], verif: "PENDIENTE", phoneVisible: true },
  { email: "pro16@oficios.local", name: "Silvia Moreno", businessName: "Herrería Moreno", slug: "herreria-moreno", phrase: "Rejas y portones", bio: "Herrería de obra y artística. Rejas, portones automatizados y escaleras. Trabajos con garantía.", years: 19, cats: ["herreria"], base: "mendoza", areas: ["mendoza"], verif: "VERIFICADO", phoneVisible: true },
  { email: "pro17@oficios.local", name: "Federico Páez", businessName: "Instalaciones Páez", slug: "instalaciones-paez", bio: "Montajes e instalaciones: TV, aires, muebles, cortinados y luminarias. Prolijidad y puntualidad.", years: 9, cats: ["montajes", "electricidad"], base: "mendoza", areas: ["mendoza"], verif: "VERIFICADO", phoneVisible: false, featured: true },
  { email: "pro18@oficios.local", name: "Ramiro Acosta", businessName: "Techos del Mar", slug: "techos-del-mar", phrase: "Goteras y membranas", bio: "Especialista en techos: goteras, membranas, zinguería y mantenimiento preventivo frente al mar.", years: 12, cats: ["techos", "albanileria"], base: "mar-del-plata", areas: ["mar-del-plata"], verif: "VERIFICADO", phoneVisible: true, urgent: true },
  { email: "pro19@oficios.local", name: "Gabriela Núñez", businessName: "Jardinería Atlántica", slug: "jardineria-atlantica", bio: "Mantenimiento de jardines y parques. Cortes programados, poda y limpieza de terrenos.", years: 4, cats: ["jardineria"], base: "mar-del-plata", areas: ["mar-del-plata"], verif: "PENDIENTE", phoneVisible: false },
  { email: "pro20@oficios.local", name: "Ezequiel Vega", businessName: "Electricidad Vega", slug: "electricidad-vega", bio: "Electricista matriculado en Tucumán. Instalaciones seguras, tableros y ahorro energético.", years: 10, cats: ["electricidad"], base: "tucuman", areas: ["tucuman"], verif: "VERIFICADO", phoneVisible: true },
  { email: "pro21@oficios.local", name: "Matías Coronel", businessName: "Plomería Coronel", slug: "plomeria-coronel", bio: "Plomería general, urgencias y mantenimiento de consorcios.", years: 3, cats: ["plomeria"], base: "tucuman", areas: ["tucuman"], verif: "RECHAZADO", phoneVisible: true, rejectNote: "La matrícula informada no pudo validarse. Volvé a enviar la solicitud con el número correcto o una foto legible del carnet." },
  { email: "pro22@oficios.local", name: "Andrés Ibarra", businessName: "Cerrajería Ibarra", slug: "cerrajeria-ibarra", bio: "Cerrajero en Salta capital. Urgencias, cerraduras electrónicas y llaves codificadas.", years: 8, cats: ["cerrajeria"], base: "salta", areas: ["salta"], verif: "VERIFICADO", phoneVisible: true, urgent: true },
  { email: "pro23@oficios.local", name: "Luciana Prieto", businessName: "Durlock Prieto", slug: "durlock-prieto", bio: "Construcción en seco: tabiques, cielorrasos, revestimientos y pintura de terminación.", years: 6, cats: ["durlock", "pintura"], base: "santa-fe", areas: ["santa-fe"], verif: "PENDIENTE", phoneVisible: true },
  { email: "pro24@oficios.local", name: "Walter Leiva", businessName: "Refrigeración Leiva", slug: "refrigeracion-leiva", bio: "Service de heladeras comerciales y aires acondicionados.", years: 7, cats: ["aire-acondicionado", "electrodomesticos"], base: "neuquen", areas: ["neuquen"], verif: "RECHAZADO", phoneVisible: false, rejectNote: "Los datos de contacto no coinciden con los declarados. Revisalos y volvé a enviar la solicitud." },
  // Varios del mismo oficio en la misma ciudad: hacen falta para pedir y comparar presupuestos.
  { email: "pro25@oficios.local", name: "Nadia Olivera", businessName: "Electricidad del Puerto", slug: "electricidad-del-puerto", phrase: "Tableros y puesta a tierra", bio: "Electricista matriculada en Mar del Plata. Instalaciones que aguantan la humedad y el salitre, tableros y puesta a tierra.", years: 11, cats: ["electricidad", "montajes"], base: "mar-del-plata", areas: ["mar-del-plata"], verif: "VERIFICADO", phoneVisible: true, urgent: true },
  { email: "pro26@oficios.local", name: "Tomás Roldán", businessName: "Instalaciones Roldán", slug: "instalaciones-roldan", phrase: "Casas y comercios", bio: "Electricidad domiciliaria y de comercios. Paso el presupuesto por escrito y dejo el plano de lo que hago.", years: 8, cats: ["electricidad"], base: "mar-del-plata", areas: ["mar-del-plata"], verif: "VERIFICADO", phoneVisible: true },
  { email: "pro27@oficios.local", name: "Cecilia Duarte", businessName: "Electro Duarte", slug: "electro-duarte", phrase: "Arreglos chicos en el día", bio: "Electricidad y aire acondicionado. Arreglos chicos en el día y obras completas con fecha de entrega.", years: 5, cats: ["electricidad", "aire-acondicionado"], base: "mar-del-plata", areas: ["mar-del-plata"], verif: "VERIFICADO", phoneVisible: false },
  { email: "pro28@oficios.local", name: "Raúl Ortega", businessName: "Plomería Ortega", slug: "plomeria-ortega", phrase: "Pérdidas y destapaciones", bio: "Pérdidas, destapaciones y baños completos en Mar del Plata. Detecto filtraciones sin romper de más.", years: 17, cats: ["plomeria"], base: "mar-del-plata", areas: ["mar-del-plata"], verif: "VERIFICADO", phoneVisible: true, urgent: true },
  { email: "pro29@oficios.local", name: "Mónica Farías", businessName: "Gas y Agua Farías", slug: "gas-y-agua-farias", phrase: "Estufas y calefones", bio: "Gasista matriculada y plomera. Estufas, calefones y termotanques, con certificado de lo que instalo.", years: 13, cats: ["gas", "plomeria"], base: "mar-del-plata", areas: ["mar-del-plata"], verif: "VERIFICADO", phoneVisible: true },
  { email: "pro30@oficios.local", name: "Iván Correa", businessName: "Sanitarios Correa", slug: "sanitarios-correa", phrase: "Casas y edificios", bio: "Plomería y gas para casas y edificios. Coordino con el consorcio si hace falta cortar el agua.", years: 9, cats: ["plomeria", "gas"], base: "mar-del-plata", areas: ["mar-del-plata"], verif: "VERIFICADO", phoneVisible: true },
  { email: "pro31@oficios.local", name: "Lorena Vidal", businessName: "Electricidad Vidal", slug: "electricidad-vidal", phrase: "Garantía por escrito", bio: "Instalaciones nuevas y recableados. El precio incluye materiales y garantía de un año por escrito.", years: 14, cats: ["electricidad"], base: "buenos-aires", areas: ["buenos-aires", "la-plata"], verif: "VERIFICADO", phoneVisible: true },
  { email: "pro32@oficios.local", name: "Franco Mansilla", businessName: "Electro Mansilla", slug: "electro-mansilla", phrase: "Tardes y sábados", bio: "Electricista de barrio. Arreglos, tomas y luminarias, con horarios de tarde y sábados.", years: 4, cats: ["electricidad"], base: "buenos-aires", areas: ["buenos-aires"], verif: "VERIFICADO", phoneVisible: true },
];

// ---------- Pool de reseñas (rating + comentario realista) ----------
const REVIEW_POOL: Array<{ rating: number; comment: string }> = [
  { rating: 5, comment: "Excelente trabajo, muy prolijo y puntual. Explicó todo lo que hizo y dejó el lugar impecable. Lo recomiendo sin dudas." },
  { rating: 5, comment: "Vino en el horario acordado, resolvió el problema rápido y el precio fue el que había cotizado. Un placer." },
  { rating: 4, comment: "Buen trabajo en general. Tardó un poco más de lo previsto pero el resultado quedó muy bien." },
  { rating: 5, comment: "Súper profesional. Me mandó fotos del avance y me asesoró para gastar menos. Vuelvo a llamarlo seguro." },
  { rating: 4, comment: "Cumplió con todo lo pactado. Solo le faltó avisar que llegaba un rato tarde, por eso no son 5 estrellas." },
  { rating: 5, comment: "Un genio. Detectó un problema que otros dos no habían encontrado y lo solucionó en el día." },
  { rating: 3, comment: "El trabajo quedó bien pero la comunicación fue difícil, tardaba en responder los mensajes." },
  { rating: 5, comment: "Muy honesto: me dijo que una parte del arreglo no hacía falta y me cobró menos de lo cotizado." },
  { rating: 4, comment: "Prolijo y amable. Quedaron algunos restos de material pero vino al día siguiente a retirarlos." },
  { rating: 5, comment: "Impecable de principio a fin. Cotizó claro, trabajó limpio y dio garantía por escrito." },
  { rating: 4, comment: "Muy conforme con el resultado. Buen precio comparado con otros presupuestos que pedí." },
  { rating: 5, comment: "Rápido, prolijo y de confianza. Le dejé las llaves y quedó todo perfecto." },
  { rating: 3, comment: "Cumplió, aunque tuvo que volver dos veces para terminar detalles. El resultado final está bien." },
  { rating: 5, comment: "Atendió la urgencia un domingo a la noche. Salvó la situación, muy agradecida." },
];

// Distribución de reseñas por profesional (slug → cantidad). El resto queda "Nuevo".
const REVIEWS_PER_PRO: Record<string, number> = {
  "electricidad-perez": 7, // + 1 del par seed = 8
  "plomeria-rodriguez": 4,
  "gasista-almada": 3,
  "pinturas-benitez": 4,
  "clima-sur": 5, // 1 de estas se oculta por moderación
  "cerrajeria-herrera": 2,
  "construcciones-sosa": 2,
  "pintura-ferreyra": 3,
  "electro-medina": 2,
  "carpinteria-rios": 1,
  "electricidad-del-puerto": 4,
  "instalaciones-roldan": 2,
  "plomeria-ortega": 5,
  "gas-y-agua-farias": 3,
  "electricidad-vidal": 4,
};

const HISTORICAL_TITLES = [
  "Reparación general", "Arreglo en cocina", "Mantenimiento anual", "Instalación nueva",
  "Arreglo en baño", "Trabajo en el frente", "Reparación urgente", "Mejoras en el living",
  "Arreglo en la terraza", "Trabajo en el lavadero",
];

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("El seed es solo para desarrollo: se niega a correr con NODE_ENV=production.");
  }
  assertLocalTarget();
  console.log("[seed] Iniciando…");

  // ---------- Hashes (4 en total, reutilizados) ----------
  const [adminHash, clienteHash, proHash, seedHash] = await Promise.all([
    bcrypt.hash("Admin123!", BCRYPT_COST),
    bcrypt.hash("Cliente123!", BCRYPT_COST),
    bcrypt.hash("Pro12345!", BCRYPT_COST),
    bcrypt.hash("Seed1234!", BCRYPT_COST),
  ]);

  // ---------- 1. Ciudades ----------
  const cityId: Record<string, string> = {};
  for (const c of CITIES) {
    const row = await prisma.city.upsert({
      where: { slug: c.slug },
      update: { name: c.name, province: c.province, lat: c.lat, lng: c.lng },
      create: { name: c.name, province: c.province, slug: c.slug, lat: c.lat, lng: c.lng },
    });
    cityId[c.slug] = row.id;
  }
  console.log(`[seed] Ciudades: ${CITIES.length}`);

  // ---------- 2. Categorías ----------
  const catId: Record<string, string> = {};
  for (const c of CATEGORIES) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, icon: c.icon, description: c.description, isFeatured: "isFeatured" in c ? c.isFeatured : false, sortOrder: c.sortOrder },
      create: { name: c.name, slug: c.slug, icon: c.icon, description: c.description, isFeatured: "isFeatured" in c ? c.isFeatured : false, sortOrder: c.sortOrder },
    });
    catId[c.slug] = row.id;
  }
  console.log(`[seed] Categorías: ${CATEGORIES.length}`);

  // ---------- 3. Usuarios ----------
  const admin = await prisma.user.upsert({
    where: { email: "admin@oficios.local" },
    update: { role: "ADMIN", isActive: true },
    create: { email: "admin@oficios.local", passwordHash: adminHash, name: "Admin OficiosCerca", role: "ADMIN" },
  });

  const clientIds: Record<string, string> = {};
  for (const c of CLIENTS) {
    const hash = c.email === "cliente@oficios.local" ? clienteHash : seedHash;
    const row = await prisma.user.upsert({
      where: { email: c.email },
      update: { name: c.name, role: "CLIENTE", isActive: true },
      create: { email: c.email, passwordHash: hash, name: c.name, role: "CLIENTE" },
    });
    clientIds[c.email] = row.id;
  }

  // Profesionales: user + profile + categorías + zonas + portfolio
  const proProfileId: Record<string, string> = {}; // slug -> profile id
  const proUserId: Record<string, string> = {}; // slug -> user id
  let phoneCounter = 100;
  for (const p of PROS) {
    const hash = p.email === "profesional@oficios.local" ? proHash : seedHash;
    const phone = `+54 11 4555-0${phoneCounter++}`;
    const user = await prisma.user.upsert({
      where: { email: p.email },
      update: { name: p.name, role: "PROFESIONAL", isActive: true },
      create: { email: p.email, passwordHash: hash, name: p.name, role: "PROFESIONAL", phone },
    });
    proUserId[p.slug] = user.id;

    const profile = await prisma.professionalProfile.upsert({
      where: { slug: p.slug },
      update: {
        businessName: p.businessName, bio: p.bio, signPhrase: p.phrase ?? null, yearsExperience: p.years,
        phone, phoneVisible: p.phoneVisible, acceptsUrgent: p.urgent ?? false,
        baseCityId: cityId[p.base], verificationStatus: p.verif,
        isFeatured: p.featured ?? false, onboardingCompleted: true,
        availability: { days: ["lun", "mar", "mie", "jue", "vie"], windows: p.urgent ? ["MANANA", "TARDE", "NOCHE"] : ["MANANA", "TARDE"] },
      },
      create: {
        userId: user.id, businessName: p.businessName, slug: p.slug, bio: p.bio, signPhrase: p.phrase ?? null,
        yearsExperience: p.years, phone, phoneVisible: p.phoneVisible,
        acceptsUrgent: p.urgent ?? false, baseCityId: cityId[p.base],
        verificationStatus: p.verif, isFeatured: p.featured ?? false, onboardingCompleted: true,
        availability: { days: ["lun", "mar", "mie", "jue", "vie"], windows: p.urgent ? ["MANANA", "TARDE", "NOCHE"] : ["MANANA", "TARDE"] },
      },
    });
    proProfileId[p.slug] = profile.id;

    // Relaciones N:M y portfolio: regenerar (convergencia)
    await prisma.professionalCategory.deleteMany({ where: { professionalId: profile.id } });
    await prisma.professionalCategory.createMany({
      data: p.cats.map((slug) => ({ professionalId: profile.id, categoryId: catId[slug]! })),
    });
    await prisma.serviceArea.deleteMany({ where: { professionalId: profile.id } });
    await prisma.serviceArea.createMany({
      data: p.areas.map((slug) => ({ professionalId: profile.id, cityId: cityId[slug]! })),
    });
    await prisma.portfolioItem.deleteMany({ where: { professionalId: profile.id } });
    if (p.portfolio) {
      await prisma.portfolioItem.createMany({
        data: Array.from({ length: p.portfolio }, (_, i) => ({
          professionalId: profile.id,
          title: ["Trabajo terminado", "Antes y después", "Instalación completa"][i] ?? "Trabajo realizado",
          imageUrl: `/images/portfolio/trabajo-0${((phoneCounter + i) % 6) + 1}.svg`,
          sortOrder: i,
        })),
      });
    }
  }
  console.log(`[seed] Usuarios: 1 admin, ${CLIENTS.length} clientes, ${PROS.length} profesionales`);

  // ---------- 4. Limpieza de datos transaccionales (orden: hijos → padres) ----------
  await prisma.adminActionLog.deleteMany();
  await prisma.report.deleteMany();
  await prisma.review.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.quote.deleteMany();
  await prisma.jobRequestImage.deleteMany();
  await prisma.jobRequest.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.verificationRequest.deleteMany();

  // ---------- 5. Solicitudes de verificación (historial completo) ----------
  for (const p of PROS) {
    await prisma.verificationRequest.create({
      data: {
        professionalId: proProfileId[p.slug]!,
        status: p.verif,
        message: "Solicito la verificación de mi perfil. Puedo presentar matrícula y referencias.",
        reviewNotes: p.verif === "RECHAZADO" ? p.rejectNote : p.verif === "VERIFICADO" ? "Documentación validada correctamente." : null,
        reviewedById: p.verif === "PENDIENTE" ? null : admin.id,
        reviewedAt: p.verif === "PENDIENTE" ? null : daysAgo(30),
        createdAt: daysAgo(35),
      },
    });
  }

  // ---------- 6. Helper para crear solicitudes completas ----------
  type ReqSpec = {
    clientEmail: string; proSlug: string; catSlug: string; citySlug: string;
    title: string; description: string; status: "ABIERTA" | "COTIZADA" | "ACEPTADA" | "EN_PROGRESO" | "FINALIZADA" | "CANCELADA";
    urgency?: "NORMAL" | "URGENTE_24H"; timeWindow?: "MANANA" | "TARDE" | "NOCHE" | "FLEXIBLE";
    approxAddress?: string; estimatedBudget?: number; cancelReason?: string; ageDays: number;
    quote?: { price: number; description: string; availability: string; estimatedTime?: string; status: "ENVIADA" | "ACEPTADA" | "RECHAZADA"; rejectReason?: string; expiredDaysAgo?: number };
    messages?: Array<{ from: "cliente" | "pro"; body: string; unread?: boolean }>;
    review?: { rating: number; comment: string; hidden?: boolean };
    groupId?: string; // mismo pedido a varios profesionales
  };

  const createdRequests: Array<{ id: string; spec: ReqSpec }> = [];

  async function createRequest(spec: ReqSpec) {
    const clientId = clientIds[spec.clientEmail]!;
    const professionalId = proProfileId[spec.proSlug]!;
    const created = daysAgo(spec.ageDays);
    const req = await prisma.jobRequest.create({
      data: {
        clientId, professionalId,
        categoryId: catId[spec.catSlug]!, cityId: cityId[spec.citySlug]!,
        title: spec.title, description: spec.description,
        approxAddress: spec.approxAddress ?? null,
        urgency: spec.urgency ?? "NORMAL", timeWindow: spec.timeWindow ?? "FLEXIBLE",
        estimatedBudget: spec.estimatedBudget ?? null,
        status: spec.status, cancelReason: spec.cancelReason ?? null,
        groupId: spec.groupId ?? null,
        createdAt: created,
        // El último cambio de estado: sin esto, todo trabajo viejo figura terminado hoy.
        updatedAt: daysAgo(Math.max(spec.ageDays - 2, 0)),
      },
    });
    if (spec.quote) {
      await prisma.quote.create({
        data: {
          jobRequestId: req.id, professionalId,
          price: spec.quote.price, description: spec.quote.description,
          availability: spec.quote.availability, estimatedTime: spec.quote.estimatedTime ?? null,
          status: spec.quote.status, rejectReason: spec.quote.rejectReason ?? null,
          // Validez estándar: 7 días desde su creación (salvo vencimiento explícito de prueba)
          expiresAt: spec.quote.expiredDaysAgo != null ? daysAgo(spec.quote.expiredDaysAgo) : daysAgo(spec.ageDays - 7),
          createdAt: daysAgo(spec.ageDays, -5),
        },
      });
    }
    if (spec.messages?.length) {
      const conv = await prisma.conversation.create({
        data: { jobRequestId: req.id, createdAt: daysAgo(spec.ageDays, -6) },
      });
      let h = 6;
      for (const m of spec.messages) {
        await prisma.message.create({
          data: {
            conversationId: conv.id,
            senderId: m.from === "cliente" ? clientId : proUserId[spec.proSlug]!,
            body: m.body,
            readAt: m.unread ? null : daysAgo(spec.ageDays, -h - 1),
            createdAt: daysAgo(spec.ageDays, -h),
          },
        });
        h += 2;
      }
    }
    if (spec.review) {
      await prisma.review.create({
        data: {
          jobRequestId: req.id, authorId: clientId, professionalId,
          rating: spec.review.rating, comment: spec.review.comment,
          status: spec.review.hidden ? "OCULTA" : "VISIBLE",
          createdAt: daysAgo(spec.ageDays - 2),
        },
      });
    }
    createdRequests.push({ id: req.id, spec });
    return req;
  }

  const GRUPO_TOMAS = "seed-tomas";

  // ---------- 6a. Las 8 solicitudes del par seed (cliente@ ↔ profesional@) ----------
  await createRequest({
    clientEmail: "cliente@oficios.local", proSlug: "electricidad-perez", catSlug: "electricidad", citySlug: "buenos-aires",
    title: "Cortocircuito en la cocina", status: "ABIERTA", urgency: "URGENTE_24H", timeWindow: "MANANA", ageDays: 1,
    description: "Saltó la térmica y no vuelve. La mitad de la cocina quedó sin luz y la heladera está enchufada con un alargue a otro ambiente. Necesito que alguien lo vea hoy si es posible.",
    approxAddress: "Av. Rivadavia al 4500, Caballito",
  });
  await createRequest({
    clientEmail: "cliente@oficios.local", proSlug: "electricidad-perez", catSlug: "electricidad", citySlug: "buenos-aires",
    groupId: GRUPO_TOMAS, title: "Instalar 4 tomas nuevas", status: "COTIZADA", ageDays: 3, estimatedBudget: 90000,
    description: "Quiero agregar 4 tomas en el living y el escritorio (2 y 2). Las paredes son de ladrillo hueco. Tengo los módulos comprados, faltaría el resto del material.",
    quote: { price: 85000, description: "Incluye canalización, cableado normalizado y colocación de los 4 módulos. Materiales menores incluidos.", availability: "Puedo ir el jueves a la mañana", estimatedTime: "1 día", status: "ENVIADA" },
    messages: [
      { from: "cliente", body: "Hola Martín, te mandé la solicitud por las tomas. ¿Necesitás fotos de las paredes?" },
      { from: "pro", body: "Hola Carla, ¡gracias por escribirme! Sí, si podés mandame una foto del tablero también." },
      { from: "cliente", body: "Listo, apenas pueda te las paso. ¿El jueves a qué hora podrías venir?" },
      { from: "pro", body: "Entre las 9 y las 10 estaría llegando. Te acabo de enviar la cotización, cualquier duda me decís.", unread: true },
    ],
  });
  // El mismo pedido a otros dos → prueba la comparación de presupuestos
  const tomas = {
    clientEmail: "cliente@oficios.local", catSlug: "electricidad", citySlug: "buenos-aires", groupId: GRUPO_TOMAS,
    title: "Instalar 4 tomas nuevas", status: "COTIZADA" as const, ageDays: 3, estimatedBudget: 90000,
    description: "Quiero agregar 4 tomas en el living y el escritorio (2 y 2). Las paredes son de ladrillo hueco. Tengo los módulos comprados, faltaría el resto del material.",
  };
  await createRequest({
    ...tomas, proSlug: "electricidad-vidal",
    quote: { price: 98000, description: "Precio cerrado con todos los materiales, terminación de pared lista para pintar y garantía de un año por escrito.", availability: "Mañana a las 8", estimatedTime: "1 día", status: "ENVIADA" },
  });
  await createRequest({
    ...tomas, proSlug: "electro-mansilla",
    quote: { price: 62000, description: "Solo mano de obra. Los cables y caños se compran aparte, te paso la lista. No incluye arreglar la pared.", availability: "El sábado a la tarde", estimatedTime: "2 tardes", status: "ENVIADA" },
    messages: [{ from: "pro", body: "Hola Carla, ¿las paredes tienen caño pasado o hay que picar?", unread: true }],
  });
  await createRequest({
    clientEmail: "cliente@oficios.local", proSlug: "electricidad-perez", catSlug: "electricidad", citySlug: "buenos-aires",
    title: "Cambiar tablero eléctrico", status: "ACEPTADA", ageDays: 6,
    description: "El tablero es muy viejo (tapones de porcelana). Quiero pasar a térmicas y disyuntor como corresponde. Casa de dos plantas.",
    approxAddress: "Cerca de Parque Rivadavia",
    quote: { price: 240000, description: "Tablero nuevo de 8 módulos, disyuntor + 4 térmicas, puesta a tierra verificada y plano final.", availability: "Coordinar la semana próxima", estimatedTime: "2 días", status: "ACEPTADA" },
    messages: [
      { from: "cliente", body: "Hola, ¿el precio incluye el tablero nuevo?" },
      { from: "pro", body: "Sí, incluye tablero, llaves y mano de obra. Solo quedaría afuera si aparece algún cable en mal estado dentro de la pared." },
      { from: "cliente", body: "Perfecto, acepto la cotización entonces." },
      { from: "pro", body: "¡Genial! Te propongo arrancar el lunes a las 8." },
      { from: "cliente", body: "Lunes a las 8 está perfecto. Te espero." },
      { from: "pro", body: "Agendado. ¡Nos vemos el lunes!" },
    ],
  });
  await createRequest({
    clientEmail: "cliente@oficios.local", proSlug: "electricidad-perez", catSlug: "montajes", citySlug: "buenos-aires",
    title: "Colocar ventilador de techo", status: "EN_PROGRESO", ageDays: 10,
    description: "Comprè un ventilador de techo con luz para el dormitorio principal. Hay que colgarlo y conectarlo al interruptor existente.",
    quote: { price: 45000, description: "Colocación, balanceo y conexión a llave doble existente.", availability: "Mañana mismo puedo", estimatedTime: "3 horas", status: "ACEPTADA" },
    messages: [
      { from: "pro", body: "Ya compré el soporte reforzado que hacía falta. Mañana 9 hs estoy ahí." },
      { from: "cliente", body: "¡Buenísimo! Acá te espero." },
      { from: "pro", body: "Llegando en 15 minutos." },
      { from: "cliente", body: "Perfecto, ya te abro." },
      { from: "pro", body: "Quedó colgado y balanceado. Mañana vuelvo a terminar la conexión de la luz." },
    ],
  });
  await createRequest({
    clientEmail: "cliente@oficios.local", proSlug: "electricidad-perez", catSlug: "electricidad", citySlug: "buenos-aires",
    title: "Reparar luces del patio", status: "FINALIZADA", ageDays: 20,
    description: "Las dos luces del patio dejaron de funcionar después de una tormenta. Puede ser la fotocélula o el cableado exterior.",
    quote: { price: 60000, description: "Revisión completa del circuito exterior, cambio de fotocélula y sellado de cajas estancas.", availability: "Esta semana", estimatedTime: "Medio día", status: "ACEPTADA" },
    messages: [
      { from: "pro", body: "Era la fotocélula quemada y una caja con agua. Ya quedó todo sellado y funcionando." },
      { from: "cliente", body: "¡Se ve bárbaro! Gracias por la rapidez." },
      { from: "pro", body: "¡De nada! Cualquier cosa me escribís. Si podés, dejame una reseña 🙂" },
      { from: "cliente", body: "Ya mismo te la dejo, gracias de nuevo." },
    ],
    review: { rating: 5, comment: "Excelente experiencia. Vino al día siguiente, encontró el problema enseguida y me cobró exactamente lo cotizado. Súper recomendable." },
  });
  await createRequest({
    clientEmail: "cliente@oficios.local", proSlug: "electricidad-perez", catSlug: "electricidad", citySlug: "buenos-aires",
    title: "Instalación de luces LED en living", status: "FINALIZADA", ageDays: 8,
    description: "Quiero reemplazar los halógenos del living por spots LED embutidos (son 6). Ya tengo los artefactos.",
    quote: { price: 38000, description: "Retiro de halógenos, adaptación de recortes y colocación de 6 spots LED.", availability: "Viernes por la tarde", estimatedTime: "4 horas", status: "ACEPTADA" },
    messages: [
      { from: "pro", body: "Terminé con los spots. Quedaron alineados y con luz cálida como pediste." },
      { from: "cliente", body: "Quedaron geniales, ¡gracias!" },
      { from: "pro", body: "¡Gracias a vos! Quedo a disposición." },
    ],
    // SIN reseña a propósito → prueba "reseñas pendientes" del dashboard cliente
  });
  await createRequest({
    clientEmail: "cliente@oficios.local", proSlug: "electricidad-perez", catSlug: "electricidad", citySlug: "buenos-aires",
    title: "Arreglo de portero eléctrico", status: "CANCELADA", ageDays: 15,
    cancelReason: "Lo resolvió el consorcio del edificio.",
    description: "El portero suena pero no abre la puerta. Es un edificio de 12 unidades.",
    quote: { price: 30000, description: "Diagnóstico y reparación del circuito de apertura.", availability: "Miércoles", status: "RECHAZADA", rejectReason: "Solicitud cancelada" },
  });
  await createRequest({
    clientEmail: "cliente@oficios.local", proSlug: "clima-sur", catSlug: "aire-acondicionado", citySlug: "buenos-aires",
    title: "Revisión de aire acondicionado", status: "COTIZADA", ageDays: 12,
    description: "El split del dormitorio enfría poco y gotea un poco por dentro. Es un equipo de 3500 frigorías con 5 años de uso.",
    quote: { price: 55000, description: "Service completo: limpieza de filtros y serpentina, control de gas y destape de desagote.", availability: "A coordinar", estimatedTime: "2 horas", status: "ENVIADA", expiredDaysAgo: 5 },
    // Cotización VENCIDA (expiresAt en el pasado) → prueba el estado derivado y el re-envío
  });

  // ---------- 6b. 12 solicitudes de otros clientes (estados variados) ----------
  await createRequest({ clientEmail: "cliente2@oficios.local", proSlug: "sanitarios-villalba", catSlug: "plomeria", citySlug: "rosario", title: "Pérdida debajo de la bacha", status: "ABIERTA", urgency: "URGENTE_24H", ageDays: 0, description: "Se juntó agua en el mueble de la cocina, la pérdida parece venir del sifón o la flexible. Necesito resolverlo hoy." });
  await createRequest({ clientEmail: "cliente3@oficios.local", proSlug: "carpinteria-rios", catSlug: "carpinteria", citySlug: "cordoba", title: "Mueble a medida para el lavadero", status: "ABIERTA", ageDays: 2, estimatedBudget: 250000, description: "Busco un mueble de melamina a medida (1,60 x 0,60) con bacha incluida y dos puertas. Tengo las medidas tomadas." });
  await createRequest({
    clientEmail: "cliente4@oficios.local", proSlug: "construcciones-sosa", catSlug: "albanileria", citySlug: "la-plata", title: "Humedad en pared del dormitorio", status: "COTIZADA", ageDays: 4,
    description: "Apareció una mancha de humedad en la pared que da al patio. Se descascara la pintura en la parte baja.",
    quote: { price: 180000, description: "Picado del revoque dañado, aplicación de hidrófugo y revoque nuevo con terminación lista para pintar.", availability: "La semana que viene", estimatedTime: "3 días", status: "ENVIADA" },
    messages: [
      { from: "pro", body: "Hola Romina, ¿la mancha está de los dos lados de la pared o solo adentro?" },
      { from: "cliente", body: "Solo adentro. Afuera la pared se ve bien.", unread: true },
    ],
  });
  await createRequest({
    clientEmail: "cliente5@oficios.local", proSlug: "herreria-moreno", catSlug: "herreria", citySlug: "mendoza", title: "Reja para ventana del frente", status: "COTIZADA", ageDays: 5,
    description: "Necesito una reja para una ventana de 1,50 x 1,10. Algo simple pero seguro, con anclaje a la pared.",
    quote: { price: 220000, description: "Reja de hierro macizo 12mm con marco, antióxido y pintura negra, colocación incluida.", availability: "10 días de fabricación", estimatedTime: "Colocación en 1 día", status: "ENVIADA" },
  });
  await createRequest({
    clientEmail: "cliente6@oficios.local", proSlug: "clima-sur", catSlug: "aire-acondicionado", citySlug: "buenos-aires", title: "Instalar split en dormitorio", status: "COTIZADA", ageDays: 3, estimatedBudget: 150000,
    description: "Compré un split de 3000 frigorías. La unidad exterior iría en un balcón a 3 metros. Caño pasante ya existe de un equipo anterior.",
    quote: { price: 130000, description: "Instalación completa con soportes, vacío de cañería y puesta en marcha. Materiales incluidos hasta 3 metros.", availability: "Jueves o viernes", estimatedTime: "4 horas", status: "ENVIADA" },
    messages: [
      { from: "cliente", body: "Hola, ¿la cotización incluye los soportes de la unidad exterior?" },
      { from: "pro", body: "Sí, soportes y tornillería incluidos. Solo quedaría fuera algún metro extra de caño si hiciera falta." },
      { from: "cliente", body: "Perfecto, lo hablo con mi marido y te confirmo." },
    ],
  });
  await createRequest({
    clientEmail: "cliente2@oficios.local", proSlug: "electro-medina", catSlug: "electricidad", citySlug: "rosario", title: "Renovar instalación del quincho", status: "ACEPTADA", ageDays: 7,
    description: "El quincho tiene una instalación precaria. Quiero cableado nuevo, 4 tomas, 2 apliques y una térmica propia.",
    quote: { price: 195000, description: "Cableado normalizado completo, tablero secundario con térmica y disyuntor, tomas y apliques colocados.", availability: "Arranco el lunes", estimatedTime: "2 días", status: "ACEPTADA" },
    messages: [
      { from: "pro", body: "Confirmado el lunes 8 hs. Cualquier cambio te aviso por acá." },
      { from: "cliente", body: "Dale, gracias. El portón queda abierto, entrá tranquilo." },
      { from: "pro", body: "Perfecto. Llevo todo el material el mismo lunes." },
      { from: "cliente", body: "Genial, nos vemos." },
    ],
  });
  await createRequest({
    clientEmail: "cliente3@oficios.local", proSlug: "clima-cordoba", catSlug: "aire-acondicionado", citySlug: "cordoba", title: "Service de dos splits", status: "ACEPTADA", ageDays: 6,
    description: "Dos equipos (living y dormitorio) sin service hace 3 años. Limpieza y control general.",
    quote: { price: 90000, description: "Service completo de ambos equipos con limpieza profunda y control de carga.", availability: "Sábado a la mañana", estimatedTime: "3 horas", status: "ACEPTADA" },
  });
  await createRequest({
    clientEmail: "cliente4@oficios.local", proSlug: "jardines-luna", catSlug: "jardineria", citySlug: "la-plata", title: "Poda y limpieza del fondo", status: "EN_PROGRESO", ageDays: 9,
    description: "El fondo está muy descuidado: hay que podar dos árboles medianos, cortar el pasto y retirar los restos.",
    quote: { price: 85000, description: "Poda de ambos árboles, corte y bordeado de césped, retiro de restos incluido.", availability: "Empiezo el miércoles", estimatedTime: "2 jornadas", status: "ACEPTADA" },
    messages: [
      { from: "pro", body: "Hoy terminé la poda del paraíso. Mañana sigo con el resto y retiro todo." },
      { from: "cliente", body: "¡Quedó muy bien! Hasta mañana." },
      { from: "pro", body: "¡Gracias! Nos vemos mañana a las 9." },
    ],
  });
  await createRequest({
    clientEmail: "cliente5@oficios.local", proSlug: "instalaciones-paez", catSlug: "montajes", citySlug: "mendoza", title: "Colgar TV y estantes flotantes", status: "FINALIZADA", ageDays: 18,
    description: "TV de 55 pulgadas con soporte movible en pared de ladrillo, más 3 estantes flotantes en la misma pared.",
    quote: { price: 40000, description: "Colocación de soporte y estantes con fijaciones apropiadas, nivelado y prueba de carga.", availability: "Mañana", estimatedTime: "2 horas", status: "ACEPTADA" },
    // FINALIZADA sin reseña → reseña pendiente para cliente5
  });
  await createRequest({
    clientEmail: "cliente6@oficios.local", proSlug: "cerrajeria-herrera", catSlug: "cerrajeria", citySlug: "buenos-aires", title: "Cambio de cerradura de entrada", status: "FINALIZADA", ageDays: 25,
    description: "Quiero cambiar la cerradura de la puerta de entrada por una de mayor seguridad (perdí un juego de llaves).",
    quote: { price: 70000, description: "Cerradura doble paleta de alta seguridad, colocación y 4 copias de llave.", availability: "Hoy mismo", estimatedTime: "1 hora", status: "ACEPTADA" },
  });
  await createRequest({
    clientEmail: "cliente2@oficios.local", proSlug: "pintura-ferreyra", catSlug: "pintura", citySlug: "rosario", title: "Pintar living y pasillo", status: "FINALIZADA", ageDays: 30,
    description: "Living de 4x5 y pasillo. Paredes en buen estado, solo hay que enduir algunos detalles. Color a definir.",
    quote: { price: 160000, description: "Enduido de imperfecciones, dos manos de látex premium en muros y cielorraso del living y pasillo.", availability: "Próxima semana", estimatedTime: "4 días", status: "ACEPTADA" },
  });
  await createRequest({
    clientEmail: "cliente3@oficios.local", proSlug: "albanileria-bustos", catSlug: "albanileria", citySlug: "cordoba", title: "Tabique divisor en local", status: "CANCELADA", ageDays: 14,
    cancelReason: "Cambié de local, ya no hace falta el trabajo.",
    description: "Necesito dividir un local de 6x8 con un tabique de durlock con puerta.",
    quote: { price: 140000, description: "Tabique de durlock con estructura, puerta placa incluida y terminación lista para pintar.", availability: "A coordinar", status: "RECHAZADA", rejectReason: "Solicitud cancelada" },
  });

  // ---------- 6c. Solicitudes históricas FINALIZADAS (una por reseña) ----------
  const historicalClients = CLIENTS.filter((c) => c.email !== "cliente@oficios.local");
  let hist = 0;
  let hiddenReviewId: string | null = null;
  for (const [proSlug, count] of Object.entries(REVIEWS_PER_PRO)) {
    const pro = PROS.find((p) => p.slug === proSlug)!;
    for (let i = 0; i < count; i++) {
      const client = historicalClients[hist % historicalClients.length]!;
      // El pro seed destacado mantiene un promedio alto (~4.75 con la reseña 5★ del par seed)
      const pool =
        proSlug === "electricidad-perez"
          ? REVIEW_POOL.filter((r) => r.rating >= 4)[i % 10]!
          : REVIEW_POOL[(hist * 3 + i) % REVIEW_POOL.length]!;
      const isHidden = proSlug === "clima-sur" && i === 4; // 1 reseña moderada (oculta)
      const ageDays = 40 + hist * 2 + i;
      const req = await createRequest({
        clientEmail: client.email, proSlug, catSlug: pro.cats[0]!, citySlug: pro.base,
        title: `${HISTORICAL_TITLES[(hist + i) % HISTORICAL_TITLES.length]!} (${pro.cats[0]!.replaceAll("-", " ")})`,
        description: "Trabajo realizado y finalizado a través de OficiosCerca. Los detalles se coordinaron por mensajes.",
        status: "FINALIZADA", ageDays,
        quote: { price: 30000 + ((hist * 7 + i) % 12) * 15000, description: "Trabajo completo según lo conversado, materiales y mano de obra incluidos.", availability: "Coordinado con el cliente", status: "ACEPTADA" },
        review: isHidden
          ? { rating: 1, comment: "Comentario ofensivo retirado por moderación (contenido de prueba).", hidden: true }
          : { rating: pool.rating, comment: pool.comment },
      });
      if (isHidden) {
        const r = await prisma.review.findUnique({ where: { jobRequestId: req.id } });
        hiddenReviewId = r?.id ?? null;
      }
      hist++;
    }
  }
  console.log(`[seed] Solicitudes: ${createdRequests.length} (8 del par seed, 12 variadas, ${hist} históricas con reseña)`);

  // ---------- 7. Favoritos ----------
  const favorites: Array<[string, string]> = [
    ["cliente@oficios.local", "electricidad-perez"],
    ["cliente@oficios.local", "clima-sur"],
    ["cliente@oficios.local", "plomeria-rodriguez"],
    ["cliente2@oficios.local", "sanitarios-villalba"],
    ["cliente2@oficios.local", "electro-medina"],
    ["cliente4@oficios.local", "construcciones-sosa"],
    ["cliente4@oficios.local", "jardines-luna"],
    ["cliente5@oficios.local", "herreria-moreno"],
  ];
  await prisma.favorite.createMany({
    data: favorites.map(([email, slug]) => ({ clientId: clientIds[email]!, professionalId: proProfileId[slug]! })),
  });

  // ---------- 8. Reportes ----------
  if (hiddenReviewId) {
    await prisma.report.create({
      data: {
        reporterId: proUserId["clima-sur"]!, targetType: "RESENA", reviewId: hiddenReviewId,
        reason: "CONTENIDO_INAPROPIADO", detail: "La reseña contiene insultos y no describe el trabajo realizado.",
        status: "RESUELTO", resolvedById: admin.id, resolvedAt: daysAgo(5),
        resolutionNote: "Reseña ocultada por lenguaje ofensivo. El promedio del profesional fue recalculado.",
        createdAt: daysAgo(7),
      },
    });
  }
  await prisma.report.create({
    data: {
      reporterId: clientIds["cliente3@oficios.local"]!, targetType: "PROFESIONAL",
      professionalId: proProfileId["plomeria-coronel"]!,
      reason: "DATOS_FALSOS", detail: "El perfil dice ser matriculado pero no pudo mostrar la matrícula cuando se lo pedí.",
      status: "ABIERTO", createdAt: daysAgo(2),
    },
  });
  const someVisibleReview = await prisma.review.findFirst({
    where: { professionalId: proProfileId["plomeria-rodriguez"]!, status: "VISIBLE" },
  });
  if (someVisibleReview) {
    await prisma.report.create({
      data: {
        reporterId: proUserId["plomeria-rodriguez"]!, targetType: "RESENA", reviewId: someVisibleReview.id,
        reason: "OTRO", detail: "Creo que esta reseña es de un trabajo que no hice yo.",
        status: "DESCARTADO", resolvedById: admin.id, resolvedAt: daysAgo(10),
        resolutionNote: "Se verificó la solicitud asociada: la reseña corresponde a un trabajo finalizado real.",
        createdAt: daysAgo(12),
      },
    });
  }

  // ---------- 9. Log de acciones admin ----------
  const verifiedSample = PROS.filter((p) => p.verif !== "PENDIENTE").slice(0, 6);
  for (const p of verifiedSample) {
    await prisma.adminActionLog.create({
      data: {
        adminId: admin.id,
        action: p.verif === "VERIFICADO" ? "VERIFICAR_PROFESIONAL" : "RECHAZAR_VERIFICACION",
        entityType: "ProfessionalProfile", entityId: proProfileId[p.slug]!,
        detail: { businessName: p.businessName }, createdAt: daysAgo(30),
      },
    });
  }
  if (hiddenReviewId) {
    await prisma.adminActionLog.create({
      data: { adminId: admin.id, action: "OCULTAR_RESENA", entityType: "Review", entityId: hiddenReviewId, detail: { motivo: "Lenguaje ofensivo" }, createdAt: daysAgo(5) },
    });
  }
  await prisma.adminActionLog.create({
    data: { adminId: admin.id, action: "RESOLVER_REPORTE", entityType: "Report", entityId: "seed", detail: { resultado: "RESUELTO" }, createdAt: daysAgo(5) },
  });
  await prisma.adminActionLog.create({
    data: { adminId: admin.id, action: "EDITAR_CATEGORIA", entityType: "Category", entityId: catId["electricidad"]!, detail: { cambio: "Descripción actualizada" }, createdAt: daysAgo(20) },
  });

  // ---------- 10. Recalcular ratings denormalizados (solo reseñas VISIBLES) ----------
  await prisma.professionalProfile.updateMany({ data: { ratingAvg: 0, ratingCount: 0 } });
  const groups = await prisma.review.groupBy({
    by: ["professionalId"],
    where: { status: "VISIBLE" },
    _avg: { rating: true },
    _count: { _all: true },
  });
  for (const g of groups) {
    await prisma.professionalProfile.update({
      where: { id: g.professionalId },
      data: { ratingAvg: Math.round((g._avg.rating ?? 0) * 100) / 100, ratingCount: g._count._all },
    });
  }
  console.log(`[seed] Ratings recalculados para ${groups.length} profesionales`);

  // ---------- Resumen ----------
  const counts = {
    usuarios: await prisma.user.count(),
    perfiles: await prisma.professionalProfile.count(),
    solicitudes: await prisma.jobRequest.count(),
    cotizaciones: await prisma.quote.count(),
    mensajes: await prisma.message.count(),
    resenas: await prisma.review.count(),
    favoritos: await prisma.favorite.count(),
    reportes: await prisma.report.count(),
    verificaciones: await prisma.verificationRequest.count(),
  };
  console.log("[seed] Terminado:", counts);
}

main()
  .catch((e) => {
    console.error("[seed] ERROR:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
