export function No_Permission({ message = "No tienes permiso para ver esta sección." }: { message?: string }) {
  return (
    <div role="alert" className="rounded-xl border border-dashed p-10 text-center">
      <p className="font-medium">Acceso restringido</p>
      <p className="text-muted-foreground mt-1 text-sm">{message}</p>
    </div>
  );
}
