import type { ComponentProps } from "react"
import { cn } from "cn"
import {
  BellRingingIcon,
  CheckIcon,
  FireIcon,
  HourglassIcon,
  type Icon,
  ReceiptIcon,
  XIcon,
} from "@phosphor-icons/react"

/** Mismos valores que `OrderStatus` de `@zarape/shared`. */
export type OrderStatusKey = "PENDING" | "PAID" | "IN_KITCHEN" | "READY" | "DELIVERED" | "CANCELLED"

/**
 * Estados de comanda (branding/README.md): relleno + texto + ícono, nunca solo color.
 * Iguales en papel y en mesa.
 */
export const ORDER_STATUS: Record<OrderStatusKey, { label: string; icon: Icon; className: string }> = {
  PENDING: { label: "Por pagar", icon: HourglassIcon, className: "bg-papel text-tinta" },
  PAID: { label: "Pagada", icon: ReceiptIcon, className: "bg-jarra text-carta" },
  IN_KITCHEN: { label: "En cocina", icon: FireIcon, className: "bg-maiz text-tinta" },
  READY: { label: "Lista", icon: BellRingingIcon, className: "bg-nopal text-carta" },
  DELIVERED: { label: "Entregada", icon: CheckIcon, className: "bg-papel text-tinta" },
  CANCELLED: { label: "Cancelada", icon: XIcon, className: "bg-chile text-carta" },
}

/** Insignia del estado de una comanda. */
export function OrderStatusBadge({
  status,
  className,
  ...props
}: { status: OrderStatusKey } & ComponentProps<"span">) {
  const { label, icon: StatusIcon, className: fill } = ORDER_STATUS[status]
  return (
    <span
      className={cn(
        "inline-flex h-7 w-fit shrink-0 items-center gap-1.5 rounded-sm border-2 border-tinta px-2 text-sm font-semibold whitespace-nowrap",
        fill,
        className
      )}
      {...props}
    >
      <StatusIcon weight="bold" className="size-4" aria-hidden />
      {label}
    </span>
  )
}
