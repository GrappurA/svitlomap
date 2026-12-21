"""Coverage report of such an import, as text. Pure logic. The bar: at most 25% grey."""

BAR = 0.25


def _share(part, whole):
    return f"{part / whole:.1%}" if whole else "-"


def _line(name, t):
    return (f"  {name}: {t.addressed} addressed, one {t.one} ({_share(t.one, t.addressed)}), "
            f"several {t.several} ({_share(t.several, t.addressed)}), "
            f"grey {t.grey} ({_share(t.grey, t.addressed)}: street {t.no_street}, house {t.no_house})")


def _top(title, counter, limit):
    lines = [f"{title} ({sum(counter.values())} buildings, {len(counter)} streets):"]
    return lines + [f"  {n:5d}  {settlement}: {street}"
                    for (settlement, street), n in counter.most_common(limit)]


def format_report(cov, main, limit=60):
    total = cov.total
    lines = ["Addressed buildings by settlement:"]
    lines += [_line(name, t) for name, t in
              sorted(cov.settlements.items(), key=lambda kv: -kv[1].addressed)]
    lines += [_line("ALL", total),
              f"bar: grey at most {BAR:.0%} -> "
              + ("MET" if total.addressed and total.grey / total.addressed <= BAR else "NOT MET"),
              f"all outlines in the box: {cov.outlines}, coloured {cov.coloured} "
              f"({_share(cov.coloured, cov.outlines)})"]
    lines += _top("Grey, street not in the settlement's list or not matched", cov.missed_streets, limit)
    lines += _top("Grey, house not listed on a matched street", cov.missed_houses, 15)
    return "\n".join(lines)
