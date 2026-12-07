package com.csit321.g3.defenders.recallo.service;

import org.junit.jupiter.api.Test;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SyllabusTextExtractorTest {

    private final SyllabusTextExtractor extractor = new SyllabusTextExtractor();

    @Test
    void identifiesTopicsFromNumberedOutlineRowsWithSeparateNumberAndTitleLines() {
        String syllabus = """
                CLO1 CLO2 CLO3 CLO4 Content Teaching Learning
                ILO1: Appreciate the importance of the course
                1 1 3 3 ? 1. Course Introduction
                1.1 CIT and CCS VMGO
                ILO1: Count in Binary, Octal and Hexadecimal
                1 3 3 3 2. Review: Computer Data and Numeration
                Systems
                2.1 Base N Counting and Conversion
                ILO1: Describe a logic circuit
                1 3 3 3 3. Switching Operations
                3.1 Logic Gates
                ILO1: Simplify Boolean functions
                1 1 3 3 4. Simplification of Boolean Expressions
                4.1 Boolean Algebra
                ILO1: Design combinational logic circuits
                1 3 3 3 5. Combinational Logic Circuits
                5.1 Design and analysis
                ILO1: Identify common circuits
                1 3 3 3 6. Commonly Used CLCs and Medium
                Scale Integrated (MSI)Circuits
                6.1 Arithmetic circuits
                ILO1: Explain sequential logic
                1 3 3 3 7. Sequential Logic Circuit Basics
                7.1 Latches and flip-flops
                Legend: How whether outcomes are addressed by content is shown
                1 Slightly Addressed 2 Moderately Addressed 3 Substantially Addressed
                """;

        SyllabusTextExtractor.SyllabusAnalysis analysis = extractor.analyze(
                "computer-systems-syllabus.txt",
                syllabus.getBytes(StandardCharsets.UTF_8));

        assertEquals(List.of(
                "Course Introduction",
                "Review: Computer Data and Numeration Systems",
                "Switching Operations",
                "Simplification of Boolean Expressions",
                "Combinational Logic Circuits",
                "Commonly Used CLCs and Medium Scale Integrated (MSI) Circuits",
                "Sequential Logic Circuit Basics"), analysis.suggestedTopics());
    }

    @Test
    void identifiesNumberedOutlineRowsWithoutPunctuation() {
        String syllabus = """
                COURSE OUTLINE
                1 Course Introduction
                2 Switching Operations
                """;

        SyllabusTextExtractor.SyllabusAnalysis analysis = extractor.analyze(
                "computer-systems-syllabus.txt",
                syllabus.getBytes(StandardCharsets.UTF_8));

        assertEquals(List.of("Course Introduction", "Switching Operations"), analysis.suggestedTopics());
    }

    @Test
    void extractsTopicsFromPdfAndDocxDocuments() throws Exception {
        String text = """
                COURSE OUTLINE
                1. Course Introduction
                2. System Architecture
                """;

        for (String fileName : List.of("systems.pdf", "systems.docx")) {
            byte[] document = fileName.endsWith(".pdf") ? createPdf(text) : createDocx(text);
            SyllabusTextExtractor.SyllabusDetails details = extractor.extractDetails(fileName, document);

            assertTrue(details.textExtracted());
            assertEquals(List.of("Course Introduction", "System Architecture"), details.suggestedTopics());
        }
    }

    private static byte[] createPdf(String text) throws IOException {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            document.addPage(page);
            try (PDPageContentStream content = new PDPageContentStream(document, page)) {
                content.beginText();
                content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
                content.newLineAtOffset(50, 750);
                for (String line : text.split("\\R")) {
                    content.showText(line);
                    content.newLineAtOffset(0, -18);
                }
                content.endText();
            }
            document.save(output);
            return output.toByteArray();
        }
    }

    private static byte[] createDocx(String text) throws IOException {
        String paragraphs = text.lines()
                .map(line -> "<w:p><w:r><w:t>" + line + "</w:t></w:r></w:p>")
                .reduce("", String::concat);
        try (ByteArrayOutputStream output = new ByteArrayOutputStream();
                ZipOutputStream document = new ZipOutputStream(output)) {
            addZipEntry(document, "[Content_Types].xml",
                    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>"
                            + "<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">"
                            + "<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>"
                            + "<Default Extension=\"xml\" ContentType=\"application/xml\"/>"
                            + "<Override PartName=\"/word/document.xml\" "
                            + "ContentType=\"application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml\"/>"
                            + "</Types>");
            addZipEntry(document, "_rels/.rels",
                    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>"
                            + "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">"
                            + "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" "
                            + "Target=\"word/document.xml\"/>"
                            + "</Relationships>");
            addZipEntry(document, "word/document.xml",
                    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>"
                            + "<w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\">"
                            + "<w:body>" + paragraphs + "<w:sectPr/></w:body></w:document>");
            document.finish();
            return output.toByteArray();
        }
    }

    private static void addZipEntry(ZipOutputStream zip, String name, String contents) throws IOException {
        zip.putNextEntry(new ZipEntry(name));
        zip.write(contents.getBytes(StandardCharsets.UTF_8));
        zip.closeEntry();
    }
}
