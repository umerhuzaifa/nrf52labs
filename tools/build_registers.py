#!/usr/bin/env python3
"""Write docs/js/registers.js from Nordic's nrf52833.svd.

    curl -fsSLO https://raw.githubusercontent.com/NordicSemiconductor/nrfx/v2.11.0/mdk/nrf52833.svd
    python3 tools/build_registers.py nrf52833.svd

Keys are short because the file is large: n name, o offset, a access, r reset
value, t text, d array dimensions as [count, stride], f fields as
[name, lowest bit, width, text, [[value, name, text], ...]].
"""
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

TARGET = Path(__file__).resolve().parent.parent / "docs" / "js" / "registers.js"
ACCESS = {"read-only": "R", "write-only": "W", "read-write": "RW", "read-writeonce": "RW1", "writeonce": "W1"}


def number(text):
    return int(text, 0) if text else 0


def clean(text):
    text = re.sub(r"^Description (cluster|collection):\s*", "", text or "")
    return re.sub(r"\s+", " ", text).strip()


def bit_span(field):
    if field.find("bitRange") is not None:
        high, low = map(int, re.findall(r"\d+", field.findtext("bitRange")))
        return low, high - low + 1
    if field.find("lsb") is not None:
        low = number(field.findtext("lsb"))
        return low, number(field.findtext("msb")) - low + 1
    return number(field.findtext("bitOffset")), number(field.findtext("bitWidth"))


def read_field(field):
    groups = list(field.iter("enumeratedValues"))
    values = [
        [number(v.findtext("value")), v.findtext("name"), clean(v.findtext("description"))]
        for g in groups
        if not (g.findtext("usage") == "write" and len(groups) > 1)
        for v in g.iter("enumeratedValue")
    ]
    low, width = bit_span(field)
    entry = [field.findtext("name"), low, width, clean(field.findtext("description"))]
    return entry + [values] if values else entry


def read_registers(parent, default_reset, prefix="", base=0, dims=()):
    for item in parent:
        if item.tag not in ("register", "cluster"):
            continue
        name = item.findtext("name").replace("[%s]", "[m]" if dims else "[n]").replace("%s", "n")
        count = number(item.findtext("dim"))
        own = dims + (([count, number(item.findtext("dimIncrement"))],) if count else ())
        offset = base + number(item.findtext("addressOffset"))
        if item.tag == "cluster":
            yield from read_registers(item, default_reset, f"{prefix}{name}.", offset, own)
            continue
        reset = item.findtext("resetValue")
        entry = {
            "n": prefix + name,
            "o": offset,
            "a": ACCESS[item.findtext("access") or "read-write"],
            "r": number(reset) if reset is not None else default_reset,
            "t": clean(item.findtext("description")),
        }
        if own:
            entry["d"] = list(own)
        fields = sorted((read_field(f) for f in item.iter("field")), key=lambda f: f[1])
        if fields:
            entry["f"] = fields
        yield entry


def main(svd):
    root = ET.parse(svd).getroot()
    reset = number(root.findtext("resetValue"))
    registers, instances = {}, []
    for p in root.iter("peripheral"):
        name, irq = p.findtext("name"), p.find("interrupt")
        instances.append([name, number(p.findtext("baseAddress")), p.get("derivedFrom") or name,
                          int(irq.findtext("value")) if irq is not None else None])
        if not p.get("derivedFrom") and p.find("registers") is not None:
            registers[name] = sorted(read_registers(p.find("registers"), reset), key=lambda r: r["o"])
    parent = {i[0]: i[2] for i in instances}
    for i in instances:
        while i[2] not in registers:
            i[2] = parent[i[2]]

    licence = clean(root.findtext("licenseText")).replace("\\n", "\n")
    compact = lambda value: json.dumps(value, separators=(",", ":"), ensure_ascii=False)
    body = ",\n".join(f"{json.dumps(k)}:[" + ",\n".join(map(compact, v)) + "]" for k, v in registers.items())
    TARGET.write_text(
        "/* Register descriptions derived from nrf52833.svd (Nordic nrfx MDK).\n"
        f"{licence}\n*/\nwindow.NRF_INSTANCES={compact(instances)};\nwindow.NRF_REGS={{\n{body}\n}};\n",
        encoding="utf-8",
    )
    print(f"wrote {sum(map(len, registers.values()))} registers")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
