/** Error cuyo mensaje es seguro mostrar al usuario. */
export class AppError extends Error {}
export class ForbiddenError extends AppError {
  constructor(message = "No tienes permiso para hacer esto.") {
    super(message);
  }
}
