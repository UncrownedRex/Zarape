import { Button } from '@zarape/ui/components/button';
import { Skeleton } from '@zarape/ui/components/skeleton';
import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { saveBranchId } from '@/lib/branch';
import type { Branch } from '@/lib/types';

/** La tableta pregunta una vez en qué sucursal está; queda guardado en el dispositivo. */
export function BranchPicker({ onPick }: { onPick: (branchId: number) => void }) {
  const [branches, setBranches] = useState<Branch[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Branch[]>('GET', '/menu/branches').then(setBranches, (e: unknown) =>
      setError(e instanceof ApiError ? e.message : 'Algo salió mal.'),
    );
  }, []);

  return (
    <main className="mx-auto flex min-h-svh max-w-xl flex-col justify-center gap-6 p-6">
      <h1 className="font-heading text-[40px]/11">¿En qué sucursal está esta tableta?</h1>
      {error ? (
        <div className="flex flex-col items-start gap-4">
          <p className="text-lg" role="alert">
            {error}
          </p>
          <Button size="xl" onClick={() => location.reload()}>
            Intentar otra vez
          </Button>
        </div>
      ) : branches === null ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <ul className="flex flex-col gap-3">
          {branches.map((branch) => (
            <li key={branch.id}>
              <Button
                variant="outline"
                className="h-auto min-h-14 w-full flex-col items-start gap-0 py-3 text-left whitespace-normal"
                onClick={() => {
                  saveBranchId(branch.id);
                  onPick(branch.id);
                }}
              >
                <span className="font-heading text-xl">{branch.name}</span>
                <span className="font-normal">{branch.address}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
