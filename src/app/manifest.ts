import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "PacknTry",
    short_name: "PacknTry",
    description:
      "Factory-to-customer packaging marketplace, wholesale ordering, and manufacturing business platform.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    theme_color: "#0E5A36",
    background_color: "#F8FAF7",
    lang: "en-IN",
    categories: ["shopping", "business"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Browse Products",
        short_name: "Products",
        url: "/products",
      },
      {
        name: "Shopping Cart",
        short_name: "Cart",
        url: "/cart",
      },
      {
        name: "My Orders",
        short_name: "Orders",
        url: "/customer/orders",
      },
    ],
  };
}
