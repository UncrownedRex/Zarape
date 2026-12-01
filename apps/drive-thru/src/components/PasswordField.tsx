import { CheckCircleIcon, CircleIcon, EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';
import { PASSWORD_LENGTH, PASSWORD_RULES } from '@zarape/shared';
import { Input } from '@zarape/ui/components/input';
import { useId, useState } from 'react';

/**
 * Contraseña nueva (RF17): 12 caracteres, empieza con letra, mayúsculas, minúsculas, números y `* $ _`.
 * La lista marca cada regla conforme se cumple.
 */
export function PasswordField({
  label = 'Contraseña',
  value,
  onChange,
  invalid,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete="new-password"
          maxLength={PASSWORD_LENGTH}
          aria-invalid={invalid || undefined}
          aria-describedby={`${id}-rules`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="pr-12"
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md outline-none focus-visible:outline-3 focus-visible:outline-ring"
        >
          {visible ? <EyeSlashIcon size={22} weight="bold" /> : <EyeIcon size={22} weight="bold" />}
        </button>
      </div>
      <ul id={`${id}-rules`} className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
        {PASSWORD_RULES.map((rule) => {
          const met = value.length > 0 && rule.test(value);
          return (
            <li key={rule.label} className={met ? 'flex items-center gap-1.5 font-semibold text-exito' : 'flex items-center gap-1.5 text-muted-foreground'}>
              {met ? <CheckCircleIcon weight="fill" className="size-4 shrink-0" aria-hidden /> : <CircleIcon className="size-4 shrink-0" aria-hidden />}
              {rule.label}
              <span className="sr-only">{met ? ' (listo)' : ' (falta)'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
