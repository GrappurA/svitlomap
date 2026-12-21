"""One page of a ruled table -> rows of cell texts. Pure logic.

A long settlement name is printed over the next column («Березівка (Івано-ФранківськаОТГ)» runs
into the street), so reading by line mixes two cells. The file writes each cell's text in one go,
so characters are cut into runs in their stream order, and a whole run belongs to the column it
starts in. A run ends at a new line, at a step back, and at a jump to another cell's left edge.
"""
BACK = 1.0         # pt the next character may start before the previous one ends
FAR = 4.0          # a gap this wide is always a new cell (spaces are characters)
NEAR = 0.4         # a smaller gap ends the run only at a column's text start
INSET = (0.8, 2.0)  # text starts this far right of a column's border
LINE = 1.0


def column_of(borders, x):
    for index in range(len(borders) - 1):
        if borders[index] <= x < borders[index + 1]:
            return index
    return None


def _starts_cell(borders, x):
    return any(INSET[0] <= x - border <= INSET[1] for border in borders[:-1])


def runs(chars, borders):
    """[(column, top, middle, text)] of one page's characters, in stream order."""
    out, run, previous = [], [], None

    def close():
        if run:
            first = run[0]
            column = column_of(borders, first["x0"] + 0.5)
            if column is not None:
                out.append((column, first["top"], (first["top"] + first["bottom"]) / 2,
                            "".join(c["text"] for c in run)))
            run.clear()

    for char in chars:
        if previous is not None:
            gap = char["x0"] - previous["x1"]
            if (abs(char["top"] - previous["top"]) > LINE or gap < -BACK or gap > FAR
                    or (gap > NEAR and _starts_cell(borders, char["x0"]))):
                close()
        run.append(char)
        previous = char
    close()
    return out


def join_lines(lines):
    """A cell's wrapped lines as one text: «44-» + «Б» and «23/» + «2» are one entry."""
    text = ""
    for line in lines:
        line = line.strip()
        if not line:
            continue
        glued = text.endswith(("-", "/")) and line[:1].isalnum()
        text += line if glued or not text else " " + line
    return " ".join(text.split())


def table_rows(chars, lines, borders):
    """[[cell text] * columns] for every band between two neighbouring horizontal lines.

    lines: y of the table's horizontal rules; borders: x of its vertical rules."""
    lines = sorted(lines)
    bands = [dict() for _ in lines[1:]]
    for column, top, middle, text in runs(chars, borders):
        for index in range(len(bands)):
            if lines[index] <= middle < lines[index + 1]:
                bands[index].setdefault(column, {}).setdefault(round(top), []).append(text)
                break
    rows = []
    for band in bands:
        if not band:
            continue
        rows.append([join_lines("".join(band.get(column, {})[top])
                                for top in sorted(band.get(column, {})))
                     for column in range(len(borders) - 1)])
    return rows
