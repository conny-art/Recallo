package com.csit321.g3.defenders.recallo.service;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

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
}
