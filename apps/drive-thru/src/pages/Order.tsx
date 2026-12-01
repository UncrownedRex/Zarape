import { CoffeeIcon, ForkKnifeIcon, type Icon, MapPinIcon, NavigationArrowIcon, PackageIcon, PlusIcon, ReceiptIcon } from '@phosphor-icons/react';
import { type ComandaProduct, type ProductType, sortByDistance } from '@zarape/shared';
import { Button } from '@zarape/ui/components/button';
import { ProductCard } from '@zarape/ui/components/product-card';
import { Skeleton } from '@zarape/ui/components/skeleton';
import { useGeolocation } from '@zarape/ui/hooks/use-geolocation';
import { cn } from '@zarape/ui/lib/utils';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useComanda } from '@/comanda';
import { OrderSheet } from '@/components/OrderSheet';
import { api, errorMessage, photoSrc } from '@/lib/api';
import { formatCardPrice, formatDistance, formatPrice } from '@/lib/format';
import type { Branch, Menu, MenuCombo, MenuProduct } from '@/lib/types';

type Product = MenuProduct | MenuCombo;

/** RF19: menú por categorías: Alimentos, Bebidas, Combos. */
const SECTIONS: { type: ProductType; key: keyof Menu; label: string; icon: Icon }[] = [
  { type: 'FOOD', key: 'foods', label: 'Alimentos', icon: ForkKnifeIcon },
  { type: 'DRINK', key: 'drinks', label: 'Bebidas', icon: CoffeeIcon },
  { type: 'COMBO', key: 'combos', label: 'Combos', icon: PackageIcon },
];

function LoadError({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-start gap-4 p-5">
      <p className="text-lg" role="alert">
        {message}
      </p>
      <Button size="xl" onClick={() => location.reload()}>
        Intentar otra vez
      </Button>
    </div>
  );
}

/** RF19: ordenar. Primero la sucursal (por cercanía), luego el menú, el ticket, el pago y el QR. */
export function Order() {
  const comanda = useComanda();
  return comanda.branch ? <MenuStep /> : <BranchStep onPick={comanda.setBranch} />;
}

