/**
 * Catálogos de la tienda. Cada uno tiene su propia página.
 * Para mostrar un producto en un catálogo, agrega su `id` (de products.ts) en `productIds`.
 * Un mismo producto puede estar en varios catálogos.
 */
export type CatalogSlug = "general" | "navidad" | "cumpleanos" | "madres";

export type Catalog = {
  slug: CatalogSlug;
  /** Nombre corto en el menú */
  menuLabel: string;
  path: "/" | "/navidad" | "/cumpleanos" | "/madres";
  badge: string;
  heading: string;
  sectionTitle: string;
  /** Primera línea del mensaje de WhatsApp */
  orderTitle: string;
  seoTitle: string;
  seoDescription: string;
  productIds: string[];
};

export const catalogs: Catalog[] = [
  {
    slug: "general",
    menuLabel: "Detalles para toda ocasión",
    path: "/",
    badge: "Detalles para toda ocasión",
    heading: "Detalles con sabor a chocolate para cualquier momento",
    sectionTitle: "Nuestros detalles",
    orderTitle: "Pedido Chococeres",
    seoTitle: "Chococeres | Chocolates y detalles para regalar",
    seoDescription:
      "Chocolates rellenos, frases personalizadas, frascos y fresas con chocolate. Haz tu pedido por WhatsApp. El Santuario - Antioquia.",
    productIds: ["chocolates-rellenos", "chocolate-frase", "frasco-dulce-momento", "fresas-chocolate"],
  },
  {
    slug: "navidad",
    menuLabel: "Navidad",
    path: "/navidad",
    badge: "Catálogo de Navidad 2026",
    heading: "Esta Navidad, regala momentos con sabor a chocolate",
    sectionTitle: "Dulces para esta Navidad",
    orderTitle: "Pedido Navideño Chococeres",
    seoTitle: "Catálogo Navideño Chococeres | Chocolates para regalar",
    seoDescription:
      "Chocolates rellenos, frases personalizadas, fresas con chocolate y anchetas navideñas. Pide por WhatsApp. El Santuario - Antioquia.",
    productIds: ["chocolates-rellenos", "chocolate-frase", "frasco-dulce-momento", "fresas-chocolate", "ancheta-navidena"],
  },
  {
    slug: "cumpleanos",
    menuLabel: "Cumpleaños",
    path: "/cumpleanos",
    badge: "Catálogo de cumpleaños",
    heading: "Celebra su cumpleaños con un detalle de chocolate",
    sectionTitle: "Sorpresas de cumpleaños",
    orderTitle: "Pedido de Cumpleaños Chococeres",
    seoTitle: "Regalos de cumpleaños Chococeres | Chocolates personalizados",
    seoDescription:
      "Cajas de cumpleaños, mini tortas y chocolates con frase personalizada. Haz tu pedido por WhatsApp. El Santuario - Antioquia.",
    productIds: ["caja-cumpleanos", "torta-chocolate-mini", "chocolate-frase", "fresas-chocolate"],
  },
  {
    slug: "madres",
    menuLabel: "Día de la Madre",
    path: "/madres",
    badge: "Catálogo Día de la Madre",
    heading: "Para mamá, el detalle más dulce",
    sectionTitle: "Regalos para mamá",
    orderTitle: "Pedido Día de la Madre Chococeres",
    seoTitle: "Día de la Madre Chococeres | Chocolates para mamá",
    seoDescription:
      "Corazones de chocolate, anchetas y fresas con chocolate para mamá. Haz tu pedido por WhatsApp. El Santuario - Antioquia.",
    productIds: ["corazon-mama", "ancheta-madres", "chocolate-frase", "fresas-chocolate"],
  },
];

export function getCatalog(slug: CatalogSlug): Catalog {
  return catalogs.find((c) => c.slug === slug)!;
}
