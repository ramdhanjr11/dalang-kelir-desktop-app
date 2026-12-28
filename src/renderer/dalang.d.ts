import type { DalangApi } from '../shared/api';

declare global {
  interface Window {
    /** The only way out of the UI. The preload script provides it. */
    dalang: DalangApi;
  }
}
