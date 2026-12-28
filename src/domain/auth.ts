export type PublicUser = {
  id: number;
  email: string;
  displayName: string;
  role: "member" | "student" | "super_admin";
};

export type AuthSession = {
  credential: string;
  expiresIn: number;
};

export type FieldErrors = Record<string, string[]>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateSignupEmail(email: string): FieldErrors {
  return EMAIL_PATTERN.test(email.trim())
    ? {}
    : { email: ["Saisissez une adresse email valide."] };
}

export function validateSignupConfirmation(input: {
  email: string;
  code: string;
  displayName: string;
  password: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  const email = input.email.trim();
  const code = input.code.trim();
  const displayName = input.displayName.trim();
  const password = input.password;

  Object.assign(errors, validateSignupEmail(email));

  if (!code) errors.code = ["Saisissez le code reçu."];
  if (!displayName) errors.display_name = ["Saisissez votre nom affiché."];

  const passwordErrors: string[] = [];
  if (password.length < 12) {
    passwordErrors.push("Le mot de passe doit contenir au moins 12 caractères.");
  }
  if (displayName && password.toLowerCase() === displayName.toLowerCase()) {
    passwordErrors.push("Le mot de passe doit être différent du nom affiché.");
  } else if (email && password.toLowerCase() === email.toLowerCase()) {
    passwordErrors.push("Le mot de passe doit être différent de l’adresse email.");
  } else if (email && password.toLowerCase().includes(email.toLowerCase())) {
    passwordErrors.push("Le mot de passe doit être différent de l’adresse email.");
  }
  if (passwordErrors.length) errors.password = passwordErrors;

  return errors;
}

