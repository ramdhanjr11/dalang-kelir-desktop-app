import { modelNames } from '../../../shared/rules';

/** A model that the app no longer offers shows its id. */
export const nameOfModel = (model: string): string =>
  Object.entries(modelNames).find(([id]) => id === model)?.[1] ?? model;
