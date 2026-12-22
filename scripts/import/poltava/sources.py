"""The form's lists and answers, as cached. Reads files, never asks."""
import json

from poltava.answers import resolve
from poltava.config import FORM_NAMES, MAIN
from poltava.form import Form, Missing
from poltava.form_match import street_index


def form_indexes(lookup):
    """{settlement (the list's name): (form city id, street index)}."""
    def read(name):
        return json.loads((lookup / f"{name}.json").read_text(encoding="utf-8"))

    ids = {}
    for item in read("cities"):
        kind, _, name = item["instance_name"].partition(" ")
        ids[FORM_NAMES.get(name, name)] = item["instance_id"]
    out = {MAIN: (ids[MAIN], street_index(read("streets")))}
    for name, streets in read("village-streets").items():
        place = FORM_NAMES.get(name, name)
        out[place] = ids[place], street_index(streets)
    return out


def cached_results(lookup, addresses):
    """answers.resolve() of every grey address from the cache alone; "not asked" where it lacks one."""
    indexes, form, out = form_indexes(lookup), Form(lookup / "raw"), []
    for address in addresses:
        city_id, index = indexes.get(address["settlement"], (None, None))
        try:
            out.append(resolve(address, index, lambda street: form.houses(city_id, street),
                               lambda street, house: form.answer(city_id, street, house)))
        except Missing:
            out.append({"status": "not asked", "subqueue": None, "street": None, "match": None,
                        "asked": []})
    return out
