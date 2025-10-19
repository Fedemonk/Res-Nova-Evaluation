import PDFDocument from 'pdfkit';
import { Perizia } from '@shared/schema';

export function generatePeriziaPDF(perizia: Perizia): typeof PDFDocument {
  const doc = new PDFDocument({ 
    size: 'A4', 
    margins: { top: 50, bottom: 50, left: 50, right: 50 }
  });

  // Header - RESNOVA branding
  doc.fontSize(24).fillColor('#1a2b4a').text('RESNOVA', { align: 'center' });
  doc.fontSize(12).fillColor('#666').text('Perizia Tecnica', { align: 'center' });
  doc.moveDown(2);

  // Informazioni Generali
  doc.fontSize(16).fillColor('#1a2b4a').text('INFORMAZIONI GENERALI', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(10).fillColor('#000');
  addKeyValue(doc, 'Contratto:', perizia.contratto);
  addKeyValue(doc, 'Società:', perizia.societa);
  addKeyValue(doc, 'Richiedente:', perizia.richiedente);
  addKeyValue(doc, 'Data Richiesta:', safeLocaleDate(perizia.dataRichiesta));
  addKeyValue(doc, 'Tipo Perizia:', perizia.tipo.toUpperCase());
  addKeyValue(doc, 'Categoria:', perizia.categoria === 'new_business' ? 'New Business' : 'Remarketing');
  addKeyValue(doc, 'Status:', perizia.status.replace('_', ' ').toUpperCase());
  if (perizia.importo) {
    addKeyValue(doc, 'Importo:', `€ ${perizia.importo}`);
  }
  doc.moveDown(1.5);

  // Descrizione
  if (perizia.descrizione || perizia.marca || perizia.modello) {
    doc.fontSize(16).fillColor('#1a2b4a').text('DESCRIZIONE', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#000');
    if (perizia.descrizione) addKeyValue(doc, 'Descrizione:', perizia.descrizione);
    if (perizia.marca) addKeyValue(doc, 'Marca:', perizia.marca);
    if (perizia.modello) addKeyValue(doc, 'Modello:', perizia.modello);
    if (perizia.matricola) addKeyValue(doc, 'Matricola:', perizia.matricola);
    if (perizia.annoCostruzione) addKeyValue(doc, 'Anno Costruzione:', perizia.annoCostruzione.toString());
    if (perizia.statoNuovoUsato) addKeyValue(doc, 'Stato:', perizia.statoNuovoUsato === 'N' ? 'Nuovo' : 'Usato');
    doc.moveDown(1.5);
  }

  // Sintesi
  if (perizia.tipologia || perizia.difficoltaAsporto || perizia.ricezione_mercato || perizia.ddcRegolare) {
    doc.fontSize(16).fillColor('#1a2b4a').text('SINTESI', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#000');
    if (perizia.tipologia) addKeyValue(doc, 'Tipologia:', perizia.tipologia);
    if (perizia.difficoltaAsporto) addKeyValue(doc, 'Difficoltà Asporto:', perizia.difficoltaAsporto);
    if (perizia.ricezione_mercato) addKeyValue(doc, 'Ricezione Mercato:', perizia.ricezione_mercato);
    if (perizia.ddcRegolare) addKeyValue(doc, 'DDC Regolare:', perizia.ddcRegolare);
    doc.moveDown(1.5);
  }

  // Descrizioni Dettagliate
  if (perizia.descrizioneCespite || perizia.noteRicollocamento || perizia.noteAdempimenti || perizia.noteAttenzionare) {
    doc.fontSize(16).fillColor('#1a2b4a').text('DESCRIZIONI DETTAGLIATE', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#000');
    if (perizia.descrizioneCespite) {
      doc.text('Descrizione Cespite:', { continued: false, width: 500 });
      doc.fontSize(9).fillColor('#333').text(perizia.descrizioneCespite, { width: 500 });
      doc.fontSize(10).fillColor('#000').moveDown(0.5);
    }
    if (perizia.noteRicollocamento) {
      doc.text('Note Ricollocamento:', { continued: false });
      doc.fontSize(9).fillColor('#333').text(perizia.noteRicollocamento, { width: 500 });
      doc.fontSize(10).fillColor('#000').moveDown(0.5);
    }
    if (perizia.noteAdempimenti) {
      doc.text('Note Adempimenti:', { continued: false });
      doc.fontSize(9).fillColor('#333').text(perizia.noteAdempimenti, { width: 500 });
      doc.fontSize(10).fillColor('#000').moveDown(0.5);
    }
    if (perizia.noteAttenzionare) {
      doc.text('Note da Attenzionare:', { continued: false });
      doc.fontSize(9).fillColor('#333').text(perizia.noteAttenzionare, { width: 500 });
      doc.fontSize(10).fillColor('#000').moveDown(0.5);
    }
    doc.moveDown(1);
  }

  // Valutazioni
  if (perizia.valoreCongruo || perizia.prezzoCongruo || perizia.valoreCommerciante || perizia.valoreUtilizzatore || perizia.classificazione || perizia.impattoAmbientale) {
    doc.fontSize(16).fillColor('#1a2b4a').text('VALUTAZIONI', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#000');
    if (perizia.valoreCongruo) addKeyValue(doc, 'Valore Congruo:', perizia.valoreCongruo);
    if (perizia.prezzoCongruo) addKeyValue(doc, 'Prezzo Congruo:', `€ ${perizia.prezzoCongruo}`);
    if (perizia.valoreCommerciante) addKeyValue(doc, 'Valore Commerciante:', `€ ${perizia.valoreCommerciante}`);
    if (perizia.valoreUtilizzatore) addKeyValue(doc, 'Valore Utilizzatore:', `€ ${perizia.valoreUtilizzatore}`);
    if (perizia.classificazione) addKeyValue(doc, 'Score operazione:', `${perizia.classificazione}/10`);
    if (perizia.impattoAmbientale) addKeyValue(doc, 'Impatto Ambientale:', perizia.impattoAmbientale);
    doc.moveDown(1.5);
  }

  // Tabelle Deprezzamento
  if (perizia.depreciazioneUtilizzatore || perizia.depreciazioneCommerciante) {
    doc.addPage();
    doc.fontSize(16).fillColor('#1a2b4a').text('TABELLE DEPREZZAMENTO', { underline: true });
    doc.moveDown(1);

    if (perizia.depreciazioneUtilizzatore) {
      doc.fontSize(12).fillColor('#1a2b4a').text('Valore di vendita a utilizzatore finale');
      doc.moveDown(0.5);
      renderDepreciationTable(doc, perizia.depreciazioneUtilizzatore);
      doc.moveDown(1.5);
    }

    if (perizia.depreciazioneCommerciante) {
      doc.fontSize(12).fillColor('#1a2b4a').text('Valore di vendita a commercianti');
      doc.moveDown(0.5);
      renderDepreciationTable(doc, perizia.depreciazioneCommerciante);
      doc.moveDown(1.5);
    }
  }

  // Dati Sopralluogo (solo FULL)
  if (perizia.tipo === 'full' && (perizia.dataSopralluogo || perizia.societaSopralluogo || perizia.descrizioneSopralluogo)) {
    doc.fontSize(16).fillColor('#1a2b4a').text('DATI SOPRALLUOGO', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#000');
    if (perizia.dataSopralluogo) addKeyValue(doc, 'Data Sopralluogo:', safeLocaleDate(perizia.dataSopralluogo));
    if (perizia.societaSopralluogo) addKeyValue(doc, 'Società:', perizia.societaSopralluogo);
    if (perizia.indirizzoSopralluogo) addKeyValue(doc, 'Indirizzo:', perizia.indirizzoSopralluogo);
    if (perizia.referenteSopralluogo) addKeyValue(doc, 'Referente:', perizia.referenteSopralluogo);
    if (perizia.descrizioneSopralluogo) {
      doc.text('Descrizione Sopralluogo:', { continued: false });
      doc.fontSize(9).fillColor('#333').text(perizia.descrizioneSopralluogo, { width: 500 });
    }
    doc.moveDown(1);
  }

  // Footer
  doc.fontSize(8).fillColor('#999').text(
    `Generato il ${new Date().toLocaleDateString('it-IT')} - RESNOVA Platform`,
    50,
    doc.page.height - 50,
    { align: 'center' }
  );

  return doc;
}

// Helper: format a date value safely for 'it-IT' locale
function safeLocaleDate(value: unknown): string {
  if (!value) return 'N/A';
  const d = new Date(value as any);
  return isNaN(d.getTime()) ? 'N/A' : d.toLocaleDateString('it-IT');
}

function addKeyValue(doc: typeof PDFDocument, key: string, value: string | number) {
  doc.fontSize(10).fillColor('#666').text(key, { continued: true });
  doc.fontSize(10).fillColor('#000').text(` ${value}`);
}

function renderDepreciationTable(doc: typeof PDFDocument, data: any) {
  const tableData = typeof data === 'string' ? JSON.parse(data) : data;
  
  const startX = 50;
  const startY = doc.y;
  const cellWidth = 100;
  const cellHeight = 25;

  // Header
  doc.fontSize(9).fillColor('#1a2b4a');
  ['Anno 1', 'Anno 2', 'Anno 3', 'Anno 4', 'Anno 5'].forEach((header, i) => {
    doc.rect(startX + i * cellWidth, startY, cellWidth, cellHeight).stroke();
    doc.text(header, startX + i * cellWidth + 5, startY + 8, { width: cellWidth - 10, align: 'center' });
  });

  // Values
  doc.fontSize(10).fillColor('#000');
  const values = [tableData.anno1 || '-', tableData.anno2 || '-', tableData.anno3 || '-', tableData.anno4 || '-', tableData.anno5 || '-'];
  values.forEach((value, i) => {
    doc.rect(startX + i * cellWidth, startY + cellHeight, cellWidth, cellHeight).stroke();
    doc.text(`${value}%`, startX + i * cellWidth + 5, startY + cellHeight + 8, { width: cellWidth - 10, align: 'center' });
  });

  doc.moveDown(3);
}
