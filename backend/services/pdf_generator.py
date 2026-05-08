"""
LectureIQ — PDF Generator Service
Generates a clean, styled PDF containing lecture notes, exam questions,
and gaps analysis using ReportLab.
"""

import os
import uuid
import re
from datetime import datetime
from pathlib import Path
from typing import List, Dict, Optional, Any

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch, mm
from reportlab.lib.colors import HexColor
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    PageBreak, HRFlowable,
)
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_JUSTIFY

from config import get_settings


ACCENT_GREEN_HEX = "#1C3F2B"  
TEXT_PRIMARY_HEX = "#1A1A18"
TEXT_SECONDARY_HEX = "#5C5C55"
BORDER_COLOR_HEX = "#E8E6DF"
SUCCESS_GREEN_HEX = "#2D6A4F"
WARNING_ORANGE_HEX = "#D97706"
ERROR_RED_HEX = "#B91C1C"


def _create_styles():
    """Create custom paragraph styles for the PDF."""
    styles = getSampleStyleSheet()

    styles.add(ParagraphStyle(
        name="LectureTitle",
        fontName="Helvetica-Bold",
        fontSize=24,
        textColor=HexColor(ACCENT_GREEN_HEX),
        spaceAfter=6,
        spaceBefore=0,
    ))

    styles.add(ParagraphStyle(
        name="LectureSubtitle",
        fontName="Helvetica",
        fontSize=11,
        textColor=HexColor(TEXT_SECONDARY_HEX),
        spaceAfter=20,
    ))

    styles.add(ParagraphStyle(
        name="SectionHeader",
        fontName="Helvetica-Bold",
        fontSize=18,
        textColor=HexColor(ACCENT_GREEN_HEX),
        spaceBefore=24,
        spaceAfter=12,
    ))

    styles.add(ParagraphStyle(
        name="SubSectionHeader",
        fontName="Helvetica-Bold",
        fontSize=14,
        textColor=HexColor(TEXT_PRIMARY_HEX),
        spaceBefore=16,
        spaceAfter=8,
    ))

    styles.add(ParagraphStyle(
        name="BodyText2",
        fontName="Helvetica",
        fontSize=10,
        textColor=HexColor(TEXT_PRIMARY_HEX),
        leading=16,
        spaceAfter=6,
        alignment=TA_JUSTIFY,
    ))

    styles.add(ParagraphStyle(
        name="BulletItem",
        fontName="Helvetica",
        fontSize=10,
        textColor=HexColor(TEXT_PRIMARY_HEX),
        leading=16,
        leftIndent=20,
        spaceAfter=4,
        bulletIndent=10,
    ))

    styles.add(ParagraphStyle(
        name="QuestionText",
        fontName="Helvetica-Bold",
        fontSize=10,
        textColor=HexColor(TEXT_PRIMARY_HEX),
        leading=15,
        spaceAfter=6,
        spaceBefore=12,
    ))

    styles.add(ParagraphStyle(
        name="AnswerText",
        fontName="Helvetica",
        fontSize=10,
        textColor=HexColor(TEXT_SECONDARY_HEX),
        leading=14,
        leftIndent=12,
        spaceAfter=4,
    ))

    styles.add(ParagraphStyle(
        name="TimestampBadge",
        fontName="Helvetica",
        fontSize=8,
        textColor=HexColor(SUCCESS_GREEN_HEX),
    ))

    styles.add(ParagraphStyle(
        name="GapTitle",
        fontName="Helvetica-Bold",
        fontSize=11,
        textColor=HexColor(ERROR_RED_HEX),
        spaceBefore=12,
        spaceAfter=4,
    ))

    styles.add(ParagraphStyle(
        name="BlockQuote",
        fontName="Helvetica-Oblique",
        fontSize=10,
        textColor=HexColor(TEXT_SECONDARY_HEX),
        leftIndent=20,
        leading=14,
        spaceAfter=6,
    ))

    return styles


def _add_header_footer(canvas, doc):
    """Add header and footer to each page."""
    canvas.saveState()
    canvas.setStrokeColor(HexColor(BORDER_COLOR_HEX))
    canvas.setLineWidth(0.5)
    canvas.line(doc.leftMargin, A4[1] - 40, A4[0] - doc.rightMargin, A4[1] - 40)
    canvas.setFont("Helvetica-Bold", 9)
    canvas.setFillColor(HexColor(ACCENT_GREEN_HEX))
    canvas.drawString(doc.leftMargin, A4[1] - 35, "LectureIQ")
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(HexColor(TEXT_SECONDARY_HEX))
    canvas.drawCentredString(A4[0] / 2, 25, f"Page {doc.page}")
    canvas.restoreState()


