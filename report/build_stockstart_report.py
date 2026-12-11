from __future__ import annotations

import os
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    Flowable,
    Frame,
    Image,
    KeepTogether,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)


ROOT = Path(__file__).resolve().parents[1]
WORKSPACE = ROOT.parent
ASSETS = ROOT / "report_assets"
OUTPUT = ROOT / "docs" / "StockStart UCD Project.pdf"

PAGE_W, PAGE_H = A4
MARGIN_X = 18 * mm
TOP = 18 * mm
BOTTOM = 17 * mm
CONTENT_W = PAGE_W - (2 * MARGIN_X)

INK = colors.HexColor("#102018")
GREEN_DARK = colors.HexColor("#0B2116")
GREEN = colors.HexColor("#1D5A36")
LIME = colors.HexColor("#B9F36A")
MINT = colors.HexColor("#E7F5E9")
PALE = colors.HexColor("#F4F7F4")
LINE = colors.HexColor("#D7E1D9")
MUTED = colors.HexColor("#53675B")
AMBER = colors.HexColor("#F3C767")
RED = colors.HexColor("#C95757")
WHITE = colors.white


def register_fonts() -> None:
    regular = Path(r"C:\Windows\Fonts\arial.ttf")
    bold = Path(r"C:\Windows\Fonts\arialbd.ttf")
    italic = Path(r"C:\Windows\Fonts\ariali.ttf")
    if regular.exists() and bold.exists():
        pdfmetrics.registerFont(TTFont("ReportSans", str(regular)))
        pdfmetrics.registerFont(TTFont("ReportSans-Bold", str(bold)))
        if italic.exists():
            pdfmetrics.registerFont(TTFont("ReportSans-Italic", str(italic)))
        else:
            pdfmetrics.registerFont(TTFont("ReportSans-Italic", str(regular)))
    else:
        pdfmetrics.registerFont(TTFont("ReportSans", "Helvetica"))
        pdfmetrics.registerFont(TTFont("ReportSans-Bold", "Helvetica-Bold"))
        pdfmetrics.registerFont(TTFont("ReportSans-Italic", "Helvetica-Oblique"))


register_fonts()


styles = getSampleStyleSheet()
BODY = ParagraphStyle(
    "Body",
    parent=styles["BodyText"],
    fontName="ReportSans",
    fontSize=9.4,
    leading=14.1,
    textColor=INK,
    spaceAfter=7,
)
SMALL = ParagraphStyle(
    "Small",
    parent=BODY,
    fontSize=8.1,
    leading=11.4,
    textColor=MUTED,
    spaceAfter=4,
)
TINY = ParagraphStyle(
    "Tiny",
    parent=BODY,
    fontSize=7.1,
    leading=9.5,
    textColor=MUTED,
    spaceAfter=0,
)
H1 = ParagraphStyle(
    "H1",
    parent=styles["Heading1"],
    fontName="ReportSans-Bold",
    fontSize=20,
    leading=24,
    textColor=GREEN_DARK,
    spaceAfter=9,
    keepWithNext=True,
)
H2 = ParagraphStyle(
    "H2",
    parent=styles["Heading2"],
    fontName="ReportSans-Bold",
    fontSize=12.4,
    leading=15.5,
    textColor=GREEN,
    spaceBefore=8,
    spaceAfter=6,
    keepWithNext=True,
)
EYEBROW = ParagraphStyle(
    "Eyebrow",
    parent=BODY,
    fontName="ReportSans-Bold",
    fontSize=7.5,
    leading=9,
    textColor=GREEN,
    tracking=1.1,
    spaceAfter=6,
)
COVER_EYEBROW = ParagraphStyle(
    "CoverEyebrow",
    parent=EYEBROW,
    textColor=LIME,
    fontSize=8,
    leading=10,
)
COVER_TITLE = ParagraphStyle(
    "CoverTitle",
    parent=H1,
    fontName="ReportSans-Bold",
    fontSize=34,
    leading=37,
    textColor=WHITE,
    spaceAfter=11,
)
COVER_SUB = ParagraphStyle(
    "CoverSub",
    parent=BODY,
    fontSize=14,
    leading=20,
    textColor=colors.HexColor("#C7DACF"),
    spaceAfter=0,
)
WHITE_SMALL = ParagraphStyle(
    "WhiteSmall",
    parent=SMALL,
    textColor=colors.HexColor("#D7E6DD"),
)
CAPTION = ParagraphStyle(
    "Caption",
    parent=SMALL,
    fontName="ReportSans-Italic",
    fontSize=7.7,
    leading=10.4,
    textColor=MUTED,
    spaceBefore=4,
    spaceAfter=7,
)
CENTER_SMALL = ParagraphStyle(
    "CenterSmall",
    parent=SMALL,
    alignment=TA_CENTER,
)
TABLE_HEAD = ParagraphStyle(
    "TableHead",
    parent=SMALL,
    fontName="ReportSans-Bold",
    textColor=WHITE,
    fontSize=7.7,
    leading=10,
)
TABLE_BODY = ParagraphStyle(
    "TableBody",
    parent=SMALL,
    textColor=INK,
    fontSize=7.7,
    leading=10.6,
)


