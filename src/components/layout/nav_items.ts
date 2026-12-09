/** Sidebar entries. Only sections that are fully implemented are listed. */
export type Nav_Item = { href: string; label: string; icon: "dashboard" | "search" | "persons" | "cases" | "quick" | "settings" };

export const nav_items: Nav_Item[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/search", label: "Buscar", icon: "search" },
  { href: "/persons", label: "Personas", icon: "persons" },
  { href: "/cases", label: "Expedientes", icon: "cases" },
  { href: "/quick_register", label: "Registro rápido", icon: "quick" },
  { href: "/settings", label: "Configuración", icon: "settings" },
];
