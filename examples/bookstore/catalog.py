import storage
import pricing


def books():
    return {title: pricing.display(amount) for title, amount in storage.stock.items()}
