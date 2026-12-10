export interface Version { id: string; code: string; name: string; lang: 'pt' | 'en' }
export const VERSIONS: Version[] = [
  { id: 'acf', code: 'ACF', name: 'Almeida Corrigida Fiel', lang: 'pt' },
  { id: 'ara', code: 'AA', name: 'Almeida Atualizada', lang: 'pt' },
  { id: 'kjv', code: 'KJV', name: 'King James Version', lang: 'en' },
  { id: 'web', code: 'WEB', name: 'World English Bible', lang: 'en' },
  { id: 'asv', code: 'ASV', name: 'American Standard Version', lang: 'en' },
];
export const versionById = (id: string) => VERSIONS.find((v) => v.id === id) ?? VERSIONS[0];
