import storage
import events


def reserve(title):
    amount = storage.stock.pop(title)
    events.sales.append(amount)
    return amount
