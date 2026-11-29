import { HttpErrorResponse } from '@angular/common/http';

export const API_UNREACHABLE_MESSAGE =
  'API injoignable — lancez `npx nx serve api`.';

const MESSAGES_BY_STATUS: Readonly<Record<number, string>> = {
  0: API_UNREACHABLE_MESSAGE,
  400: 'Données refusées par le serveur : vérifiez le nom (1 à 80 caractères) et le modèle.',
  404: 'Ce restaurant n’existe plus.',
  413: 'Logo trop lourd : 1 Mo maximum.',
  415: 'Format de logo non pris en charge : PNG, JPEG ou WebP.',
};

/** User-facing (French) message for a failed API call. */
export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    return (
      MESSAGES_BY_STATUS[error.status] ??
      `Erreur du serveur (${error.status}). Réessayez.`
    );
  }
  return 'Erreur inattendue. Réessayez.';
}
