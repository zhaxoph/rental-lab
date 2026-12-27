// The build places the shared rental model next to this browser module.
import { createRentals } from './rentals.js';

export const mode = 'Demo in this tab only. Reload to reset.';
export const { createQuote, confirm, getInbox } = createRentals();
