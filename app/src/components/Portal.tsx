import React, { useEffect, useLayoutEffect, useState } from 'react';

let put: ((n: React.ReactNode) => void) | null = null;

/** Lugar, na raiz do app, por cima de tudo (inclusive das abas de baixo). */
export function PortalHost() {
  const [node, setNode] = useState<React.ReactNode>(null);
  useLayoutEffect(() => { put = setNode; return () => { put = null; }; }, []);
  return <>{node}</>;
}

/** Desenha os filhos no PortalHost. Só um por vez (o painel de seleção da leitura). */
export function Portal({ children }: { children: React.ReactNode }) {
  useLayoutEffect(() => { put?.(children); });
  useEffect(() => () => put?.(null), []);
  return null;
}
