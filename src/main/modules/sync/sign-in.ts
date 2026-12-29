import type { Google } from './google-sign-in.adapter';

/** The sign-in that is open in the browser. There is never more than one. */
export class SignIn {
  readonly #google: Google;
  #current: AbortController | undefined;

  constructor(google: Google) {
    this.#google = google;
  }

  ask(secret: string): Promise<string> {
    this.cancel();
    this.#current = new AbortController();
    return this.#google.signIn(secret, this.#current.signal);
  }

  cancel(): void {
    this.#current?.abort();
  }
}
