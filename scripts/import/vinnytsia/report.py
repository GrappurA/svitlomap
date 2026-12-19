"""Coverage report of the Вінниця import, as text. Pure logic.

The launch bar (docs/next-features-plan.md): at most 25% of Вінниця's addressed buildings grey.
"""
from dataclasses import dataclass, field

LAUNCH_BAR = 0.25


@dataclass
class Coverage:
    addressed: int = 0       # Вінниця outlines with addr:street + addr:housenumber
    one: int = 0
    several: int = 0
    street_unmatched: int = 0  # grey: their street is not in VOE's list (or not found)
    house_unlisted: int = 0    # grey: street found, house not in its lists
    by_site: int = 0           # outlines coloured by a named site (any address or none)
    whole_unused: int = 0      # grey houses on a street VOE names whole and also with numbers
    outlines: int = 0          # all Вінниця outlines
    coloured_outlines: int = 0
    stryzhavka: int = 0        # outlines in Стрижавка
    stryzhavka_coloured: int = 0
    stryzhavka_several: int = 0
    stryzhavka_by_address: int = 0
    notes: list = field(default_factory=list)

    @property
    def grey(self):
        return self.addressed - self.one - self.several


def _share(part, whole):
    return f"{part / whole:.1%}" if whole else "-"


def format_report(cov, missing_streets, missed_sites, stryzhavka_missing, ids_ok):
    lines = [
        "Вінниця, addressed buildings (addr:street + addr:housenumber inside the city):",
        f"  {cov.addressed}: one subqueue {cov.one} ({_share(cov.one, cov.addressed)}), "
        f"several {cov.several} ({_share(cov.several, cov.addressed)}), "
        f"grey {cov.grey} ({_share(cov.grey, cov.addressed)})",
        f"  grey because the street is not in VOE's list or not matched: {cov.street_unmatched}; "
        f"street found but house not listed: {cov.house_unlisted}",
        f"  of the latter, on a street VOE also names whole (not used, see city.py): "
        f"{cov.whole_unused}; using it would leave "
        f"{_share(cov.grey - cov.whole_unused, cov.addressed)} grey",
        f"  launch bar: grey at most {LAUNCH_BAR:.0%} -> "
        + ("MET" if cov.addressed and cov.grey / cov.addressed <= LAUNCH_BAR else "NOT MET"),
        f"  all outlines in the city: {cov.outlines}, coloured {cov.coloured_outlines} "
        f"({_share(cov.coloured_outlines, cov.outlines)}); coloured by a named site: {cov.by_site}",
        f"Стрижавка: {cov.stryzhavka} outlines, coloured {cov.stryzhavka_coloured} "
        f"({_share(cov.stryzhavka_coloured, cov.stryzhavka)}), several {cov.stryzhavka_several}, "
        f"by their own addr:street {cov.stryzhavka_by_address}",
        f"  VOE streets with no OSM road within the town: {len(stryzhavka_missing)}"
        + (": " + ", ".join(f"{n} [{k}]" if k else n for n, k in stryzhavka_missing)
           if stryzhavka_missing else ""),
        f"VOE streets (Вінниця) not found in OSM addresses: {len(missing_streets)}",
    ]
    lines += [f"  {name}" + (f" [{kind}]" if kind else "") for name, kind in missing_streets]
    lines.append(f"Named sites not matched to an OSM building by exact name: {len(missed_sites)}")
    seen = []
    for row in missed_sites:
        if row.site not in seen:
            seen.append(row.site)
    lines += [f"  {site}" for site in seen]
    lines += cov.notes
    lines.append("street ids: " + ("all above Lviv's, no collision" if ids_ok else "COLLISION"))
    return "\n".join(lines)