def _escape_xml(text: str) -> str:
    """Strictly escape XML special characters. NO tag injection here."""
    if not text:
        return ""
    text = str(text)
    text = re.sub(r'[\x00-\x08\x0b-\x0c\x0e-\x1f]', '', text)
    text = text.replace("&", "&amp;")
    text = text.replace("<", "&lt;")
    text = text.replace(">", "&gt;")
    return text


def _format_inline_markdown(text: str) -> str:
    """Format bold, code, and timestamps AFTER escaping."""
    text = _escape_xml(text)
    text = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', text)
    text = re.sub(r'`(.*?)`', r'<font face="Courier" size="9">\1</font>', text)
    text = re.sub(r'\[(\d+:\d+)\]', f'<font color="{SUCCESS_GREEN_HEX}">[\\1]</font>', text)
    return text


def _markdown_to_paragraphs(markdown_text: str, styles) -> list:
    """Convert markdown-formatted notes into ReportLab Paragraph objects safely."""
    elements = []
    if not markdown_text:
        return elements

    lines = markdown_text.split("\n")
    i = 0

    while i < len(lines):
        line = lines[i].strip()

        if not line:
            elements.append(Spacer(1, 6))
            i += 1
            continue

        if line.startswith("## "):
            heading_text = line[3:].strip()
            escaped_text = _escape_xml(heading_text)
            final_text = re.sub(r'\[(\d+:\d+)\]', f'<font color="{SUCCESS_GREEN_HEX}">[\\1]</font>', escaped_text)
            elements.append(Paragraph(final_text, styles["SectionHeader"]))
            i += 1
            continue

        if line.startswith("### "):
            heading_text = line[4:].strip()
            elements.append(Paragraph(_escape_xml(heading_text), styles["SubSectionHeader"]))
            i += 1
            continue

        if line.startswith("```"):
            code_lines = []
            i += 1
            while i < len(lines) and not lines[i].strip().startswith("```"):
                code_lines.append(lines[i])
                i += 1
            if i < len(lines):
                i += 1 # Skip closing ```
            
            code_text = "\n".join(code_lines)
            code_text = _escape_xml(code_text).replace('\n', '<br/>')
            elements.append(Paragraph(
                f'<font face="Courier" size="9" color="{TEXT_PRIMARY_HEX}">{code_text}</font>',
                styles["BodyText2"]
            ))
            continue

        if line.startswith("- ") or line.startswith("* "):
            bullet_text = line[2:].strip()
            formatted = _format_inline_markdown(bullet_text)
            elements.append(Paragraph(f"• {formatted}", styles["BulletItem"]))
            i += 1
            continue

        formatted = _format_inline_markdown(line)
        elements.append(Paragraph(formatted, styles["BodyText2"]))
        i += 1

    return elements