def p(text: str, style: ParagraphStyle = BODY) -> Paragraph:
    return Paragraph(text, style)


def bullet(text: str) -> Table:
    table = Table(
        [[p("-", ParagraphStyle("Dash", parent=BODY, fontName="ReportSans-Bold", textColor=GREEN, spaceAfter=0)), p(text, BODY)]],
        colWidths=[5 * mm, CONTENT_W - 5 * mm],
    )
    table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    return table


def image_fit(path: Path, max_width: float, max_height: float) -> Image:
    from PIL import Image as PILImage

    with PILImage.open(path) as source:
        width, height = source.size
    scale = min(max_width / width, max_height / height)
    return Image(str(path), width=width * scale, height=height * scale)


def figure(path: Path, caption: str, max_height: float) -> list:
    img = image_fit(path, CONTENT_W, max_height)
    frame = Table([[img]], colWidths=[CONTENT_W], hAlign="CENTER")
    frame.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), GREEN_DARK),
        ("BOX", (0, 0), (-1, -1), 0.8, GREEN_DARK),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
    ]))
    return [frame, p(caption, CAPTION)]


def info_card(title: str, body: str, accent=LIME, width=None) -> Table:
    width = width or CONTENT_W
    data = [[
        Table([[""], [""]], colWidths=[3 * mm], rowHeights=[4 * mm, 20 * mm]),
        [p(title, ParagraphStyle("CardTitle", parent=H2, fontSize=11, leading=13, spaceBefore=0, spaceAfter=5)), p(body, SMALL)],
    ]]
    table = Table(data, colWidths=[4 * mm, width - 4 * mm])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), PALE),
        ("BOX", (0, 0), (-1, -1), 0.6, LINE),
        ("BACKGROUND", (0, 0), (0, 0), accent),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (0, 0), 0),
        ("RIGHTPADDING", (0, 0), (0, 0), 0),
        ("TOPPADDING", (0, 0), (0, 0), 0),
        ("BOTTOMPADDING", (0, 0), (0, 0), 0),
        ("LEFTPADDING", (1, 0), (1, 0), 11),
        ("RIGHTPADDING", (1, 0), (1, 0), 11),
        ("TOPPADDING", (1, 0), (1, 0), 10),
        ("BOTTOMPADDING", (1, 0), (1, 0), 9),
    ]))
    return table


class FlowDiagram(Flowable):
    def __init__(self, width: float, height: float = 102 * mm):
        super().__init__()
        self.width = width
        self.height = height

    def draw(self):
        c = self.canv
        gap = 7 * mm
        box_w = (self.width - (2 * gap)) / 3
        box_h = 38 * mm
        y = self.height - box_h - 8 * mm
        steps = [
            ("1  Discover", ["Search AAPL", "Read plain-language summary", "Add to watchlist"]),
            ("2  Practise", ["Enter number of shares", "Review simulated cost", "Confirm practice buy"]),
            ("3  Review", ["Open Portfolio", "See updated holdings", "Set a price alert"]),
        ]
        for index, (title, lines) in enumerate(steps):
            x = index * (box_w + gap)
            c.setFillColor(PALE)
            c.setStrokeColor(LINE)
            c.setLineWidth(0.8)
            c.roundRect(x, y, box_w, box_h, 8, fill=1, stroke=1)
            c.setFillColor(GREEN_DARK)
            c.setFont("ReportSans-Bold", 10)
            c.drawString(x + 10, y + box_h - 16, title)
            c.setFont("ReportSans", 7.5)
            c.setFillColor(MUTED)
            line_y = y + box_h - 31
            for line in lines:
                c.setFillColor(LIME)
                c.circle(x + 12, line_y + 2, 2.2, fill=1, stroke=0)
                c.setFillColor(MUTED)
                c.drawString(x + 19, line_y, line)
                line_y -= 14
            if index < 2:
                arrow_x = x + box_w + 2
                arrow_y = y + box_h / 2
                c.setStrokeColor(GREEN)
                c.setLineWidth(1.3)
                c.line(arrow_x, arrow_y, arrow_x + gap - 5, arrow_y)
                c.line(arrow_x + gap - 9, arrow_y + 3, arrow_x + gap - 5, arrow_y)
                c.line(arrow_x + gap - 9, arrow_y - 3, arrow_x + gap - 5, arrow_y)

        low_y = 9 * mm
        c.setFillColor(GREEN_DARK)
        c.setFont("ReportSans-Bold", 9)
        c.drawString(0, low_y + 28 * mm, "Low-fidelity structure")
        screen_w = 42 * mm
        screen_h = 25 * mm
        for index in range(3):
            x = index * (screen_w + 11 * mm)
            c.setFillColor(WHITE)
            c.setStrokeColor(colors.HexColor("#8BA396"))
            c.roundRect(x, low_y, screen_w, screen_h, 5, fill=1, stroke=1)
            c.setFillColor(colors.HexColor("#E4ECE6"))
            c.rect(x + 5, low_y + screen_h - 9, screen_w - 10, 4, fill=1, stroke=0)
            for row in range(3):
                c.setFillColor(colors.HexColor("#EDF2EE"))
                c.roundRect(x + 5, low_y + 5 + row * 5, screen_w - 10, 3.2, 1.5, fill=1, stroke=0)