function BranchStep({ onPick }: { onPick: (branch: Branch) => void }) {
  const [branches, setBranches] = useState<Branch[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { position, status, request } = useGeolocation();

  useEffect(() => {
    api<Branch[]>('GET', '/menu/branches').then(setBranches, (e: unknown) => setError(errorMessage(e)));
    request();
  }, [request]);

  const sorted = useMemo(
    () => (branches && position ? sortByDistance(branches, position) : (branches ?? []).map((branch) => ({ ...branch, distanceKm: null }))),
    [branches, position],
  );

  if (error) return <LoadError message={error} />;

  return (
    <main className="flex flex-col gap-5 p-5">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-[28px]/8">¿Dónde lo recoges?</h1>
        <p className="text-muted-foreground" aria-live="polite">
          {status === 'granted' && 'De la más cercana a la más lejana.'}
          {status === 'asking' && 'Buscando la más cercana…'}
          {status === 'denied' && 'Activa tu ubicación para ver primero la más cercana.'}
        </p>
      </div>
      {status === 'denied' && (
        <Button variant="outline" size="lg" className="self-start" onClick={request}>
          <NavigationArrowIcon weight="bold" data-icon="inline-start" />
          Usar mi ubicación
        </Button>
      )}

      {branches === null ? (
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Cargando sucursales">
          <Skeleton className="h-28 w-full rounded-carta" />
          <Skeleton className="h-28 w-full rounded-carta" />
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {sorted.map((branch, index) => (
            <li key={branch.id}>
              <button
                type="button"
                data-theme="papel"
                onClick={() => onPick(branch)}
                className="flex w-full items-stretch gap-3 rounded-carta border-3 border-tinta bg-carta p-2 text-left text-tinta shadow-carta outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-maiz"
              >
                <img
                  src={photoSrc(branch.photoUrl)}
                  alt=""
                  width={96}
                  height={96}
                  loading="lazy"
                  className="size-24 shrink-0 border-2 border-tinta bg-papel object-cover"
                />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 py-1">
                  <span className="font-heading text-xl">{branch.name}</span>
                  <span className="text-sm">{branch.address}</span>
                  <span className="text-sm text-muted-foreground">{branch.hours}</span>
                  {branch.distanceKm !== null && (
                    <span className="mt-auto flex items-center gap-1 font-semibold">
                      <MapPinIcon weight="fill" className="size-5 text-chile" aria-hidden />
                      {formatDistance(branch.distanceKm)}
                      {index === 0 && <span className="ml-1 rounded-sm bg-maiz px-1.5 text-sm">La más cercana</span>}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function description(product: Product): string {
  if (!('contents' in product) || product.contents.length === 0) return product.description;
  return product.contents.map((part) => (part.quantity > 1 ? `${part.quantity} ${part.name}` : part.name)).join(' + ');
}

function MenuStep() {
  const comanda = useComanda();
  const navigate = useNavigate();
  const [menu, setMenu] = useState<Menu | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [section, setSection] = useState<ProductType>('FOOD');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [added, setAdded] = useState('');

  useEffect(() => {
    api<Menu>('GET', '/menu').then(setMenu, (e: unknown) => setError(errorMessage(e)));
  }, []);

  if (error) return <LoadError message={error} />;

  const current = SECTIONS.find((item) => item.type === section)!;
  const products: Product[] = menu?.[current.key] ?? [];

  function add(product: ComandaProduct) {
    comanda.add(product);
    setAdded(`${product.name}: agregado a tu pedido`);
  }

  return (
    <>
      <header className="sticky top-0 z-10 flex flex-col gap-3 bg-mesa px-5 pt-4 pb-3">
        <div className="flex items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-1.5 font-semibold">
            <MapPinIcon weight="fill" className="size-5 shrink-0 text-maiz" aria-hidden />
            <span className="truncate">{comanda.branch?.name}</span>
          </p>
          <Button variant="outline" size="lg" onClick={() => comanda.setBranch(null)}>
            Cambiar
          </Button>
        </div>
        <nav aria-label="Categorías" className="grid grid-cols-3 gap-2">
          {SECTIONS.map(({ type, label, icon: SectionIcon }) => {
            const active = type === section;
            return (
              <button
                key={type}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setSection(type)}
                className={cn(
                  'flex h-11 items-center justify-center gap-1.5 rounded-full border-2 font-semibold outline-none transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring',
                  active ? 'border-tinta bg-maiz text-tinta' : 'border-mesa-linea',
                )}
              >
                <SectionIcon weight={active ? 'fill' : 'bold'} className="size-5" aria-hidden />
                {label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="px-5 pb-24">
        <h1 className="sr-only">{current.label}</h1>
        {menu === null ? (
          <div className="grid grid-cols-2 gap-4" aria-busy="true" aria-label="Cargando el menú">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="aspect-[13/20] rounded-carta" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <p className="py-12 text-center text-lg text-muted-foreground">Por ahora no hay nada aquí. Prueba otra categoría.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {products.map((product) => (
              <li key={product.id} className="flex">
                <ProductCard
                  className="w-full"
                  price={formatCardPrice(product.price)}
                  name={product.name}
                  description={description(product)}
                  photoSrc={photoSrc(product.photoUrl)}
                  action={
                    <Button
                      size="lg"
                      className="w-full bg-maiz text-tinta hover:bg-maiz"
                      aria-label={`Agregar ${product.name}`}
                      onClick={() => add({ type: section, productId: product.id, name: product.name, unitPrice: product.price })}
                    >
                      <PlusIcon weight="bold" data-icon="inline-start" />
                      Agregar
                    </Button>
                  }
                />
              </li>
            ))}
          </ul>
        )}
        <p className="sr-only" aria-live="polite">
          {added}
        </p>
      </main>

      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 mx-auto max-w-2xl border-t-2 border-mesa-linea bg-mesa p-3">
        <Button size="xl" className="w-full justify-between" disabled={comanda.pieces === 0} onClick={() => setSheetOpen(true)}>
          <span className="flex items-center gap-3">
            <ReceiptIcon weight="bold" />
            Ver pedido ({comanda.pieces})
          </span>
          <span className="tabular-nums">{formatPrice(comanda.total)}</span>
        </Button>
      </div>

      <OrderSheet open={sheetOpen} onOpenChange={setSheetOpen} onPaid={(order) => navigate(`/orders/${order.id}`)} />
    </>
  );
}
