import { type CardInput, cardError } from '@zarape/shared';

/** Lo que se captura de la tarjeta, como texto (RF17). */
export interface CardValues {
  number: string;
  holderName: string;
  expMonth: string;
  expYear: string;
  cvv: string;
}

export const EMPTY_CARD: CardValues = { number: '', holderName: '', expMonth: '', expYear: '', cvv: '' };

export function toCard(values: CardValues): CardInput {
  return {
    number: values.number,
    holderName: values.holderName,
    expMonth: Number(values.expMonth),
    expYear: Number(values.expYear),
    cvv: values.cvv,
  };
}

/** Mensaje del primer dato inválido de la tarjeta, o `null`. */
export const cardValuesError = (values: CardValues) => cardError(toCard(values));