def cover_page(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(WHITE)
    canvas.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)

    canvas.setFillColor(colors.black)
    canvas.setFont("Times-Roman", 16)
    canvas.drawCentredString(PAGE_W / 2, 767, "TRANSPORT AND TELECOMMUNICATION INSTITUTE")
    canvas.setStrokeColor(colors.black)
    canvas.setLineWidth(1.6)
    canvas.line(84, 753, 554, 753)

    logo_path = ASSETS / "tsi-logo.png"
    if logo_path.exists():
        canvas.drawImage(
            str(logo_path),
            (PAGE_W / 2) - 93,
            677,
            width=186,
            height=54,
            preserveAspectRatio=True,
            mask="auto",
        )

    canvas.setFont("Times-Roman", 13)
    canvas.drawCentredString(PAGE_W / 2, 651, "ENGINEERING FACULTY")

    canvas.setFont("Times-Bold", 14)
    canvas.drawCentredString(PAGE_W / 2, 486, "Course: UX Design")
    canvas.setFont("Times-Roman", 14)
    canvas.drawCentredString(PAGE_W / 2, 444, "Group project")
    canvas.setFont("Times-Bold", 15)
    canvas.drawCentredString(PAGE_W / 2, 420, "StockStart")
    canvas.setFont("Times-Roman", 14)
    canvas.drawCentredString(PAGE_W / 2, 396, "Beginner stock learning and simulated portfolio")

    details_x = 554
    canvas.setFont("Times-Roman", 14)
    canvas.drawRightString(details_x, 240, "Student: Edgars Mihailovskis")
    canvas.drawRightString(details_x, 216, "Student code: ST83994")
    canvas.drawRightString(details_x, 192, "Group: 4301BNA")

    canvas.drawCentredString(PAGE_W / 2, 118, "Riga")
    canvas.drawCentredString(PAGE_W / 2, 94, "2026")
    canvas.restoreState()


