import { HouseIcon, SignOutIcon } from '@phosphor-icons/react';
import { Button } from '@zarape/ui/components/button';
import { Separator } from '@zarape/ui/components/separator';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@zarape/ui/components/sidebar';
import { AnimatePresence, motion } from 'motion/react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '@/auth/session';
import { CATALOG_MENU, type MenuItem, SALES_MENU, SUPPORT_MENU } from './menu';

/** Elemento activo: maíz con tinta, como la carta elegida sobre la mesa. */
const ACTIVE = "data-[active=true]:bg-maiz! data-[active=true]:text-tinta!";

function NavItem({ item }: { item: MenuItem }) {
  const { pathname } = useLocation();
  const active = pathname.startsWith(item.path);
  const IconComponent = item.icon;
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={active} tooltip={item.label} size="lg" className={ACTIVE}>
        <NavLink to={item.path}>
          <IconComponent weight={active ? 'fill' : 'regular'} />
          <span>{item.label}</span>
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

/** Marco de la intranet (AppShell): barra lateral (mesa) + contenido con transición de pantalla. */
export function AppShell() {
  const { employee, logout } = useAuth();
  const { pathname } = useLocation();

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon" className="print:hidden">
        <SidebarHeader className="border-b border-sidebar-border group-data-[collapsible=icon]:px-1.5">
          <NavLink
            to="/"
            aria-label="El Zarape · Gestión"
            className="flex items-center gap-2 rounded-lg px-2 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
          >
            <img src="/isotipo.svg" alt="" width={64} height={64} className="size-16 shrink-0 group-data-[collapsible=icon]:size-8" />
            <span className="flex flex-col gap-1 group-data-[collapsible=icon]:hidden">
              <span className="font-heading text-2xl leading-none whitespace-nowrap">El Zarape</span>
              <span className="text-sm font-semibold leading-tight text-maiz">Gestión</span>
            </span>
          </NavLink>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === '/'} tooltip="Inicio" size="lg" className={ACTIVE}>
                    <NavLink to="/" end>
                      <HouseIcon weight={pathname === '/' ? 'fill' : 'regular'} />
                      <span>Inicio</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Ventas</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {SALES_MENU.map((o) => (
                  <NavItem key={o.path} item={o} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Catálogos</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {CATALOG_MENU.map((o) => (
                  <NavItem key={o.path} item={o} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Apoyo</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {SUPPORT_MENU.map((o) => (
                  <NavItem key={o.path} item={o} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={logout} tooltip="Salir" size="lg">
                <SignOutIcon />
                <span>Salir</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="print:m-0 print:shadow-none">
        <header className="flex h-14 items-center gap-2 border-b px-4 print:hidden">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 hidden data-[orientation=vertical]:h-5 md:block" />
          <p className="hidden flex-1 text-sm text-muted-foreground md:block">Sabor mexicano a tu ritmo.</p>
          <NavLink to="/" className="flex min-w-0 flex-1 items-center gap-1.5 rounded-sm focus-visible:outline-2 focus-visible:outline-ring md:hidden">
            <img src="/isotipo.svg" alt="" width={40} height={40} className="size-10 shrink-0" />
            <span className="font-heading text-lg leading-tight">El Zarape</span>
          </NavLink>
          <p className="hidden text-sm min-[420px]:block">
            <span className="font-semibold">{employee?.username}</span>
            <span className="hidden text-muted-foreground md:inline"> · Administrador</span>
          </p>
          <Button variant="ghost" size="sm" onClick={logout} className="md:hidden">
            Salir
          </Button>
        </header>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-8 print:max-w-none print:p-0"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </SidebarInset>
    </SidebarProvider>
  );
}
