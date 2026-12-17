import csv
import html.parser
import io
import json
import re
import sys
from pathlib import Path

MAX_TEXT_CHARACTERS = 2_000_000


class ExtractionError(Exception):
    pass


class HtmlTextExtractor(html.parser.HTMLParser):
    BLOCK_TAGS = {"address", "article", "br", "div", "h1", "h2", "h3", "h4", "li", "p", "section", "tr"}
    HIDDEN_TAGS = {"script", "style", "noscript"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.hidden_depth = 0

    def handle_starttag(self, tag, attrs):
        if tag in self.HIDDEN_TAGS:
            self.hidden_depth += 1
        elif not self.hidden_depth and tag in self.BLOCK_TAGS:
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if tag in self.HIDDEN_TAGS and self.hidden_depth:
            self.hidden_depth -= 1
        elif not self.hidden_depth and tag in self.BLOCK_TAGS:
            self.parts.append("\n")

    def handle_data(self, data):
        if not self.hidden_depth:
            self.parts.append(data)


def normalize_text(text):
    text = text.replace("\x00", "")
    text = re.sub(r"[\t\f\v ]+", " ", text)
    text = re.sub(r" *\n *", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = text.strip()
    if not text:
        raise ExtractionError("No selectable text was found in this document. Scanned PDFs need OCR first.")
    truncated = len(text) > MAX_TEXT_CHARACTERS
    if truncated:
        text = text[:MAX_TEXT_CHARACTERS]
    return text, truncated


def extract_pdf(data):
    from pypdf import PdfReader

    try:
        reader = PdfReader(io.BytesIO(data), strict=False)
    except Exception as error:
        raise ExtractionError("This PDF could not be opened. Check that it is a valid PDF file.") from error
    if reader.is_encrypted:
        try:
            if reader.decrypt("") == 0:
                raise ExtractionError("Password-protected PDFs are not supported yet.")
        except ExtractionError:
            raise
        except Exception as error:
            raise ExtractionError("Password-protected PDFs are not supported yet.") from error
    page_text = []
    extracted_bodies = []
    failed_pages = 0
    for page_number, page in enumerate(reader.pages, start=1):
        extracted = ""
        try:
            extracted = page.extract_text() or ""
        except Exception:
            failed_pages += 1
        if not extracted.strip():
            try:
                extracted = page.extract_text(extraction_mode="layout") or ""
            except Exception:
                pass
        if not extracted.strip():
            try:
                parts = []

                def visitor_text(text, _cm, _tm, _font, _size):
                    if text:
                        parts.append(text)

                page.extract_text(visitor_text=visitor_text)
                extracted = "".join(parts)
            except Exception:
                pass
        extracted_bodies.append(extracted)
        page_text.append(f"[Page {page_number}]\n{extracted}".strip())
    if not any(text.strip() for text in extracted_bodies) and failed_pages:
        raise ExtractionError("pypdf could not decode the text on this PDF. Try re-saving it as a new PDF or DOCX.")
    if not any(text.strip() for text in extracted_bodies):
        raise ExtractionError("No selectable text was found in this PDF. Scanned PDFs need OCR before upload.")
    text, truncated = normalize_text("\n\n".join(page_text))
    return text, len(reader.pages), truncated, failed_pages


def extract_docx(data):
    from docx import Document

    try:
        document = Document(io.BytesIO(data))
    except Exception as error:
        raise ExtractionError("This Word file could not be opened. Try saving it as .docx.") from error
    content = [paragraph.text for paragraph in document.paragraphs if paragraph.text.strip()]
    for section in document.sections:
        for header in (section.header, section.first_page_header, section.even_page_header):
            content.extend(paragraph.text for paragraph in header.paragraphs if paragraph.text.strip())
        for footer in (section.footer, section.first_page_footer, section.even_page_footer):
            content.extend(paragraph.text for paragraph in footer.paragraphs if paragraph.text.strip())
    for table in document.tables:
        for row in table.rows:
            cells = [cell.text.strip() for cell in row.cells]
            if any(cells):
                content.append(" | ".join(cells))
    text, truncated = normalize_text("\n".join(content))
    return text, None, truncated, 0


def extract_text_file(data, extension):
    try:
        text = data.decode("utf-8-sig")
    except UnicodeDecodeError:
        try:
            text = data.decode("cp1252")
        except UnicodeDecodeError as error:
            raise ExtractionError("This text file encoding is not supported. Save it as UTF-8.") from error

    if extension == ".html":
        parser = HtmlTextExtractor()
        parser.feed(text)
        text = "".join(parser.parts)
    elif extension == ".json":
        try:
            text = json.dumps(json.loads(text), ensure_ascii=False, indent=2)
        except json.JSONDecodeError as error:
            raise ExtractionError("This JSON file is not valid JSON.") from error
    elif extension == ".csv":
        try:
            rows = csv.reader(io.StringIO(text))
            text = "\n".join(" | ".join(cell.strip() for cell in row) for row in rows)
        except csv.Error as error:
            raise ExtractionError("This CSV file could not be read.") from error
    text, truncated = normalize_text(text)
    return text, None, truncated, 0


def main():
    if len(sys.argv) != 2:
        raise ExtractionError("A file extension is required.")
    extension = sys.argv[1].lower()
    data = sys.stdin.buffer.read()
    if not data:
        raise ExtractionError("The uploaded document is empty.")
    if extension == ".pdf":
        text, pages, truncated, failed_pages = extract_pdf(data)
    elif extension == ".docx":
        text, pages, truncated, failed_pages = extract_docx(data)
    elif extension in {".txt", ".md", ".csv", ".json", ".html"}:
        text, pages, truncated, failed_pages = extract_text_file(data, extension)
    elif extension == ".doc":
        raise ExtractionError("Legacy .doc files are not supported. Save the document as .docx and upload it again.")
    else:
        raise ExtractionError("Unsupported format. Use PDF, DOCX, TXT, MD, CSV, JSON, or HTML.")
    print(json.dumps({"text": text, "pages": pages, "characters": len(text), "truncated": truncated, "failed_pages": failed_pages}, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except ExtractionError as error:
        print(json.dumps({"error": str(error)}, ensure_ascii=False))
        sys.exit(2)
    except ModuleNotFoundError as error:
        package = "pypdf" if "pypdf" in str(error) else "python-docx"
        print(json.dumps({"error": f"Missing Python package: install requirements.txt (missing {package})."}))
        sys.exit(3)
    except Exception:
        print(json.dumps({"error": "Document extraction failed. Check the file format and try again."}))
        sys.exit(1)
