export const LINE_STATUS = { PAID: "Pagado", SHIPPED: "Enviado", DELIVERED: "Entregado" } as const;
export const formatDate = (date: Date) => new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "America/Bogota" }).format(date);
