// Rotas que exigem login (usado pelo proxy e pelo popup de login). O Guia e as páginas legais continuam públicos.
// As áreas de admin ficam de fora de propósito: quem não é o dono recebe 404 (sem revelar que existem).
const PROTECTED = ["/dashboard", "/importar", "/evolucao", "/personagens", "/onboarding", "/conta", "/sessoes"];

export function requiresLogin(path: string): boolean {
  return (
    PROTECTED.some((p) => path === p || path.startsWith(`${p}/`)) ||
    path === "/rotas/nova" ||
    /^\/rotas\/[^/]+\/editar$/.test(path)
  );
}
