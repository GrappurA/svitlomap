"""Writes the lists of grey houses to look up by hand into docs/grey-houses/. No network.

Run from the project root:
    ./.venv/Scripts/python -X utf8 scripts/grey_houses/export.py
"""
from lists import write

import from_lviv as lviv
import from_others as others
import from_vinnytsia as vinnytsia

if __name__ == "__main__":
    write("lviv.csv", lviv.rows())
    todo, later, left_out = vinnytsia.rows()
    write("vinnytsia.csv", todo)
    write("vinnytsia-emergency.csv", later)
    print("vinnytsia left out, buildings:", left_out)
    write("khmelnytskyi-streets.csv", others.khmelnytskyi())
    write("poltava-streets.csv", others.poltava())
