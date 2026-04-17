import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Bird } from '../types/bird';
import { ID } from '../types/common';
import { formatBR } from '../utils/dates';
import { calculateGeneticKnowledge } from '../utils/genetics';
import { lookupSpecies, lookupClub } from '../constants/birdData';
import { SEX_LABELS } from '../types/common';
import { buildBirdDeepLink } from '../components/BirdQRCode';

// QR em PDF via API pública (sem deps nativas no HTML). Resolve o conflito de
// precisar renderizar QR dentro de um HTML estático enviado ao expo-print.
function qrImgTag(data: string, size = 180): string {
  const encoded = encodeURIComponent(data);
  const url = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encoded}`;
  return `<img src="${url}" width="${size}" height="${size}" alt="QR Code" />`;
}

function ringLabel(bird: Bird): string {
  const r = bird.ringData;
  return `${r.federationSigla} ${r.clubCode}-${r.sequential}/${r.year}`;
}

function baseCSS(): string {
  return `
    <style>
      @page { size: A4; margin: 16mm; }
      body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #222; }
      h1 { font-size: 28px; margin: 0 0 4px; color: #8C6A02; }
      h2 { font-size: 18px; margin: 20px 0 8px; color: #5B8C3E; border-bottom: 1px solid #eee; padding-bottom: 4px; }
      .ring { font-size: 22px; font-weight: 700; color: #111; margin-top: 8px; }
      table { width: 100%; border-collapse: collapse; margin-top: 8px; }
      td { padding: 6px 0; border-bottom: 1px dashed #eee; font-size: 13px; }
      td.label { color: #666; width: 40%; }
      td.value { font-weight: 600; }
      .qr { text-align: center; margin: 16px 0; }
      .tree { margin-top: 12px; }
      .tree-level { display: flex; gap: 6px; justify-content: center; margin-bottom: 8px; }
      .tree-node { flex: 1; min-height: 40px; padding: 6px; border: 1px solid #D9A404; border-radius: 6px;
                    background: #FFE8A3; text-align: center; font-size: 11px; font-weight: 600; }
      .tree-node.empty { background: #F5EEDC; border-color: #D9D2BE; color: #999; }
      .footer { margin-top: 32px; font-size: 11px; color: #888; text-align: center; }
      .plate { border: 3px solid #D9A404; border-radius: 12px; padding: 20px;
               page-break-after: always; }
      .plate-row { display: flex; align-items: center; gap: 20px; }
      .plate-info { flex: 1; }
      .plate-qr { flex: 0; }
    </style>
  `;
}

/**
 * Placa de gaiola — card grande com identificação da ave + QR para abrir a ficha no app.
 */
export function buildCagePlateHTML(bird: Bird): string {
  const species = lookupSpecies(bird.speciesCode);
  return `
    <!doctype html>
    <html><head><meta charset="utf-8">${baseCSS()}</head>
    <body>
      <div class="plate">
        <div class="plate-row">
          <div class="plate-info">
            <h1>${species?.name ?? bird.speciesCode}</h1>
            <div class="ring">${ringLabel(bird)}</div>
            <table>
              <tr><td class="label">Sexo</td><td class="value">${SEX_LABELS[bird.sex]}</td></tr>
              <tr><td class="label">Nascimento</td><td class="value">${formatBR(bird.birthDate)}</td></tr>
              <tr><td class="label">Bitola</td><td class="value">${bird.ringData.bitolaMm.toFixed(1)} mm</td></tr>
              <tr><td class="label">Cor da anilha</td><td class="value">${bird.ringData.color || '—'}</td></tr>
            </table>
          </div>
          <div class="plate-qr">
            ${qrImgTag(buildBirdDeepLink(bird.id), 160)}
            <div style="text-align:center;font-size:10px;color:#666;margin-top:4px;">Abrir no app</div>
          </div>
        </div>
      </div>
    </body></html>
  `;
}

/**
 * Certificado de origem (pedigree) — ficha completa com árvore de 3 gerações em HTML.
 */
export function buildPedigreeHTML(bird: Bird, birdsById: Map<ID, Bird>): string {
  const species = lookupSpecies(bird.speciesCode);
  const club = lookupClub(bird.ringData.clubCode);
  const knowledge = calculateGeneticKnowledge(bird.id, birdsById);

  // Monta árvore 3 gerações (pais, avós, bisavós).
  function nodeLabel(id: string | null): string {
    if (!id) return '<div class="tree-node empty">?</div>';
    const b = birdsById.get(id);
    if (!b) return '<div class="tree-node empty">?</div>';
    return `<div class="tree-node">${ringLabel(b)}</div>`;
  }

  function ancestorIds(id: string | null): [string | null, string | null] {
    if (!id) return [null, null];
    const b = birdsById.get(id);
    return [b?.fatherId ?? null, b?.motherId ?? null];
  }

  const [fId, mId] = [bird.fatherId, bird.motherId];
  const [ffId, fmId] = ancestorIds(fId);
  const [mfId, mmId] = ancestorIds(mId);
  const gen3 = [
    ...ancestorIds(ffId),
    ...ancestorIds(fmId),
    ...ancestorIds(mfId),
    ...ancestorIds(mmId),
  ];

  return `
    <!doctype html>
    <html><head><meta charset="utf-8">${baseCSS()}</head>
    <body>
      <h1>Certificado de Origem</h1>
      <div class="ring">${ringLabel(bird)}</div>

      <div class="qr">
        ${qrImgTag(buildBirdDeepLink(bird.id), 140)}
      </div>

      <h2>Identificação</h2>
      <table>
        <tr><td class="label">Espécie/Raça</td><td class="value">${species?.code ?? ''} — ${species?.name ?? bird.speciesCode}</td></tr>
        <tr><td class="label">Família</td><td class="value">${bird.nomenclatureFamily}</td></tr>
        <tr><td class="label">Sexo</td><td class="value">${SEX_LABELS[bird.sex]}</td></tr>
        <tr><td class="label">Nascimento</td><td class="value">${formatBR(bird.birthDate)}</td></tr>
      </table>

      <h2>Anilha</h2>
      <table>
        <tr><td class="label">Federação</td><td class="value">${bird.ringData.federationSigla}</td></tr>
        <tr><td class="label">Clube</td><td class="value">${club ? `${club.code} — ${club.name}` : bird.ringData.clubCode}</td></tr>
        <tr><td class="label">Nº do criador</td><td class="value">${bird.ringData.breederNumber}</td></tr>
        <tr><td class="label">Nº sequencial</td><td class="value">${bird.ringData.sequential}</td></tr>
        <tr><td class="label">Ano</td><td class="value">${bird.ringData.year}</td></tr>
        <tr><td class="label">Bitola</td><td class="value">${bird.ringData.bitolaMm.toFixed(1)} mm</td></tr>
        <tr><td class="label">Cor</td><td class="value">${bird.ringData.color || '—'}</td></tr>
      </table>

      <h2>Genealogia (3 gerações)</h2>
      <div style="margin:4px 0 12px;font-size:13px;">
        Conhecimento genético: <strong>${knowledge.toFixed(2)}%</strong>
      </div>
      <div class="tree">
        <div class="tree-level">${nodeLabel(bird.id)}</div>
        <div class="tree-level">${nodeLabel(fId)}${nodeLabel(mId)}</div>
        <div class="tree-level">${nodeLabel(ffId)}${nodeLabel(fmId)}${nodeLabel(mfId)}${nodeLabel(mmId)}</div>
        <div class="tree-level">${gen3.map(nodeLabel).join('')}</div>
      </div>

      <div class="footer">
        Documento gerado em ${formatBR(new Date().toISOString().slice(0, 10))} • Canários App
      </div>
    </body></html>
  `;
}

async function printAndShare(html: string, filename: string): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: filename,
      UTI: 'com.adobe.pdf',
    });
  }
}

export async function exportCagePlate(bird: Bird): Promise<void> {
  await printAndShare(buildCagePlateHTML(bird), `placa_${bird.ringData.sequential}.pdf`);
}

export async function exportPedigree(bird: Bird, birdsById: Map<ID, Bird>): Promise<void> {
  await printAndShare(
    buildPedigreeHTML(bird, birdsById),
    `pedigree_${bird.ringData.sequential}.pdf`,
  );
}
