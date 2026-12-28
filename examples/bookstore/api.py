"""HTTP handlers for the storefront."""
import catalog
import orders


def browse():
    return catalog.books()


def checkout(title):
    return orders.reserve(title)
