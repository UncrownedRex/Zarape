import { calculateOrder, type ComandaProduct, comandaReducer } from '@zarape/shared';
import { createContext, type ReactNode, use, useMemo, useReducer, useState } from 'react';
import type { Branch } from '@/lib/types';

function useComandaState() {
  const [lines, dispatch] = useReducer(comandaReducer, []);
  const [branch, setBranch] = useState<Branch | null>(null);
  const ticket = useMemo(() => calculateOrder(lines), [lines]);
  const pieces = useMemo(() => lines.reduce((sum, line) => sum + line.quantity, 0), [lines]);

  return {
    ...ticket,
    pieces,
    /** Sucursal donde se recoge el pedido (RF19). */
    branch,
    setBranch,
    add: (product: ComandaProduct) => dispatch({ type: 'add', product }),
    increase: (line: ComandaProduct) => dispatch({ type: 'increase', line }),
    decrease: (line: ComandaProduct) => dispatch({ type: 'decrease', line }),
    remove: (line: ComandaProduct) => dispatch({ type: 'remove', line }),
    clear: () => dispatch({ type: 'clear' }),
  };
}

export type Comanda = ReturnType<typeof useComandaState>;

const ComandaContext = createContext<Comanda | null>(null);

/** El pedido que arma el cliente: vive mientras navega entre Perfil, Ordenar y Revisar pedido. */
export function ComandaProvider({ children }: { children: ReactNode }) {
  const comanda = useComandaState();
  return <ComandaContext value={comanda}>{children}</ComandaContext>;
}

// oxlint-disable-next-line react/only-export-components -- el hook vive junto a su proveedor
export function useComanda(): Comanda {
  const comanda = use(ComandaContext);
  if (!comanda) throw new Error('useComanda va dentro de <ComandaProvider>.');
  return comanda;
}
