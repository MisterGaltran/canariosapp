/**
 * Stub para integração futura com Gemini/GPT-4o que processa PDFs/Imagens do
 * IBAMA e auto-preenche o formulário de cadastro.
 *
 * A implementação real fará upload do arquivo para um endpoint serverless
 * (Cloud Function) que chama o modelo, recebe JSON estruturado e devolve um
 * ExtractedBirdData pronto para alimentar o WizardContext.
 */

import { NomenclatureFamily, Sex } from '../types/common';

export interface ExtractedBirdData {
  federationSigla?: string;
  clubCode?: string;
  breederNumber?: string;
  sequential?: string;
  year?: number;
  speciesCode?: string;
  nomenclatureFamily?: NomenclatureFamily;
  bitolaMm?: number;
  birthDate?: string;
  sex?: Sex;
  notes?: string;
  confidence?: number; // 0..1 — quão confiante o modelo está no parse
}

export interface ProcessDocumentOpts {
  // file:// URI de uma foto ou PDF selecionado pelo usuário.
  uri: string;
  // Tipo MIME do arquivo (opcional — pode ser inferido).
  mimeType?: string;
}

export interface AiServiceConfig {
  // URL do endpoint serverless. Preenchido quando o backend existir.
  endpointUrl?: string;
}

// Configuração atual: sem endpoint. Pronto para ser injetado quando subirmos a
// Cloud Function.
const config: AiServiceConfig = {
  endpointUrl: undefined,
};

export function isAiAvailable(): boolean {
  return Boolean(config.endpointUrl);
}

export function configureAiService(next: Partial<AiServiceConfig>): void {
  Object.assign(config, next);
}

/**
 * Envia o documento e devolve os campos extraídos. Lança se o serviço ainda
 * não está habilitado — a UI deve checar isAiAvailable() antes de oferecer a
 * ação.
 */
export async function extractBirdDataFromDocument(
  opts: ProcessDocumentOpts,
): Promise<ExtractedBirdData> {
  if (!config.endpointUrl) {
    throw new Error('Serviço de IA ainda não habilitado.');
  }

  const form = new FormData();
  // @ts-ignore — FormData em RN aceita esse formato para arquivos
  form.append('file', {
    uri: opts.uri,
    name: 'document',
    type: opts.mimeType ?? 'application/octet-stream',
  });

  const resp = await fetch(config.endpointUrl, {
    method: 'POST',
    body: form,
  });

  if (!resp.ok) {
    throw new Error(`Falha no processamento (status ${resp.status}).`);
  }

  return (await resp.json()) as ExtractedBirdData;
}
