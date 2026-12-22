"""How far the non-household list agrees with the household list. Pure logic.

Only houses both lists name are compared. «Agrees»: every subqueue the non-household list gives
the house is one the household list gives it too."""


def agreement(households, others):
    """{shared, same, within, overlap, other} from two rows.house_queues() results."""
    shared = households.keys() & others.keys()
    out = {"shared": len(shared), "same": 0, "within": 0, "overlap": 0, "other": 0}
    for slot in shared:
        ours, theirs = households[slot], others[slot]
        out["same"] += ours == theirs
        out["within"] += theirs <= ours
        out["overlap"] += bool(theirs & ours)
        out["other"] += not theirs & ours
    return out
