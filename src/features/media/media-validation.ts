export type FutureMediaError =
  | "payload-too-large"
  | "unsupported-media"
  | "invalid"
  | "rate-limited"
  | "network";

export function mediaErrorFromStatus(status: number): FutureMediaError | null {
  if (status === 413) return "payload-too-large";
  if (status === 415) return "unsupported-media";
  if (status === 422) return "invalid";
  if (status === 429) return "rate-limited";
  return null;
}

export function mediaErrorMessage(error: FutureMediaError): string {
  if (error === "payload-too-large") return "Le fichier dépasse la taille maximale.";
  if (error === "unsupported-media") return "Le format du fichier n’est pas accepté.";
  if (error === "invalid") return "La demande média est invalide.";
  if (error === "rate-limited") return "Les téléversements sont temporairement limités.";
  return "Impossible de joindre le service média.";
}
