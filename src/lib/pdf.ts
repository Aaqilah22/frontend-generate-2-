import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { DocumentRecord, STAGE_LABELS, STAGES } from "./types";

type StageKey = "cp" | "tp" | "atp" | "rpp";

const COVER_TITLES: Record<StageKey, string> = {
  cp: "ANALISIS CAPAIAN PEMBELAJARAN",
  tp: "ANALISIS TUJUAN PEMBELAJARAN",
  atp: "ANALISIS ALUR TUJUAN PEMBELAJARAN",
  rpp: "ANALISIS RENCANA PELAKSANAAN PEMBELAJARAN",
};

// Simpan logo di folder public dengan nama logo.png
// Path-nya menjadi: public/logo.png
const LOGO_PATH = "/logo.png";

function getStageKey(stage: string): StageKey {
  return stage as StageKey;
}

function getContentOrientation(stage: StageKey) {
  return "portrait";
}

function addCoverPage(pdf: jsPDF, doc: DocumentRecord, title: string) {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  // Background putih
  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, 0, pageWidth, pageHeight, "F");

  pdf.setTextColor(0, 0, 0);

  // Logo
  // Kalau logo tidak muncul, ubah LOGO_PATH menjadi base64.
  if (LOGO_PATH) {
    try {
      pdf.addImage(LOGO_PATH, "PNG", pageWidth / 2 - 22, 12, 44, 44);
    } catch (error) {
      console.warn("Logo gagal dimuat. Pastikan file ada di public/logo.png", error);
    }
  }

  pdf.setFont("times", "bold");
  pdf.setFontSize(12);

  pdf.text(
    "BADAN STANDAR KURIKULUM DAN ASESMEN PENDIDIKAN",
    pageWidth / 2,
    78,
    { align: "center" }
  );

  pdf.text(
    "KEMENTERIAN PENDIDIKAN KEBUDAYAAN RISET DAN TEKNOLOGI",
    pageWidth / 2,
    86,
    { align: "center" }
  );

  pdf.text(
    "PUSAT KURIKULUM DAN PEMBELAJARAN 2026/2027",
    pageWidth / 2,
    94,
    { align: "center" }
  );

  pdf.setFont("times", "bold");
  pdf.setFontSize(19);
  pdf.text(title, pageWidth / 2, 130, { align: "center" });

  pdf.setFont("times", "bold");
  pdf.setFontSize(15);
  pdf.text("SEKOLAH MENENGAH KEJURUAN", pageWidth / 2, 150, {
    align: "center",
  });

  pdf.setFont("times", "normal");
  pdf.setFontSize(12);

  const labelX = 32;
  const colonX = 88;
  const valueX = 96;
  let y = 170;

  const rows = [
    ["Bidang Keahlian", doc.bidangKeahlian || "-"],
    ["Program Keahlian", doc.programKeahlian || "-"],
    ["Mata Pelajaran", doc.mataPelajaran || "-"],
    ["Kelas/Semester", `${doc.kelas || "-"} / ${doc.semester || "-"}`],
    ["Penyusun", doc.penyusun || "-"],
  ];

  rows.forEach(([label, value]) => {
    pdf.text(label, labelX, y);
    pdf.text(":", colonX, y);
    pdf.text(value, valueX, y);
    y += 10;
  });
}

function addTableHeaderInfo(pdf: jsPDF, doc: DocumentRecord, labelTitle: string) {
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(15);
  pdf.text(labelTitle, 14, 20);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.text(`Kelas: ${doc.kelas}`, 14, 29);
  pdf.text(`Semester: ${doc.semester || "-"}`, 14, 36);
  pdf.text(`Mata Pelajaran: ${doc.mataPelajaran}`, 14, 43);
  pdf.text(`Tanggal: ${new Date().toLocaleDateString("id-ID")}`, 14, 50);
}

function buildRppBody(stageData: DocumentRecord["rpp"]) {
  const rows = stageData.rows;
  const body: any[] = [];

  const categoryCount: Record<string, number> = {};

  rows.forEach((row) => {
    const cat = row.values[0] || "";
    categoryCount[cat] = (categoryCount[cat] || 0) + 1;
  });

  let currentCategory = "";

  rows.forEach((row) => {
    const tableRow: any[] = [];
    const cat = row.values[0] || "";

    if (cat !== currentCategory) {
      currentCategory = cat;

      tableRow.push({
        content: cat,
        rowSpan: categoryCount[cat],
        styles: {
          valign: "middle",
          halign: "center",
          fontStyle: "bold",
          fillColor: [240, 240, 240],
        },
      });
    }

    tableRow.push({
      content: row.values[1] || "",
      styles: { fontStyle: "bold" },
    });

    tableRow.push({
      content: row.values[2] || "",
    });

    body.push(tableRow);
  });

  return body;
}

function addStageTablePage(pdf: jsPDF, doc: DocumentRecord, stage: StageKey) {
  const label = STAGE_LABELS[stage];
  const stageData = doc[stage];

  addTableHeaderInfo(pdf, doc, label.title);

  if (stage === "rpp") {
  const body = buildRppBody(stageData);

  autoTable(pdf, {
    startY: 58,
    head: [["Kategori", "Komponen", "Deskripsi"]],
    body,
    theme: "grid",
    styles: {
      fontSize: 7,
      cellPadding: 2,
      overflow: "linebreak",
      valign: "middle",
    },
    headStyles: {
      fillColor: [37, 99, 170],
      textColor: 255,
      fontStyle: "bold",
    },
    columnStyles: {
      0: { cellWidth: 32 },
      1: { cellWidth: 38 },
      2: { cellWidth: 110 },
    },
    margin: {
      left: 10,
      right: 10,
    },
  });

  return;
}

  autoTable(pdf, {
    startY: 58,
    head: [label.columns],
    body: stageData.rows.map((r) =>
      label.columns.map((_, i) => r.values[i] ?? "")
    ),
    styles: {
      fontSize: 9,
      cellPadding: 3,
      overflow: "linebreak",
      valign: "middle",
    },
    headStyles: {
      fillColor: [37, 99, 170],
      textColor: 255,
      fontStyle: "bold",
    },
    theme: "grid",
  });
}

export function generateStagePDF(doc: DocumentRecord, stage: string) {
  const stageKey = getStageKey(stage);
  const contentOrientation = getContentOrientation(stageKey);

  // Halaman pertama selalu portrait untuk cover
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  // Halaman 1: cover
  addCoverPage(pdf, doc, COVER_TITLES[stageKey]);

  // Halaman 2: isi dokumen
  pdf.addPage("a4", contentOrientation as "portrait" | "landscape");
  addStageTablePage(pdf, doc, stageKey);

  pdf.save(
    `${stageKey.toUpperCase()}_${doc.mataPelajaran}_Kelas${doc.kelas}.pdf`
  );
}

export function generateFullPDF(doc: DocumentRecord) {
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  // Halaman pertama: cover gabungan
  addCoverPage(pdf, doc, "DOKUMEN PERANGKAT PEMBELAJARAN");

  // ...existing code...

for (const stage of STAGES) {
  const stageKey = stage as StageKey;
  const stageData = doc[stageKey];

  if (!stageData || stageData.rows.length === 0) continue;

  const contentOrientation = getContentOrientation(stageKey) as "portrait" | "landscape";  // Cast to match jsPDF's expected type

  pdf.addPage("a4", contentOrientation);
  addStageTablePage(pdf, doc, stageKey);
}

// ...existing code...

  pdf.save(`Laporan_${doc.mataPelajaran}_Kelas${doc.kelas}.pdf`);
}