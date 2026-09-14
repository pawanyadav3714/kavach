/**
 * KAVACH - Incident Report PDF Generator
 * Creates an official Subterranean Rescue Mission Incident Assessment Report using jsPDF.
 */
import { jsPDF } from 'jspdf';

export function initPdfGenerator() {
  const btnGenPdf = document.getElementById('btnGenPdf');
  const modal = document.getElementById('pdfReportModal');
  const btnClose = document.getElementById('btnClosePdfModal');
  const btnDownload = document.getElementById('btnDownloadPdf');
  const btnPrint = document.getElementById('btnPrintReport');

  // Open Modal
  if (btnGenPdf && modal) {
    btnGenPdf.addEventListener('click', () => {
      modal.classList.remove('hidden');
    });
  }

  // Close Modal
  if (btnClose && modal) {
    btnClose.addEventListener('click', () => {
      modal.classList.add('hidden');
    });
  }

  // Close modal when clicking backdrop
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.add('hidden');
      }
    });
  }

  // Print Preview
  if (btnPrint) {
    btnPrint.addEventListener('click', () => {
      window.print();
    });
  }

  // Generate & Download PDF
  if (btnDownload) {
    btnDownload.addEventListener('click', () => {
      generateOfficialPdf();
    });
  }
}

function generateOfficialPdf() {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  
  // Background Header
  doc.setFillColor(11, 19, 32);
  doc.rect(0, 0, pageWidth, 42, 'F');

  // Logo & Title
  doc.setTextColor(0, 255, 157);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('KAVACH', 14, 18);

  doc.setTextColor(0, 229, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('AI-POWERED SUBTERRANEAN MINE RESCUE COMMAND CENTER', 14, 25);

  doc.setTextColor(180, 200, 220);
  doc.setFontSize(8);
  doc.text('SMART INDIA HACKATHON 2026 | LOCATE • ASSESS • SAVE', 14, 31);

  // Meta Box (Right aligned)
  doc.setTextColor(200, 215, 230);
  doc.setFontSize(8);
  doc.text('INCIDENT ID: KAV-2026-0913-004', pageWidth - 14, 16, { align: 'right' });
  doc.text('TIMESTAMP: 13-SEP-2026 14:32:17 UTC+05:30', pageWidth - 14, 22, { align: 'right' });
  
  doc.setTextColor(255, 42, 85);
  doc.setFont('helvetica', 'bold');
  doc.text('ALERT STATUS: LEVEL 1 CRITICAL LEL HAZARD', pageWidth - 14, 28, { align: 'right' });

  // Body Sections
  let yPos = 52;

  // 1. Mission Parameters
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('1. Mission Critical Overview', 14, yPos);
  yPos += 4;

  doc.setDrawColor(0, 229, 255);
  doc.setLineWidth(0.5);
  doc.line(14, yPos, pageWidth - 14, yPos);
  yPos += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(40, 50, 70);

  const missionData = [
    ['Subterranean Sector:', 'Level -3 (Depth: -312 meters)', 'Surface Coordinates:', '23.4567° N, 85.1234° E'],
    ['Autonomous Rover:', 'KAVACH-ROVER-04 (Online)', 'Battery & Return:', '78% (Safe Return: 400m)'],
    ['LSTM Hazard Model:', 'CH4 Surge Approaching 5% LEL', 'Countdown to Critical:', '14 Minutes to Explosive LEL']
  ];

  missionData.forEach(row => {
    doc.setFont('helvetica', 'bold');
    doc.text(row[0], 16, yPos);
    doc.setFont('helvetica', 'normal');
    doc.text(row[1], 55, yPos);

    doc.setFont('helvetica', 'bold');
    doc.text(row[2], 115, yPos);
    doc.setFont('helvetica', 'normal');
    doc.text(row[3], 155, yPos);
    yPos += 6;
  });

  yPos += 6;

  // 2. AI Vision & Miner Detection
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('2. YOLOv8 AI Vision Detection & Victim Assessment', 14, yPos);
  yPos += 4;
  doc.line(14, yPos, pageWidth - 14, yPos);
  yPos += 8;

  // Table header
  doc.setFillColor(240, 245, 250);
  doc.rect(14, yPos - 4, pageWidth - 28, 8, 'F');
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('Classification', 18, yPos + 1);
  doc.text('Model Confidence', 58, yPos + 1);
  doc.text('Distance', 98, yPos + 1);
  doc.text('Tunnel Section', 128, yPos + 1);
  doc.text('Status', 165, yPos + 1);
  yPos += 9;

  // Table row
  doc.setFont('helvetica', 'normal');
  doc.text('Miner #1', 18, yPos);
  doc.text('93.4% (YOLOv8)', 58, yPos);
  doc.text('42.6 meters', 98, yPos);
  doc.text('T-Section B, Gal. 4', 128, yPos);
  doc.setTextColor(220, 38, 38);
  doc.setFont('helvetica', 'bold');
  doc.text('Trapped (Conscious)', 165, yPos);
  yPos += 12;

  // 3. Atmospheric Sensor Telemetry
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text('3. Subterranean Atmospheric Gas Concentrations', 14, yPos);
  yPos += 4;
  doc.line(14, yPos, pageWidth - 14, yPos);
  yPos += 8;

  const gasTable = [
    ['Methane (CH4)', '3.52 %', '1.00 % max', 'CRITICAL HAZARD - 70% of 5% LEL'],
    ['Oxygen (O2)', '19.2 %', '19.5 % min', 'BREATHABLE SAFE ZONE CORRIDOR'],
    ['Carbon Monoxide (CO)', '42 ppm', '25 ppm max', 'ELEVATED TOXICITY - Monitor Mask Filters'],
    ['Hydrogen Sulfide (H2S)', '4.1 ppm', '10.0 ppm max', 'NOMINAL']
  ];

  doc.setFillColor(240, 245, 250);
  doc.rect(14, yPos - 4, pageWidth - 28, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text('Gas Specie', 18, yPos + 1);
  doc.text('Measured Value', 62, yPos + 1);
  doc.text('Threshold Limit', 105, yPos + 1);
  doc.text('Risk Assessment', 145, yPos + 1);
  yPos += 9;

  gasTable.forEach(row => {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(40, 50, 70);
    doc.text(row[0], 18, yPos);
    doc.text(row[1], 62, yPos);
    doc.text(row[2], 105, yPos);

    if (row[0].includes('CH4')) {
      doc.setTextColor(220, 38, 38);
      doc.setFont('helvetica', 'bold');
    } else if (row[0].includes('O2')) {
      doc.setTextColor(16, 185, 129);
      doc.setFont('helvetica', 'bold');
    } else {
      doc.setTextColor(60, 70, 90);
    }
    doc.text(row[3], 145, yPos);
    yPos += 7;
  });

  yPos += 8;

  // 4. Safe Return Corridor & SOS Node
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('4. Evacuation Route & RF Mesh Node Relay', 14, yPos);
  yPos += 4;
  doc.line(14, yPos, pageWidth - 14, yPos);
  yPos += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(40, 50, 70);
  doc.text(
    'A designated Breathable Safe Zone corridor has been marked from the Main Shaft (0m) along Galleries A & B.\n' +
    'Dropped SOS Relay Node #1 at grid reference (525m, 175m) is actively repeating telemetry with -62 dBm signal.\n' +
    'Rescue Teams 1 (2.8 km away) and 2 (5.4 km away) have received direct target coordinates for emergency extraction.',
    14, yPos
  );

  // Footer Signature Line
  doc.setDrawColor(200, 210, 220);
  doc.line(14, 270, pageWidth - 14, 270);
  doc.setFontSize(7.5);
  doc.setTextColor(100, 115, 130);
  doc.text('Certified by KAVACH Autonomous Command System | Smart India Hackathon 2026', 14, 275);
  doc.text('CONFIDENTIAL - SUBTERRANEAN RESCUE PROTOCOL', pageWidth - 14, 275, { align: 'right' });

  // Download trigger
  doc.save('KAVACH_Subterranean_Rescue_Incident_Report.pdf');
}
