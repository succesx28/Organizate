/**
 * Error whose message is safe to show to the user (Spanish, no personal data).
 * Anything else that escapes an action is reported as a generic error.
 */
export class Domain_Error extends Error {
  constructor(
    public readonly public_message: string,
    public readonly field_errors?: Record<string, string[]>,
  ) {
    super(public_message);
    this.name = "Domain_Error";
  }
}

/** Resource missing OR belonging to another law firm: both look identical to the caller. */
export class Not_Found_Error extends Domain_Error {
  constructor() {
    super("No se encontró el registro solicitado.");
    this.name = "Not_Found_Error";
  }
}
