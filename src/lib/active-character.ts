// Personagem ativo: escolhido pelo usuário e guardado num cookie (por navegador).
export const ACTIVE_CHARACTER_COOKIE = "ll_active_character";

/** O personagem do cookie, se ainda é do usuário; senão o primeiro cadastrado; senão null. */
export function pickActiveCharacter<T extends { id: string }>(characters: T[], cookieId: string | null | undefined): T | null {
  return (cookieId ? characters.find((c) => c.id === cookieId) : undefined) ?? characters[0] ?? null;
}