def later_page(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(LINE)
    canvas.setLineWidth(0.5)
    canvas.line(MARGIN_X, 12 * mm, PAGE_W - MARGIN_X, 12 * mm)
    canvas.setFont("ReportSans", 7.5)
    canvas.setFillColor(MUTED)
    canvas.drawString(MARGIN_X, 7.6 * mm, "StockStart UCD Project")
    canvas.drawRightString(PAGE_W - MARGIN_X, 7.6 * mm, str(doc.page - 1))
    canvas.restoreState()


class StockStartDoc(BaseDocTemplate):
    def __init__(self, filename: str):
        super().__init__(
            filename,
            pagesize=A4,
            leftMargin=MARGIN_X,
            rightMargin=MARGIN_X,
            topMargin=TOP,
            bottomMargin=BOTTOM,
            title="StockStart User Centered Design Project",
            author="Edgars Mihailovskis",
            subject="UX Design project report and React Native prototype",
        )
        cover_frame = Frame(MARGIN_X, BOTTOM, CONTENT_W, PAGE_H - TOP - BOTTOM, id="cover")
        body_frame = Frame(MARGIN_X, BOTTOM, CONTENT_W, PAGE_H - TOP - BOTTOM, id="body")
        self.addPageTemplates([
            PageTemplate(id="Cover", frames=[cover_frame], onPage=cover_page, autoNextPageTemplate="Body"),
            PageTemplate(id="Body", frames=[body_frame], onPage=later_page),
        ])


def build_story() -> list:
    story = []

    story.extend([
        Spacer(1, 235 * mm),
        PageBreak(),
    ])

    story.extend([
        p("PROJECT OVERVIEW", EYEBROW),
        p("Contents and executive summary", H1),
        p("StockStart is a responsive React Native and Expo prototype for beginner investors, casual market followers and students learning basic stock concepts. The prototype removes the professional-terminal complexity found in the earlier Stock King project and concentrates on four activities: discovering a company, keeping a short watchlist, practising a purchase with simulated money and setting a price alert.", BODY),
        Spacer(1, 4 * mm),
    ])
    contents = [
        [p("Section", TABLE_HEAD), p("Focus", TABLE_HEAD), p("Page", TABLE_HEAD)],
        [p("1  Research", TABLE_BODY), p("Problem, evidence base and project scope", TABLE_BODY), p("2", TABLE_BODY)],
        [p("2  User profiles and tasks", TABLE_BODY), p("Proto-personas, requirements and task scenarios", TABLE_BODY), p("3", TABLE_BODY)],
        [p("3  Concept and sketches", TABLE_BODY), p("Information architecture, user flow and wireframes", TABLE_BODY), p("4", TABLE_BODY)],
        [p("4  High-fidelity design", TABLE_BODY), p("Visual system, accessibility and responsive behaviour", TABLE_BODY), p("5", TABLE_BODY)],
        [p("Prototype evidence", TABLE_BODY), p("Desktop and mobile screens", TABLE_BODY), p("6-8", TABLE_BODY)],
        [p("Verification and testing", TABLE_BODY), p("Functional checks and usability-test plan", TABLE_BODY), p("9-10", TABLE_BODY)],
        [p("Conclusion and references", TABLE_BODY), p("Lessons learned, limitations and sources", TABLE_BODY), p("11", TABLE_BODY)],
    ]
    contents_table = Table(contents, colWidths=[47 * mm, 102 * mm, 18 * mm], repeatRows=1)
    contents_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), GREEN_DARK),
        ("GRID", (0, 0), (-1, -1), 0.5, LINE),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, PALE]),
        ("ALIGN", (-1, 1), (-1, -1), "CENTER"),
    ]))
    story.append(contents_table)
    story.extend([
        Spacer(1, 8 * mm),
        info_card("Project position", "StockStart is an educational UX prototype. It does not use live prices, connect to a brokerage, execute real trades or provide financial advice. All portfolio actions use simulated money.", accent=AMBER),
        Spacer(1, 5 * mm),
        info_card("Evidence boundary", "The research input is a review of the student's earlier Stock King app, report and sample dataset. No completed interviews or participant usability sessions are claimed in this report. A participant test plan is included for the next iteration.", accent=GREEN),
        PageBreak(),
    ])

    story.extend([
        p("PHASE 1", EYEBROW),
        p("Research and product definition", H1),
        p("Problem", H2),
        p("Beginner stock-market tools often expose many screens, indicators and specialist terms at once. The earlier Stock King application is technically capable, but its seven top-level areas - Watchlist, Stock Scanner, Stock Analysis, Finviz Scanner, News, Calculators and Recorded Data - create a large first-use surface. A beginner may not know where to start or which figures matter for a simple decision.", BODY),
        p("Research approach", H2),
    ])
    research_rows = [
        [p("Evidence source", TABLE_HEAD), p("Observation", TABLE_HEAD), p("StockStart response", TABLE_HEAD)],
        [p("Prior app source audit", TABLE_BODY), p("The watchlist, search, analysis, calculators and records were separated across many tabs.", TABLE_BODY), p("Reduce the main navigation to Home, Discover, Portfolio and Alerts.", TABLE_BODY)],
        [p("Prior project report", TABLE_BODY), p("The intended users were beginner investors, casual market followers and students learning finance.", TABLE_BODY), p("Use plain-language explanations, simulated money and visible risk boundaries.", TABLE_BODY)],
        [p("Prior sample dataset", TABLE_BODY), p("AAPL, NVDA, MSFT and TSLA already supported watchlist and gain calculations.", TABLE_BODY), p("Reuse only non-sensitive sample tickers and mock values as static demonstration data.", TABLE_BODY)],
        [p("Course specification", TABLE_BODY), p("The project must demonstrate the UCD phases and an interactive high-fidelity prototype.", TABLE_BODY), p("Document research, profiles, task flows, sketches, final screens and verification evidence.", TABLE_BODY)],
    ]
    research_table = Table(research_rows, colWidths=[37 * mm, 64 * mm, 66 * mm], repeatRows=1)
    research_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), GREEN_DARK),
        ("GRID", (0, 0), (-1, -1), 0.5, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, PALE]),
    ]))
    story.extend([
        research_table,
        p("Product value", H2),
        bullet("A clear starting point: one dashboard explains what to do next."),
        bullet("Low-risk learning: every purchase is explicitly simulated."),
        bullet("Progressive disclosure: detailed actions appear only after opening a company."),
        bullet("Cross-platform access: the same React Native source works in a browser and on mobile through Expo."),
        p("Success criteria", H2),
        p("For the next participant test, at least 4 of 5 beginners should add a company to the watchlist, complete a simulated purchase and find the updated holding without help. Each participant should also be able to explain that the prices are static and the trade is not real.", BODY),
        PageBreak(),
    ])

    story.extend([
        p("PHASE 2", EYEBROW),
        p("User profiles, requirements and tasks", H1),
        p("The profiles below are proto-personas derived from the prior product scope. They are design hypotheses to be checked in interviews, not representations of completed participant research.", BODY),
        Spacer(1, 3 * mm),
    ])
    persona_one = info_card(
        "Marta - student beginner",
        "<b>Goal:</b> understand a few familiar companies before risking real money.<br/><b>Context:</b> checks the market between classes on a phone.<br/><b>Difficulty:</b> terms such as market capitalisation and P/E ratio feel abstract.<br/><b>Need:</b> short explanations, visible practice labels and a guided next step.",
        accent=LIME,
        width=(CONTENT_W - 7 * mm) / 2,
    )
    persona_two = info_card(
        "Alex - casual market follower",
        "<b>Goal:</b> keep a short list of companies and test simple ideas.<br/><b>Context:</b> uses a laptop at home and a phone while travelling.<br/><b>Difficulty:</b> too many tools make it hard to return to the main task.<br/><b>Need:</b> consistent navigation, clear portfolio feedback and simple alerts.",
        accent=colors.HexColor("#8BBEFF"),
        width=(CONTENT_W - 7 * mm) / 2,
    )
    persona_table = Table([[persona_one, persona_two]], colWidths=[(CONTENT_W - 7 * mm) / 2] * 2, hAlign="LEFT")
    persona_table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (0, 0), 7 * mm),
        ("RIGHTPADDING", (1, 0), (1, 0), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    story.extend([
        persona_table,
        p("Core task scenarios", H2),
    ])
    scenario_rows = [
        [p("Scenario", TABLE_HEAD), p("Steps", TABLE_HEAD), p("Expected feedback", TABLE_HEAD)],
        [p("Follow a company", TABLE_BODY), p("Open Discover -> search or browse -> open company -> read summary -> add to watchlist.", TABLE_BODY), p("A confirmation message appears and the company is visible on Home.", TABLE_BODY)],
        [p("Practise a purchase", TABLE_BODY), p("Open company -> Practice buy -> enter shares -> review cost -> confirm -> open Portfolio.", TABLE_BODY), p("Simulated cash decreases and the holding quantity updates immediately.", TABLE_BODY)],
        [p("Create a price alert", TABLE_BODY), p("Open company -> Set alert -> enter target -> save -> open Alerts.", TABLE_BODY), p("The new condition appears with an on/off switch and Remove action.", TABLE_BODY)],
    ]
    scenario_table = Table(scenario_rows, colWidths=[37 * mm, 80 * mm, 50 * mm], repeatRows=1)
    scenario_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), GREEN_DARK),
        ("GRID", (0, 0), (-1, -1), 0.5, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, PALE]),
    ]))
    story.extend([
        scenario_table,
        p("UX requirements", H2),
        bullet("Use text with colour for gains, losses and status; colour alone must not carry meaning."),
        bullet("Keep touch targets large, keyboard focus visible and controls labelled for assistive technology."),
        bullet("Show exact company, share count and simulated cost before confirmation."),
        bullet("State that market values are demo-only wherever users could mistake them for live data."),
        PageBreak(),
    ])

    story.extend([
        p("PHASE 3", EYEBROW),
        p("Concept, user flow and sketches", H1),
        p("The concept uses progressive disclosure. Home gives orientation, Discover supports comparison, company details contain actions, and Portfolio or Alerts show the result. This reduces the number of simultaneous choices without hiding the outcome.", BODY),
        Spacer(1, 4 * mm),
        FlowDiagram(CONTENT_W),
        p("Figure 1. Main learning flow and low-fidelity screen structure.", CAPTION),
        p("Information architecture", H2),
    ])
    ia_rows = [
        [p("Home", TABLE_HEAD), p("Discover", TABLE_HEAD), p("Portfolio", TABLE_HEAD), p("Alerts", TABLE_HEAD)],
        [p("Portfolio summary<br/>Short watchlist<br/>Learning prompt<br/>Next steps", TABLE_BODY), p("Search<br/>Sector filters<br/>Company list<br/>Company detail", TABLE_BODY), p("Total demo value<br/>Cash balance<br/>Holdings<br/>Profit or loss", TABLE_BODY), p("Saved conditions<br/>Enable or disable<br/>Remove alert<br/>Explanation", TABLE_BODY)],
    ]
    ia_table = Table(ia_rows, colWidths=[CONTENT_W / 4] * 4)
    ia_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), GREEN_DARK),
        ("GRID", (0, 0), (-1, -1), 0.5, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("BACKGROUND", (0, 1), (-1, -1), PALE),
    ]))
    story.extend([
        ia_table,
        p("Design decisions", H2),
        bullet("A four-item navigation remains stable across desktop and mobile."),
        bullet("A stock-detail overlay keeps the user in context while revealing watchlist, practice-buy and alert actions."),
        bullet("The main dashboard limits the initial watchlist to a few familiar companies."),
        bullet("Simple explanations sit next to unfamiliar metrics instead of in a separate glossary."),
        PageBreak(),
    ])

    story.extend([
        p("PHASE 4", EYEBROW),
        p("High-fidelity design system", H1),
        p("StockStart uses a dark green canvas, high-contrast white text and a lime action colour. The style is intentionally educational rather than trading-terminal-like. Cards group related information, while rounded controls and generous spacing support both touch and pointer use.", BODY),
        Spacer(1, 3 * mm),
    ])
    palette_data = [[
        Table([[""], [p("Canvas<br/><b>#07110D</b>", CENTER_SMALL)]], colWidths=[31 * mm], rowHeights=[20 * mm, 12 * mm]),
        Table([[""], [p("Surface<br/><b>#0D1B15</b>", CENTER_SMALL)]], colWidths=[31 * mm], rowHeights=[20 * mm, 12 * mm]),
        Table([[""], [p("Action<br/><b>#B9F36A</b>", CENTER_SMALL)]], colWidths=[31 * mm], rowHeights=[20 * mm, 12 * mm]),
        Table([[""], [p("Positive<br/><b>#69D89C</b>", CENTER_SMALL)]], colWidths=[31 * mm], rowHeights=[20 * mm, 12 * mm]),
        Table([[""], [p("Negative<br/><b>#FF8D8D</b>", CENTER_SMALL)]], colWidths=[31 * mm], rowHeights=[20 * mm, 12 * mm]),
    ]]
    palette = Table(palette_data, colWidths=[33.4 * mm] * 5)
    palette.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 1 * mm),
        ("RIGHTPADDING", (0, 0), (-1, -1), 1 * mm),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    for index, swatch in enumerate([GREEN_DARK, colors.HexColor("#0D1B15"), LIME, colors.HexColor("#69D89C"), colors.HexColor("#FF8D8D")]):
        inner = palette_data[0][index]
        inner.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, 0), swatch),
            ("BOX", (0, 0), (-1, -1), 0.5, LINE),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ]))
    story.extend([
        palette,
        p("Responsive behaviour", H2),
        bullet("Desktop: a persistent left sidebar keeps navigation visible while content uses a wide card grid."),
        bullet("Mobile: navigation moves to a fixed bottom bar and card grids become a single vertical column."),
        bullet("The company overlay scales to the viewport and keeps its own scroll area for smaller screens."),
        p("Accessibility and safety", H2),
    ])
    safety_rows = [
        [p("Principle", TABLE_HEAD), p("Implementation", TABLE_HEAD)],
        [p("Clear status", TABLE_BODY), p("Confirmation messages name the company and action; portfolio values update immediately.", TABLE_BODY)],
        [p("Visible focus and labels", TABLE_BODY), p("Interactive elements use button, tab or switch roles and descriptive accessibility labels.", TABLE_BODY)],
        [p("Error prevention", TABLE_BODY), p("Practice buy is disabled when the amount is zero or exceeds the simulated cash balance.", TABLE_BODY)],
        [p("Financial boundary", TABLE_BODY), p("The app repeatedly identifies static data, simulated money and the absence of financial advice.", TABLE_BODY)],
    ]
    safety = Table(safety_rows, colWidths=[45 * mm, 122 * mm], repeatRows=1)
    safety.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), GREEN_DARK),
        ("GRID", (0, 0), (-1, -1), 0.5, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, PALE]),
    ]))
    story.extend([safety, PageBreak()])

    story.extend([
        p("HIGH-FIDELITY PROTOTYPE", EYEBROW),
        p("Desktop dashboard", H1),
        p("The dashboard answers three questions in one view: what is in the simulated portfolio, which companies are being followed, and what should the learner do next.", BODY),
        *figure(ASSETS / "stockstart-desktop-home.png", "Figure 2. Responsive desktop Home screen with simulated value, watchlist and learning prompts.", 148 * mm),
        info_card("Why this screen matters", "The earlier product exposed many tools at the top level. StockStart instead presents a single orientation screen and moves specialist actions behind company details.", accent=LIME),
        PageBreak(),
    ])

    story.extend([
        p("HIGH-FIDELITY PROTOTYPE", EYEBROW),
        p("Discover and company details", H1),
        p("Discover supports browsing and search without requiring finance knowledge. Opening a company reveals the price, a visual trend, two explained metrics and the actions needed for the core scenarios.", BODY),
        *figure(ASSETS / "stockstart-desktop-detail.png", "Figure 3. NVIDIA company detail opened over the Discover list.", 145 * mm),
        p("Progressive disclosure keeps the company list available in the background while the overlay focuses attention on one decision. Overview, Practice buy and Set alert remain within the same component, reducing navigation changes.", BODY),
        PageBreak(),
    ])

    story.extend([
        p("RESPONSIVE PROTOTYPE", EYEBROW),
        p("Mobile Home and company detail", H1),
        p("On smaller screens the desktop sidebar becomes a bottom navigation bar. The dashboard stacks vertically and the detail overlay uses nearly the full viewport while preserving large controls and readable text.", BODY),
    ])
    mobile_home = image_fit(ASSETS / "stockstart-mobile-home.png", 64 * mm, 142 * mm)
    mobile_detail = image_fit(ASSETS / "stockstart-mobile-detail.png", 64 * mm, 142 * mm)
    mobile_table = Table(
        [[mobile_home, mobile_detail], [p("Figure 4. Mobile Home", CENTER_SMALL), p("Figure 5. Mobile company detail", CENTER_SMALL)]],
        colWidths=[CONTENT_W / 2] * 2,
        hAlign="CENTER",
    )
    mobile_table.setStyle(TableStyle([
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.extend([
        mobile_table,
        Spacer(1, 3 * mm),
        info_card("Cross-platform implementation", "The interface is implemented in React Native with Expo and React Native Web. The same screens, components, state and interaction rules are used for browser, Android and iOS targets.", accent=colors.HexColor("#8BBEFF")),
        PageBreak(),
    ])

    story.extend([
        p("PROTOTYPE VERIFICATION", EYEBROW),
        p("Functional checks", H1),
        p("The static web build was served locally and exercised in an installed desktop browser at 1440 x 1100 and a mobile viewport at 390 x 844. These checks confirm prototype behaviour; they are not a substitute for participant usability testing.", BODY),
    ])
    checks = [
        [p("Check", TABLE_HEAD), p("Expected result", TABLE_HEAD), p("Observed result", TABLE_HEAD), p("Status", TABLE_HEAD)],
        [p("Desktop Home", TABLE_BODY), p("Dashboard and navigation are visible without overlap.", TABLE_BODY), p("Home heading, cards and sidebar rendered cleanly.", TABLE_BODY), p("PASS", TABLE_BODY)],
        [p("Discover", TABLE_BODY), p("All six demo companies can be browsed and opened.", TABLE_BODY), p("Company list and filters loaded; NVIDIA detail opened.", TABLE_BODY), p("PASS", TABLE_BODY)],
        [p("Practice buy", TABLE_BODY), p("Confirming one NVDA share updates the holding.", TABLE_BODY), p("Confirmation appeared and Portfolio changed from 3 to 4 shares.", TABLE_BODY), p("PASS", TABLE_BODY)],
        [p("Price alert", TABLE_BODY), p("Saving an NVDA target creates a visible alert.", TABLE_BODY), p("$130 target appeared in Alerts with switch and Remove control.", TABLE_BODY), p("PASS", TABLE_BODY)],
        [p("Mobile Home", TABLE_BODY), p("Cards stack and bottom navigation remains available.", TABLE_BODY), p("The 390 x 844 viewport rendered without horizontal overflow.", TABLE_BODY), p("PASS", TABLE_BODY)],
        [p("Mobile detail", TABLE_BODY), p("The overlay covers underlying content and remains readable.", TABLE_BODY), p("Corrected overlay rendered above the screen with internal scrolling.", TABLE_BODY), p("PASS", TABLE_BODY)],
    ]
    checks_table = Table(checks, colWidths=[31 * mm, 53 * mm, 65 * mm, 18 * mm], repeatRows=1)
    checks_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), GREEN_DARK),
        ("GRID", (0, 0), (-1, -1), 0.5, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, PALE]),
        ("ALIGN", (-1, 1), (-1, -1), "CENTER"),
        ("TEXTCOLOR", (-1, 1), (-1, -1), GREEN),
    ]))
    story.extend([
        checks_table,
        p("Additional outputs", H2),
        bullet("Expo production web export completed successfully and generated the dist folder."),
        bullet("The prototype source includes a README with browser, phone and static-build commands."),
        bullet("No personal brokerage statements, credentials or account values were copied into StockStart."),
        PageBreak(),
    ])

    story.extend([
        p("USABILITY TEST PLAN", EYEBROW),
        p("Next research iteration", H1),
        p("Recruit five participants who consider themselves beginners or casual market followers. Include both laptop and phone users. Ask participants to think aloud and avoid explaining the interface until a task is complete or the participant is blocked.", BODY),
        p("Test tasks", H2),
        bullet("Find Apple, explain what the page says the company does and add it to the watchlist."),
        bullet("Use $1,000 of simulated cash to practise buying one NVIDIA share, then find the new holding."),
        bullet("Create an NVIDIA alert above $130 and show where it can be disabled or removed."),
        bullet("Explain whether any displayed price is live and whether the purchase used real money."),
        p("Measures", H2),
    ])
    measure_rows = [
        [p("Measure", TABLE_HEAD), p("Record", TABLE_HEAD), p("Target", TABLE_HEAD)],
        [p("Task completion", TABLE_BODY), p("Completed without help, completed with prompt, or not completed.", TABLE_BODY), p("At least 4 of 5 without help for each core task.", TABLE_BODY)],
        [p("Time", TABLE_BODY), p("Seconds from task start to visible confirmation.", TABLE_BODY), p("Median under 60 seconds for watchlist and alert tasks.", TABLE_BODY)],
        [p("Wrong turns", TABLE_BODY), p("Unexpected screens, repeated taps or attempts to use real trading.", TABLE_BODY), p("No repeated wrong turn shared by more than two participants.", TABLE_BODY)],
        [p("Safety understanding", TABLE_BODY), p("Participant explanation of demo data and simulated money.", TABLE_BODY), p("All participants identify both limits correctly.", TABLE_BODY)],
        [p("Confidence", TABLE_BODY), p("One-to-five confidence rating after each task.", TABLE_BODY), p("Median rating of four or higher.", TABLE_BODY)],
    ]
    measures = Table(measure_rows, colWidths=[38 * mm, 72 * mm, 57 * mm], repeatRows=1)
    measures.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), GREEN_DARK),
        ("GRID", (0, 0), (-1, -1), 0.5, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, PALE]),
    ]))
    story.extend([
        measures,
        p("Questions after each task", H2),
        bullet("What did you expect to happen before you pressed the final button?"),
        bullet("Which words or numbers were unclear?"),
        bullet("Where would you look next if you wanted to undo or change the action?"),
        bullet("What makes this feel like practice rather than real trading?"),
        PageBreak(),
    ])

    story.extend([
        p("CONCLUSION", EYEBROW),
        p("Lessons, limitations and references", H1),
        p("StockStart demonstrates that a stock-market learning product can retain useful ideas from a larger application while presenting a much smaller first-use surface. The prototype keeps watchlists, portfolio calculations and alerts, but reorganises them around beginner tasks and explains unfamiliar information at the point of use.", BODY),
        p("The most important design lesson was that feature reduction is not only visual simplification. It also requires a clearer sequence, visible feedback and a strong boundary between education and real financial activity. The largest implementation problem was the stock-detail overlay on the mobile web layout; browser verification exposed the layering issue, and the overlay was changed to a cross-platform positioned surface before the final screenshots were produced.", BODY),
        p("The main limitation is the absence of new participant interviews and usability sessions. The personas and success criteria are therefore hypotheses. The next step is to run the five-participant test, record evidence, revise the interface and repeat the same tasks before treating the design as validated.", BODY),
        p("Deliverables", H2),
        bullet("React Native and Expo project: StockStart folder."),
        bullet("Static browser build: StockStart/dist."),
        bullet("Final UX report: StockStart UCD Project.pdf."),
        p("Run the prototype", H2),
        p("In the StockStart project folder, run <b>npm install</b> once and then <b>npm run web</b>. For a physical phone, run <b>npm start</b> and scan the Expo QR code with Expo Go. The browser build can be regenerated with <b>npm run build:web</b>.", BODY),
        p("References", H2),
        p("[1] Transport and Telecommunication Institute. <i>Projectwork specification</i>. Course assignment document.<br/>[2] Mihailovskis, E. (2026). <i>Stock King Engineering Report</i>. Prior project artifact.<br/>[3] Stock King application source and sample dataset. Prior React Native and Expo project.<br/>[4] Mihailovskis, E. (2026). <i>StockStart React Native prototype</i>. Project source, static build and verification screenshots.", SMALL),
        Spacer(1, 8 * mm),
        info_card("Data and privacy note", "Only non-sensitive sample tickers, mock prices and feature ideas were reused from the older app. Personal financial statements, account exports, credentials and private trading data were excluded.", accent=AMBER),
    ])

    return story


def main() -> None:
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    doc = StockStartDoc(str(OUTPUT))
    doc.build(build_story())
    print(OUTPUT)


if __name__ == "__main__":
    main()
