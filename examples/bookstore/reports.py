import pricing
import events


def summary():
    return pricing.display(sum(events.sales))
