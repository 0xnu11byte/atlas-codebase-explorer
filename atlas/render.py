from html import escape


def page(data):
    return "<!doctype html><title>Atlas</title><h1>" + escape(data["name"]) + "</h1>"
