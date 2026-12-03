// Apoio ao projeto: tudo configurável aqui (sem dependências de servidor).
export const SUPPORT = {
  /** Personagem que recebe Rubini Coins (nome completo, exatamente como no jogo). */
  character: "Aberama On Lunarian",
  /** Página do Livepix (ex.: "https://livepix.gg/aberama"). Enquanto null, a opção Pix aparece como "em breve". */
  livepixUrl: "https://livepix.gg/aberama" as string | null,
  /** Usuário do Discord para contato. Enquanto null, o contato mostra só o personagem. */
  discordUser: "aberamahgold" as string | null,
};

export const SUPPORT_METHOD_LABEL = { coins: "Rubini Coins", pix: "Pix" } as const;
export type SupportMethod = keyof typeof SUPPORT_METHOD_LABEL;
