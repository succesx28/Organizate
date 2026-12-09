import type { Member_Role, Permission } from "@/lib/auth/permissions";

export const role_labels: Record<Member_Role, string> = {
  admin: "Administrador",
  lawyer: "Abogado",
  assistant: "Asistente",
  read_only: "Solo lectura",
};

export const permission_labels: Record<Permission, string> = {
  "person.read": "Ver personas",
  "person.create": "Registrar personas",
  "person.update": "Editar personas",
  "person.archive": "Archivar personas",
  "person.reveal_protected": "Revelar datos protegidos",
  "case.read": "Ver expedientes",
  "case.create": "Registrar expedientes",
  "case.update": "Editar expedientes",
  "case.archive": "Archivar expedientes",
  "participant.manage": "Gestionar participantes",
  "document.read": "Ver documentos",
  "document.upload": "Subir documentos",
  "document.download": "Descargar documentos",
  "document.delete": "Eliminar documentos",
  "tag.manage": "Gestionar etiquetas",
  "data.export": "Exportar datos",
  "audit.read": "Ver auditoría",
  "member.manage": "Gestionar miembros",
  "firm.settings": "Configurar el estudio",
};
