
export type Product = {
  id: string;
  name: string;
  description: string;
  /** Precio en pesos colombianos, sin puntos (ej. 30000) */
  price: number;
  /** Foto del producto: importala desde src/assets. Mientras sea null se ve un espacio decorado. */
  image: string | null;
  /** Galería opcional (la primera es la portada). */
  images?: string[];
  tag?: string;
  /** Rellenos habilitados para este producto */
  toppingIds?: string[];
  /** El cliente puede escribir una frase en chocolate */
  phraseEnabled?: boolean;
  /** Límite de letras configurado para la frase de este producto (1 a 30). */
  phraseMaxLength?: number;
};

/**
 * Productos de ejemplo. Edita nombre, descripción, precio o foto aquí.
 * Para agregar un producto, copia un bloque y cambia su `id`.
 * Para poner una foto: guárdala en src/assets, impórtala arriba
 * (ej. import fresas from "@/assets/fresas.jpg") y usa `image: fresas`.
 */
export const products: Product[] = [
  {
    id: "chocolates-rellenos",
    name: "Caja de chocolates rellenos",
    description: "12 bombones artesanales rellenos de arequipe, maracuyá y frutos rojos.",
    price: 30000,
    image: null,
    tag: "El favorito",
  },
  {
    id: "chocolate-frase",
    name: "Chocolate con frase personalizada",
    description: "Barra de chocolate con tu mensaje especial. Escríbelo en la nota del pedido.",
    price: 18000,
    image: null,
    tag: "Personalizado",
  },
  {
    id: "frasco-dulce-momento",
    name: "Frasco “Dulce momento”",
    description: "Frasco lleno de chocolates especiales y rellenos para compartir.",
    price: 25000,
    image: null,
  },
  {
    id: "fresas-chocolate",
    name: "Fresas con chocolate",
    description: "Caja de 7 fresas frescas bañadas en chocolate con decoración navideña.",
    price: 28000,
    image: null,
  },
  {
    id: "ancheta-navidena",
    name: "Ancheta navideña",
    description: "Chocolates, frascos, bombones y vino en caja de regalo con moño rojo.",
    price: 85000,
    image: null,
    tag: "Para regalar",
  },
  {
    id: "caja-cumpleanos",
    name: "Caja de cumpleaños",
    description: "Bombones rellenos con globo y mensaje de feliz cumpleaños.",
    price: 35000,
    image: null,
    tag: "Para celebrar",
  },
  {
    id: "torta-chocolate-mini",
    name: "Mini torta de chocolate",
    description: "Torta individual de chocolate con vela y decoración de colores.",
    price: 22000,
    image: null,
  },
  {
    id: "corazon-mama",
    name: "Corazón de chocolate para mamá",
    description: "Corazón relleno de bombones con la frase que quieras para ella.",
    price: 40000,
    image: null,
    tag: "Con amor",
  },
  {
    id: "ancheta-madres",
    name: "Ancheta Día de la Madre",
    description: "Chocolates, fresas con chocolate y flores en caja de regalo.",
    price: 90000,
    image: null,
  },
];
