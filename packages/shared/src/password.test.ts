import { describe, expect, it } from 'vitest';
import { passwordError } from './password.js';

describe('passwordError (RF17)', () => {
  it('acepta 12 caracteres que empiezan con letra y traen mayúscula, minúscula, número y símbolo', () => {
    expect(passwordError('Ab3*cdEf9_gH')).toBeNull();
    expect(passwordError('Brunch_2026$')).toBeNull();
  });

  it('pide exactamente 12 caracteres', () => {
    expect(passwordError('Ab3*cdEf9_g')).toBe('La contraseña lleva: 12 caracteres.');
    expect(passwordError('Ab3*cdEf9_gHi')).toBe('La contraseña lleva: 12 caracteres.');
  });

  it('pide empezar con letra', () => {
    expect(passwordError('1b3*cdEf9_gH')).toBe('La contraseña lleva: empieza con letra.');
    expect(passwordError('_b3*cdEf9agH')).toBe('La contraseña lleva: empieza con letra.');
  });

  it('pide mayúscula, minúscula, número y uno de * $ _', () => {
    expect(passwordError('ab3*cdef9_gh')).toBe('La contraseña lleva: una mayúscula.');
    expect(passwordError('AB3*CDEF9_GH')).toBe('La contraseña lleva: una minúscula.');
    expect(passwordError('Abc*cdEfg_gH')).toBe('La contraseña lleva: un número.');
    expect(passwordError('Ab3acdEf9agH')).toBe('La contraseña lleva: uno de * $ _.');
  });

  it('no acepta otros símbolos ni espacios', () => {
    expect(passwordError('Ab3*cdEf9_g!')).toBe('La contraseña lleva: solo letras, números y * $ _.');
    expect(passwordError('Ab3*cd f9_gH')).toBe('La contraseña lleva: solo letras, números y * $ _.');
  });
});
