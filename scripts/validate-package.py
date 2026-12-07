#!/usr/bin/env python3
"""Validate an unmodified public export and its offline update-state behavior.

Run `python3 scripts/validate-package.py` in the public distribution. This is also
the GitHub Actions check; it needs no private source or third-party dependency.
— GPT-6.1 Sol
"""
import hashlib
from html.parser import HTMLParser
import importlib.util
import json
from pathlib import Path
import posixpath
import re
import struct
import subprocess
import sys
import tempfile
from urllib.parse import unquote, urlsplit

sys.dont_write_bytecode = True


def validate(root: Path) -> dict:
    """Check the complete shipped tree, links, metadata and update helper. — GPT-6.1 Sol"""
    manifest = json.loads((root / "export-manifest.json").read_text())
    expected = manifest["files_sha256"]
    actual = {str(p.relative_to(root)) for p in root.rglob("*") if p.is_file()
              and ".git" not in p.relative_to(root).parts and "__pycache__" not in p.relative_to(root).parts}
    assert actual == set(expected) | {"export-manifest.json"}, "Missing or unexpected exported files"
    for name, digest in expected.items():
        assert not Path(name).is_absolute() and ".." not in Path(name).parts
        data = (root / name).read_bytes()
        assert hashlib.sha256(data).hexdigest() == digest, f"Changed export: {name}"
        if name.endswith(".png"):
            assert name == "docs/social-card.png", "Unexpected binary asset"
            assert data[:8] == b"\x89PNG\r\n\x1a\n", "Invalid social card PNG"
            assert struct.unpack(">II", data[16:24]) == (1200, 630), "Incorrect social card crop"
            offset = 8
            while offset < len(data):
                size = struct.unpack(">I", data[offset:offset + 4])[0]
                kind = data[offset + 4:offset + 8]
                assert kind not in {b"tEXt", b"zTXt", b"iTXt", b"eXIf", b"tIME"}, "Private or variable image metadata"
                offset += size + 12
                if kind == b"IEND":
                    break
            assert offset == len(data), "Invalid PNG chunk boundaries"
            continue
        text = data.decode()
        # Literal paths and credentials are forbidden; Ethan's public template identity is intentional.
        for pattern in [r"/" + r"Users/[A-Za-z]", r"https?://(?:local" r"host|127\.0\.0\.1)",
                        r"gh[pousr]_[A-Za-z0-9]{16,}", r"sk-[A-Za-z0-9]{20,}",
                        r"-----BEGIN (?:RSA |OPENSSH )?PRIVATE KEY-----",
                        r"\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b"]:
            assert not re.search(pattern, text), f"Private-data shape in {name}"
    skill = (root / "SKILL.md").read_text()
    assert re.search(r"^name: whats-next$", skill, re.M)
    assert re.search(r"^description: .+", skill, re.M)
    metadata = (root / "agents/openai.yaml").read_text()
    assert 'display_name: "What’s Next"' in metadata and "$whats-next" in metadata
    update_config = json.loads((root / "skill-update.json").read_text())
    assert update_config == {"repository": "https://github.com/EthanSK/whats-next", "branch": "main", "path": ".", "distribution": "git-or-copy"}
    link_count = validate_links(root, expected)
    update_checks = validate_updates(root)
    for name, digest in expected.items():
        assert hashlib.sha256((root / name).read_bytes()).hexdigest() == digest, "Update check changed the package"
    return {"exported_files": len(expected), "local_links": link_count, "update_checks": update_checks}


