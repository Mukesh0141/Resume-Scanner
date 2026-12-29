import { NextResponse } from "next/server";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { jsPDF } from "jspdf";
import { getSessionUser } from "@/lib/auth";
import type { BuilderResume } from "@/types";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await req.json()) as { format: "pdf" | "docx"; resume: BuilderResume };
    const { format, resume } = body;
    if (!resume || !resume.name) {
      return NextResponse.json({ error: "Resume data is required." }, { status: 400 });
    }

    const safeName = (resume.name || "Resume").replace(/[^a-zA-Z0-9_-]/g, "_");

    if (format === "docx") {
      const children: Paragraph[] = [
        new Paragraph({
          children: [new TextRun({ text: resume.name, bold: true, size: 32 })],
          spacing: { after: 80 },
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: [resume.email, resume.phone, resume.location, resume.linkedin, resume.github]
                .filter(Boolean)
                .join("  |  "),
              size: 20,
              color: "475569",
            }),
          ],
          spacing: { after: 200 },
        }),
      ];

      const addHeading = (title: string) => {
        children.push(
          new Paragraph({
            text: title.toUpperCase(),
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 80 },
          })
        );
      };

      for (const sec of resume.sectionOrder || [
        "summary",
        "skills",
        "experience",
        "internships",
        "projects",
        "education",
        "certifications",
        "achievements",
      ]) {
        if (sec === "summary" && resume.summary) {
          addHeading("Professional Summary");
          children.push(new Paragraph({ text: resume.summary, spacing: { after: 120 } }));
        } else if (sec === "skills" && resume.skills?.length) {
          addHeading("Technical Skills");
          children.push(new Paragraph({ text: resume.skills.join(" • "), spacing: { after: 120 } }));
        } else if (sec === "experience" && resume.experience?.length) {
          addHeading("Work Experience");
          for (const exp of resume.experience) {
            children.push(
              new Paragraph({
                children: [
                  new TextRun({ text: `${exp.role}${exp.company ? ` — ${exp.company}` : ""}`, bold: true }),
                  new TextRun({ text: exp.duration ? `   (${exp.duration})` : "", italics: true }),
                ],
                spacing: { before: 80, after: 40 },
              })
            );
            for (const b of exp.bullets || []) {
              children.push(new Paragraph({ text: b, bullet: { level: 0 } }));
            }
          }
        } else if (sec === "internships" && resume.internships?.length) {
          addHeading("Internships");
          for (const intern of resume.internships) {
            children.push(
              new Paragraph({
                children: [
                  new TextRun({ text: `${intern.role}${intern.company ? ` — ${intern.company}` : ""}`, bold: true }),
                  new TextRun({ text: intern.duration ? `   (${intern.duration})` : "", italics: true }),
                ],
                spacing: { before: 80, after: 40 },
              })
            );
            for (const b of intern.bullets || []) {
              children.push(new Paragraph({ text: b, bullet: { level: 0 } }));
            }
          }
        } else if (sec === "projects" && resume.projects?.length) {
          addHeading("Projects");
          for (const proj of resume.projects) {
            children.push(
              new Paragraph({
                children: [
                  new TextRun({ text: proj.name, bold: true }),
                  new TextRun({
                    text: proj.techStack?.length ? `  [${proj.techStack.join(", ")}]` : "",
                    color: "2563EB",
                  }),
                ],
                spacing: { before: 80, after: 40 },
              })
            );
            for (const b of proj.bullets || []) {
              children.push(new Paragraph({ text: b, bullet: { level: 0 } }));
            }
          }
        } else if (sec === "education" && resume.education?.length) {
          addHeading("Education");
          for (const edu of resume.education) {
            children.push(
              new Paragraph({
                children: [
                  new TextRun({ text: edu.degree, bold: true }),
                  new TextRun({
                    text: [edu.institution, edu.year, edu.gpa ? `GPA: ${edu.gpa}` : ""]
                      .filter(Boolean)
                      .join(" — "),
                  }),
                ],
                spacing: { after: 60 },
              })
            );
          }
        } else if (sec === "certifications" && resume.certifications?.length) {
          addHeading("Certifications");
          for (const cert of resume.certifications) {
            children.push(new Paragraph({ text: cert, bullet: { level: 0 } }));
          }
        } else if (sec === "achievements" && resume.achievements?.length) {
          addHeading("Achievements");
          for (const ach of resume.achievements) {
            children.push(new Paragraph({ text: ach, bullet: { level: 0 } }));
          }
        }
      }

      const doc = new Document({ sections: [{ children }] });
      const buffer = await Packer.toBuffer(doc);
      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename="${safeName}_ATS_Resume.docx"`,
        },
      });
    }

    // PDF Export via jsPDF (clean selectable text for ATS)
    const pdf = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 46;
    const maxWidth = pageWidth - margin * 2;
    let y = 50;

    const ensureSpace = (needed = 24) => {
      if (y + needed > pageHeight - 45) {
        pdf.addPage();
        y = 50;
      }
    };

    const writeWrapped = (text: string, size: number, bold = false, color: [number, number, number] = [15, 23, 42]) => {
      pdf.setFont("helvetica", bold ? "bold" : "normal");
      pdf.setFontSize(size);
      pdf.setTextColor(...color);
      const lines = pdf.splitTextToSize(text, maxWidth) as string[];
      for (const line of lines) {
        ensureSpace(size + 5);
        pdf.text(line, margin, y);
        y += size + 4;
      }
    };

    const addSectionHeading = (title: string) => {
      ensureSpace(32);
      y += 8;
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.setTextColor(37, 99, 235);
      pdf.text(title.toUpperCase(), margin, y);
      y += 4;
      pdf.setDrawColor(203, 213, 225);
      pdf.line(margin, y, pageWidth - margin, y);
      y += 14;
    };

    writeWrapped(resume.name, 20, true, [15, 23, 42]);
    const contactLine = [resume.email, resume.phone, resume.location, resume.linkedin, resume.github]
      .filter(Boolean)
      .join("  |  ");
    if (contactLine) {
      writeWrapped(contactLine, 9.5, false, [71, 85, 105]);
    }

    for (const sec of resume.sectionOrder || [
      "summary",
      "skills",
      "experience",
      "internships",
      "projects",
      "education",
      "certifications",
      "achievements",
    ]) {
      if (sec === "summary" && resume.summary) {
        addSectionHeading("Professional Summary");
        writeWrapped(resume.summary, 10);
      } else if (sec === "skills" && resume.skills?.length) {
        addSectionHeading("Technical Skills");
        writeWrapped(resume.skills.join(" • "), 10);
      } else if (sec === "experience" && resume.experience?.length) {
        addSectionHeading("Work Experience");
        for (const exp of resume.experience) {
          writeWrapped(
            `${exp.role}${exp.company ? ` — ${exp.company}` : ""}${exp.duration ? ` (${exp.duration})` : ""}`,
            10.5,
            true
          );
          for (const b of exp.bullets || []) {
            writeWrapped(`•  ${b}`, 9.5, false, [30, 41, 59]);
          }
          y += 4;
        }
      } else if (sec === "internships" && resume.internships?.length) {
        addSectionHeading("Internships");
        for (const intern of resume.internships) {
          writeWrapped(
            `${intern.role}${intern.company ? ` — ${intern.company}` : ""}${intern.duration ? ` (${intern.duration})` : ""}`,
            10.5,
            true
          );
          for (const b of intern.bullets || []) {
            writeWrapped(`•  ${b}`, 9.5, false, [30, 41, 59]);
          }
          y += 4;
        }
      } else if (sec === "projects" && resume.projects?.length) {
        addSectionHeading("Projects");
        for (const proj of resume.projects) {
          writeWrapped(
            `${proj.name}${proj.techStack?.length ? ` (${proj.techStack.join(", ")})` : ""}`,
            10.5,
            true
          );
          for (const b of proj.bullets || []) {
            writeWrapped(`•  ${b}`, 9.5, false, [30, 41, 59]);
          }
          y += 4;
        }
      } else if (sec === "education" && resume.education?.length) {
        addSectionHeading("Education");
        for (const edu of resume.education) {
          writeWrapped(
            `${edu.degree}${edu.institution ? ` — ${edu.institution}` : ""}${edu.year ? ` (${edu.year})` : ""}${edu.gpa ? ` | GPA: ${edu.gpa}` : ""}`,
            10
          );
        }
      } else if (sec === "certifications" && resume.certifications?.length) {
        addSectionHeading("Certifications");
        for (const cert of resume.certifications) {
          writeWrapped(`•  ${cert}`, 9.5);
        }
      } else if (sec === "achievements" && resume.achievements?.length) {
        addSectionHeading("Achievements");
        for (const ach of resume.achievements) {
          writeWrapped(`•  ${ach}`, 9.5);
        }
      }
    }

    const pdfArrayBuffer = pdf.output("arraybuffer");
    return new NextResponse(new Uint8Array(pdfArrayBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeName}_ATS_Resume.pdf"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to export resume." }, { status: 500 });
  }
}
