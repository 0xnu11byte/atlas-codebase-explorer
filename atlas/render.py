import json
from pathlib import Path


def page(data):
    def asset(name):
        return Path(__file__).with_name(name).read_text(encoding="utf-8")

    return (asset("template.htm").replace("/*STYLE*/", asset("style.css"))
            .replace("/*SCRIPT*/", asset("graph.js") + "\n" + asset("app.js"))
            .replace("/*DATA*/", json.dumps(data).replace("<", r"\u003c")))