def validate_links(root: Path, files: dict) -> int:
    """Check Markdown and actual HTML local destinations in the export. — GPT-6.1 Sol"""
    count = 0
    for name in files:
        if not name.endswith((".md", ".html")):
            continue
        text = (root / name).read_text()
        if name.endswith(".md"):
            links = re.findall(r"\[[^\]]+\]\(([^)]+)\)", text)
        elif name.endswith(".html"):
            parser = PageLinks()
            parser.feed(text)
            assert parser.has_lang and parser.has_title and parser.has_viewport, f"Incomplete HTML metadata: {name}"
            if name == "docs/index.html":
                for key in ("og:title", "og:description", "twitter:title", "twitter:description"):
                    assert parser.metadata.get(key), f"Missing social metadata: {key}"
                for key in ("og:image", "twitter:image"):
                    assert parser.metadata.get(key) == "https://ethansk.github.io/whats-next/social-card.png", f"Incorrect social image: {key}"
                assert parser.metadata.get("twitter:card") == "summary_large_image"
                assert "docs/social-card.png" in files, "Missing social card"
            links = parser.links
        else:
            continue
        for destination in links:
            parsed = urlsplit(destination)
            if parsed.scheme or parsed.netloc or destination.startswith("mailto:"):
                continue
            path = unquote(parsed.path)
            if path.startswith("/whats-next/"):
                target = "docs/" + path.removeprefix("/whats-next/")
            elif path.startswith("/"):
                raise AssertionError(f"Site link escapes its Pages base path: {destination}")
            elif path:
                target = posixpath.normpath(posixpath.join(posixpath.dirname(name), path))
            else:
                target = name
            if target.endswith("/"):
                target += "index.html"
            assert target in files, f"Broken link in {name}: {destination}"
            if name.endswith(".html") and Path(target).suffix in {".css", ".js"}:
                assert parsed.query == "v=" + files[target][:12], f"Stale asset version in {name}: {destination}"
            if parsed.fragment:
                document = (root / target).read_text()
                headings = re.findall(r"^#+ (.+)$", document, re.M)
                anchors = {re.sub(r"[^\w\- ]", "", h.lower()).replace(" ", "-") for h in headings}
                anchors.update(re.findall(r'\bid=["\x27]([^"\x27]+)', document))
                assert parsed.fragment in anchors, f"Missing fragment in {name}: {destination}"
            count += 1
    return count


def validate_updates(root: Path) -> int:
    """Exercise leases and approval fences without network or skill writes. — GPT-6.1 Sol"""
    spec = importlib.util.spec_from_file_location("shipped_updates", root / "scripts/skill-update-state.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    with tempfile.TemporaryDirectory() as tmp:
        database = Path(tmp) / "state.sqlite3"
        identity = "fixture-install"
        first = module.operate(database, identity, "claim", now=100)
        assert first["status"] == "claimed"
        assert module.operate(database, identity, "claim", now=101)["status"] == "busy"
        rejected = False
        try:
            module.operate(database, identity, "finish", token=first["token"], outcome="updated", revision="revision-b", now=102)
        except ValueError:
            rejected = True
        assert rejected, "An update was accepted without a recorded approved offer"
        module.operate(database, identity, "finish", token=first["token"], outcome="available", revision="revision-b", now=103)
        assert module.operate(database, identity, "claim", now=104)["status"] == "not_due"
        approved = module.operate(database, identity, "claim", approved_revision="revision-b", now=105)
        module.operate(database, identity, "finish", token=approved["token"], outcome="updated", revision="revision-b", now=106)
        module.operate(database, identity, "disable", now=107)
        assert module.operate(database, identity, "claim", now=900000)["status"] == "disabled"
        module.operate(database, identity, "enable", now=900001)
        import os
        env = dict(os.environ, XDG_STATE_HOME=str(Path(tmp) / "cli-state"))
        result = subprocess.run([sys.executable, str(root / "scripts/skill-update-state.py"), "claim", "--skill-dir", str(root)], env=env, check=True, capture_output=True, text=True)
        assert json.loads(result.stdout)["status"] == "claimed"
    return 7


class PageLinks(HTMLParser):
    """Collect static asset/navigation links and minimum document metadata. — GPT-6.1 Sol"""
    def __init__(self) -> None:
        super().__init__()
        self.links = []
        self.has_lang = False
        self.has_title = False
        self.has_viewport = False
        self.metadata = {}

    def handle_starttag(self, tag: str, attrs: list) -> None:
        values = dict(attrs)
        self.has_lang |= tag == "html" and bool(values.get("lang"))
        self.has_title |= tag == "title"
        self.has_viewport |= tag == "meta" and values.get("name") == "viewport"
        if tag == "meta" and (values.get("property") or values.get("name")):
            self.metadata[values.get("property") or values.get("name")] = values.get("content", "")
        for attribute in ("href", "src"):
            if values.get(attribute):
                is_asset = tag in {"script", "img"} or (tag == "link" and values.get("rel") in {"stylesheet", "preload", "modulepreload", "icon"})
                if is_asset:
                    assert urlsplit(values[attribute]).scheme in {"", "data"} and not values[attribute].startswith("//"), "External runtime asset"
                self.links.append(values[attribute])


if __name__ == "__main__":
    print(json.dumps(validate(Path(__file__).resolve().parent.parent), indent=2))
