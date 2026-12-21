"""Where the PDF reading and HOE's XLSX edition differ. Pure logic."""


def differences(pdf_rows, xlsx_rows):
    """[(row number, pdf cells, xlsx cells)], ignoring spaces and line breaks."""
    if len(pdf_rows) != len(xlsx_rows):
        raise ValueError(f"row counts differ: PDF {len(pdf_rows)}, XLSX {len(xlsx_rows)}")

    def plain(cells):
        return ["".join(c.split()) for c in cells]

    return [(i, a, b) for i, ((_, a), b) in enumerate(zip(pdf_rows, xlsx_rows))
            if plain(a) != plain(b)]
