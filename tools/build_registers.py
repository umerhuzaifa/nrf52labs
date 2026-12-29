#!/usr/bin/env python3
"""Write the register files in docs/js from Nordic's SVD files.

    base=https://raw.githubusercontent.com/NordicSemiconductor/nrfx/v2.11.0/mdk
    curl -fsSLO $base/nrf52833.svd -O $base/nrf52.svd -O $base/nrf52840.svd
    python3 tools/build_registers.py nrf52833.svd nrf52.svd nrf52840.svd

nrf52.svd is the file for the nRF52832.

Keys are short because the file is large: n name, o offset, a access, r reset
value, t text, d array dimensions as [count, stride], f fields as
[name, lowest bit, width, text, [[value, name, text], ...]].

w marks a register where only a written 1 acts and a written 0 changes nothing,
such as DIRSET and DIRCLR. It holds [[name, text], ...] for the written 1: one
entry for all fields, or one per field where they differ. The field values of
these registers say what a bit means when it is read.
"""
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

JS = Path(__file__).resolve().parent.parent / "docs" / "js"
# SVD file: the script to write, and the ending of the names it defines
OUTPUT = {
    "nrf52833.svd": ("registers.js", ""),
    "nrf52.svd": ("registers832.js", "_832"),
    "nrf52840.svd": ("registers840.js", "_840"),
}
ACCESS = {"read-only": "R", "write-only": "W", "read-write": "RW", "read-writeonce": "RW1", "writeonce": "W1"}
# Nordic's product specification says "write '1' to clear", but the file has no mark for it.
ONE_TO_CLEAR = {"RESETREAS", "LATCH"}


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


def written_one(item):
    """What writing a 1 does, when a written 0 has no effect. Otherwise an empty list."""
    name = item.findtext("name")
    found, fields = [], sorted(item.iter("field"), key=lambda f: bit_span(f)[0])
    for field in fields:
        groups = list(field.iter("enumeratedValues"))
        write = [g for g in groups if g.findtext("usage") == "write"]
        if name in ("POWERSET", "POWERCLR"):
            write = groups
        elif len(groups) < 2 or not write:
            continue
        values = [v for g in write for v in g.iter("enumeratedValue")]
        if len(values) != 1 or number(values[0].findtext("value")) != 1 or bit_span(field)[1] != 1:
            sys.exit(f"{name}: a write value this tool does not know")
        text = clean(values[0].findtext("description"))
        text = re.sub(r"^Write:\s*(a '1' )?|; a '0' has no effect$| on writing '1'$", "", text)
        found.append([values[0].findtext("name"), text[0].upper() + text[1:]])
    if found and len(found) != len(fields):
        sys.exit(f"{name}: only some fields have a write value")
    if not found and (item.findtext("modifiedWriteValues") == "oneToClear" or name in ONE_TO_CLEAR):
        return [["Clear", "Clears this flag"]]
    return found[:1] if all(f == found[0] for f in found) else found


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
        written = written_one(item)
        if written:
            entry["w"] = written
        yield entry


def main(svd):
    target, ending = OUTPUT[Path(svd).name]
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
    (JS / target).write_text(
        f"/* Register descriptions derived from {Path(svd).name} (Nordic nrfx MDK).\n"
        f"{licence}\n*/\nwindow.NRF_INSTANCES{ending}={compact(instances)};\nwindow.NRF_REGS{ending}={{\n{body}\n}};\n",
        encoding="utf-8",
    )
    print(f"{target}: {sum(map(len, registers.values()))} registers")


if __name__ == "__main__":
    if len(sys.argv) < 2 or any(Path(a).name not in OUTPUT for a in sys.argv[1:]):
        sys.exit(__doc__)
    for svd in sys.argv[1:]:
        main(svd)