def generate_lecture_pdf(
    title: str,
    date: str,
    notes: str,
    questions: Any,
    gaps: Any,
) -> str:
    
    settings = get_settings()
    output_dir = Path(settings.temp_dir) / "pdfs"
    output_dir.mkdir(parents=True, exist_ok=True)
    output_path = str(output_dir / f"{uuid.uuid4().hex}.pdf")

    styles = _create_styles()
    doc = SimpleDocTemplate(output_path, pagesize=A4, rightMargin=50, leftMargin=50, topMargin=60, bottomMargin=50)
    elements = []

    elements.append(Spacer(1, 40))
    elements.append(Paragraph(_escape_xml(title), styles["LectureTitle"]))

    try:
        dt = datetime.fromisoformat(str(date).replace("Z", "+00:00"))
        formatted_date = dt.strftime("%B %d, %Y")
    except Exception:
        formatted_date = str(date)

    elements.append(Paragraph(formatted_date, styles["LectureSubtitle"]))
    elements.append(HRFlowable(width="100%", thickness=1, color=HexColor(BORDER_COLOR_HEX), spaceBefore=10, spaceAfter=20))

    if notes and isinstance(notes, str):
        elements.append(Paragraph("Study Notes", styles["SectionHeader"]))
        elements.append(Spacer(1, 8))
        elements.extend(_markdown_to_paragraphs(notes, styles))
        elements.append(PageBreak())

    safe_questions = questions if isinstance(questions, list) else []

    if safe_questions:
        elements.append(Paragraph("Exam Questions", styles["SectionHeader"]))
        elements.append(Spacer(1, 8))

        mcq_questions = [q for q in safe_questions if isinstance(q, dict) and q.get("type") == "mcq"]
        short_questions = [q for q in safe_questions if isinstance(q, dict) and q.get("type") == "short"]
        long_questions = [q for q in safe_questions if isinstance(q, dict) and q.get("type") == "long"]

        q_num = 1

        if mcq_questions:
            elements.append(Paragraph("Multiple Choice", styles["SubSectionHeader"]))
            for q in mcq_questions:
                q_text = f"Q{q_num}. {_escape_xml(str(q.get('question', '')))}"
                if q.get("source_timestamp"):
                    q_text += f' <font color="{SUCCESS_GREEN_HEX}">[{_escape_xml(q["source_timestamp"])}]</font>'
                elements.append(Paragraph(q_text, styles["QuestionText"]))

                options = q.get("options") or []
                for opt in options:
                    opt_text = _escape_xml(str(opt))
                    is_correct = False
                    correct = q.get("correct_answer")
                    if correct and opt_text.startswith(str(correct)):
                        is_correct = True
                    
                    if is_correct:
                        elements.append(Paragraph(f"<b>[CORRECT]</b> {opt_text}", styles["AnswerText"]))
                    else:
                        elements.append(Paragraph(f"[ ] {opt_text}", styles["AnswerText"]))

                q_num += 1
                elements.append(Spacer(1, 6))

        if short_questions:
            elements.append(Paragraph("Short Answer", styles["SubSectionHeader"]))
            for q in short_questions:
                q_text = f"Q{q_num}. {_escape_xml(str(q.get('question', '')))}"
                if q.get("source_timestamp"):
                    q_text += f' <font color="{SUCCESS_GREEN_HEX}">[{_escape_xml(q["source_timestamp"])}]</font>'
                elements.append(Paragraph(q_text, styles["QuestionText"]))

                model_ans = q.get("model_answer") or q.get("correct_answer") or ""
                if model_ans:
                    elements.append(Paragraph(f"Model answer: {_escape_xml(str(model_ans))}", styles["AnswerText"]))

                q_num += 1
                elements.append(Spacer(1, 6))

        if long_questions:
            elements.append(Paragraph("Long Answer / Essay", styles["SubSectionHeader"]))
            for q in long_questions:
                q_text = f"Q{q_num}. {_escape_xml(str(q.get('question', '')))}"
                if q.get("source_timestamp"):
                    q_text += f' <font color="{SUCCESS_GREEN_HEX}">[{_escape_xml(q["source_timestamp"])}]</font>'
                elements.append(Paragraph(q_text, styles["QuestionText"]))

                model_ans = q.get("model_answer") or q.get("correct_answer") or ""
                if model_ans:
                    elements.append(Paragraph(f"Ideal answer outline: {_escape_xml(str(model_ans))}", styles["AnswerText"]))

                q_num += 1
                elements.append(Spacer(1, 6))

    safe_gaps = gaps if isinstance(gaps, list) else []
    
    if safe_gaps:
        elements.append(PageBreak())
        elements.append(Paragraph("Gaps Analysis", styles["SectionHeader"]))
        elements.append(Paragraph(f"We found {len(safe_gaps)} concept(s) you may have missed.", styles["LectureSubtitle"]))
        elements.append(Spacer(1, 8))

        for i, gap in enumerate(safe_gaps, 1):
            if not isinstance(gap, dict): continue
            
            missed = gap.get("missed_concept", "Unknown concept")
            relevance = str(gap.get("exam_relevance", "medium")).lower()
            relevance_color = {"high": ERROR_RED_HEX, "medium": WARNING_ORANGE_HEX, "low": SUCCESS_GREEN_HEX}.get(relevance, TEXT_SECONDARY_HEX)

            elements.append(Paragraph(
                f'{i}. {_escape_xml(str(missed))} <font color="{relevance_color}" size="8">[{relevance.upper()} RELEVANCE]</font>',
                styles["GapTitle"]
            ))

            if reason := gap.get("importance_reason"):
                elements.append(Paragraph(f"Why it matters: {_escape_xml(str(reason))}", styles["BodyText2"]))

            if quote := gap.get("lecture_quote"):
                elements.append(Paragraph(f'"{_escape_xml(str(quote))}"', styles["BlockQuote"]))

            if timestamp := gap.get("timestamp"):
                elements.append(Paragraph(f"Lecture timestamp: [{_escape_xml(timestamp)}]", styles["TimestampBadge"]))

            elements.append(Spacer(1, 12))

    doc.build(elements, onFirstPage=_add_header_footer, onLaterPages=_add_header_footer)

    return output_path