"""The same table from HOE's XLSX edition, used only to check the PDF reading. Standard library."""
import re
import xml.etree.ElementTree as ET
import zipfile

from hoe.pdf_rows import HEADER

_NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"


def read_rows(path):
    """[[settlement, street, houses, subqueue]] below the header row."""
    with zipfile.ZipFile(path) as book:
        strings = ["".join(t.text or "" for t in item.iter(_NS + "t"))
                   for item in ET.fromstring(book.read("xl/sharedStrings.xml"))]
        sheet = ET.fromstring(book.read("xl/worksheets/sheet1.xml"))
    rows, started = [], False
    for row in sheet.iter(_NS + "row"):
        cells = {}
        for cell in row.findall(_NS + "c"):
            value = cell.find(_NS + "v")
            if value is None:
                continue
            column = re.match("[A-Z]+", cell.get("r")).group()
            cells[column] = strings[int(value.text)] if cell.get("t") == "s" else value.text
        values = [cells.get(column, "") for column in "ABCD"]
        if started and any(values):
            rows.append(values)
        started = started or values[0] == HEADER
    return rows
