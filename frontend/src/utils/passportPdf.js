import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

export const generatePassportPDF = async (user) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const isInformal = user.preferredMode === 'informal';

  // Primary palette colors
  const primaryBlue = [29, 78, 216];
  const darkBlue = [30, 58, 138];
  const textDark = [15, 23, 42];

  // Header Banner
  doc.setFillColor(...darkBlue);
  doc.rect(0, 0, 210, 35, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text("SkillBridge Official Passport", 15, 18);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Hubli-Dharwad Verified Talent Ledger • ${isInformal ? "Trade Skill Passport" : "Professional Talent Passport"}`, 15, 26);

  // Main Card Box
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(245, 248, 252);
  doc.roundedRect(15, 45, 180, 110, 4, 4, 'FD');

  // User Name & Role
  doc.setTextColor(...textDark);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(user.name, 25, 60);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(isInformal ? `Skilled Trade Professional • ${user.area}` : `${user.professionalTitle || "Professional"} • ${user.area}`, 25, 68);

  // Trust Score Highlight Badge
  doc.setFillColor(...primaryBlue);
  doc.roundedRect(25, 75, 70, 22, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text("VERIFIED TRUST SCORE", 30, 83);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(`${user.trustScore ?? 0} / 100`, 30, 92);

  // Details Column
  doc.setTextColor(...textDark);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(isInformal ? "Verified Trade Skills:" : "Key Technical Skills:", 105, 78);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const skillsList = isInformal
    ? (user.skills && user.skills.length > 0 ? user.skills.join(', ') : "Electrician, Wiring")
    : (user.professionalSkills && user.professionalSkills.length > 0 ? user.professionalSkills.join(', ') : "React.js, Node.js, Express");
  doc.text(skillsList, 105, 86, { maxWidth: 80 });

  if (!isInformal && user.education) {
    doc.setFont('helvetica', 'bold');
    doc.text("Education & Credentials:", 105, 102);
    doc.setFont('helvetica', 'normal');
    doc.text(user.education, 105, 108, { maxWidth: 80 });
  }

  // QR Code Generation
  const profileUrl = window.location.origin + `/profile?id=${user.id}`;
  try {
    const qrDataUrl = await QRCode.toDataURL(profileUrl, { margin: 1 });
    doc.addImage(qrDataUrl, 'PNG', 25, 105, 30, 30);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("Scan QR to view live digital proof", 25, 140);
  } catch (err) {
    console.error("QR generation failed", err);
  }

  // Footer Disclaimer
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text("Certified by SkillBridge Platform Authority • Pilot City Hubli-Dharwad, KA", 15, 165);

  doc.save(`${user.name.replace(/\s+/g, '_')}_SkillBridge_Passport.pdf`);
};
