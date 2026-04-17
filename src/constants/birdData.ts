import { NomenclatureFamily } from '../types/common';

export interface SpeciesEntry {
  code: string;
  name: string;
  family: NomenclatureFamily;
  defaultBitolaMm: number;
}

export interface FobClubEntry {
  code: string;
  name: string;
  uf: string;
}

export interface RingColor {
  key: string;
  label: string;
  hex: string;
}

// Canários de Cor — códigos CC. Lista inicial com os grupos mais comuns.
// Expandir conforme catálogo oficial FOB/COM de mutações.
export const CC_CODES: readonly SpeciesEntry[] = [
  { code: 'CC001', name: 'Amarelo Intenso', family: 'CC', defaultBitolaMm: 3.0 },
  { code: 'CC002', name: 'Amarelo Nevado', family: 'CC', defaultBitolaMm: 3.0 },
  { code: 'CC003', name: 'Amarelo Mosaico Macho', family: 'CC', defaultBitolaMm: 3.0 },
  { code: 'CC004', name: 'Amarelo Mosaico Fêmea', family: 'CC', defaultBitolaMm: 3.0 },
  { code: 'CC005', name: 'Vermelho Intenso', family: 'CC', defaultBitolaMm: 3.0 },
  { code: 'CC006', name: 'Vermelho Nevado', family: 'CC', defaultBitolaMm: 3.0 },
  { code: 'CC007', name: 'Branco Recessivo', family: 'CC', defaultBitolaMm: 3.0 },
  { code: 'CC008', name: 'Branco Dominante', family: 'CC', defaultBitolaMm: 3.0 },
] as const;

// Canários de Porte — códigos CP. Bitolas variam por raça conforme FOB.
export const CP_CODES: readonly SpeciesEntry[] = [
  { code: 'CP3623', name: 'Raça Espanhola', family: 'CP', defaultBitolaMm: 2.5 },
  { code: 'CP3624', name: 'Fife Fancy', family: 'CP', defaultBitolaMm: 2.9 },
  { code: 'CP3625', name: 'Border', family: 'CP', defaultBitolaMm: 3.0 },
  { code: 'CP3626', name: 'Gloster', family: 'CP', defaultBitolaMm: 3.0 },
  { code: 'CP3627', name: 'Norwich', family: 'CP', defaultBitolaMm: 3.2 },
  { code: 'CP3628', name: 'Yorkshire', family: 'CP', defaultBitolaMm: 3.2 },
  { code: 'CP3629', name: 'Frisado Parisiense', family: 'CP', defaultBitolaMm: 3.4 },
  { code: 'CP3630', name: 'Gigante Italiano', family: 'CP', defaultBitolaMm: 3.4 },
  { code: 'CP3631', name: 'Lizard', family: 'CP', defaultBitolaMm: 3.0 },
  { code: 'CP3632', name: 'Crested', family: 'CP', defaultBitolaMm: 3.0 },
] as const;

// Exóticos — lista inicial representativa. Expandir conforme CITES/IBAMA.
export const EXOTIC_CODES: readonly SpeciesEntry[] = [
  { code: 'EX0001', name: 'Diamante de Gould', family: 'EXOTIC', defaultBitolaMm: 2.5 },
  { code: 'EX0002', name: 'Diamante Mandarim', family: 'EXOTIC', defaultBitolaMm: 2.5 },
  { code: 'EX0003', name: 'Bicudo Pintassilgo', family: 'EXOTIC', defaultBitolaMm: 2.5 },
  { code: 'EX0004', name: 'Pintassilgo Europeu', family: 'EXOTIC', defaultBitolaMm: 2.5 },
  { code: 'EX0005', name: 'Canário Belga Malinois', family: 'EXOTIC', defaultBitolaMm: 3.0 },
  { code: 'EX0006', name: 'Harzer Roller', family: 'EXOTIC', defaultBitolaMm: 3.0 },
] as const;

export const SPECIES_NOMENCLATURE: readonly SpeciesEntry[] = [
  ...CC_CODES,
  ...CP_CODES,
  ...EXOTIC_CODES,
];

export function lookupSpecies(code: string): SpeciesEntry | undefined {
  return SPECIES_NOMENCLATURE.find((s) => s.code === code);
}

// Mapa direto código → bitola. Usado pelo wizard para auto-preencher a bitola
// ao escolher a espécie, impedindo erro de digitação do criador.
export const BITOLA_BY_SPECIES: Readonly<Record<string, number>> =
  SPECIES_NOMENCLATURE.reduce<Record<string, number>>((acc, s) => {
    acc[s.code] = s.defaultBitolaMm;
    return acc;
  }, {});

// Clubes filiados à FOB. Lista NÃO exaustiva — expandir conforme cadastro oficial.
export const FOB_CLUB_CODES: readonly FobClubEntry[] = [
  { code: 'CCP', name: 'Clube de Canaricultura de Pernambuco', uf: 'PE' },
  { code: 'CCSP', name: 'Clube de Canaricultura de São Paulo', uf: 'SP' },
  { code: 'CCRJ', name: 'Clube de Canaricultura do Rio de Janeiro', uf: 'RJ' },
  { code: 'CCMG', name: 'Clube de Canaricultura de Minas Gerais', uf: 'MG' },
  { code: 'CCRS', name: 'Clube de Canaricultura do Rio Grande do Sul', uf: 'RS' },
] as const;

export function lookupClub(code: string): FobClubEntry | undefined {
  return FOB_CLUB_CODES.find((c) => c.code === code);
}

// TODO: validar com tabela oficial FOB antes de produção.
// Ciclo COM/FOB genérico — rotaciona anualmente. Ordem e ano-base devem ser
// confirmados pelo manual vigente da federação.
export const RING_COLOR_CYCLE: readonly RingColor[] = [
  { key: 'AZUL', label: 'Azul', hex: '#1F6FEB' },
  { key: 'VERMELHO', label: 'Vermelho', hex: '#D93A3A' },
  { key: 'PRETO', label: 'Preto', hex: '#111111' },
  { key: 'VERDE', label: 'Verde', hex: '#2EA043' },
  { key: 'VIOLETA', label: 'Violeta', hex: '#7D3FB0' },
  { key: 'MARROM', label: 'Marrom', hex: '#8B5A2B' },
] as const;

// Ano-base de referência do ciclo. Ajustar conforme tabela oficial FOB.
export const RING_COLOR_CYCLE_BASE_YEAR = 2020;

export function getRingColorByYear(year: number): RingColor {
  const offset =
    ((year - RING_COLOR_CYCLE_BASE_YEAR) % RING_COLOR_CYCLE.length +
      RING_COLOR_CYCLE.length) %
    RING_COLOR_CYCLE.length;
  return RING_COLOR_CYCLE[offset];
}

export const RING_COLORS = RING_COLOR_CYCLE;

// Federação padrão no Brasil. Extensível se o app for internacionalizado.
export const FEDERATIONS = [
  { sigla: 'FOB', name: 'Federação Ornitológica do Brasil' },
] as const;
