from html.parser import HTMLParser
from pathlib import Path
import re
import unittest
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
GITHUB = "https://github.com/kmzentral-hash/"
PROJECTS = (
    ("01", "1", "UpdatePilot AI", "UpdatePilot-AI", "v1.0.0-rc1"),
    ("02", "2", "PerformancePilot AI", "PerformancePilot-AI", "v0.1.0 · Windows-Vorschau"),
    ("03", "3", "BackupPilot AI", "BackupPilot-AI", "Quellcode · kein GitHub-Release"),
    ("04", "5", "BelegFlow AI", "BelegFlow-AI", "v1.0.0-rc2"),
)
REPO_URLS = {GITHUB + repo for _, _, _, repo, _ in PROJECTS}


class Parser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.links = []
        self.robots = []
        self.cards = []
        self._card = None
        self._field = None

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        classes = values.get("class", "").split()
        if "id" in values:
            self.ids.append(values["id"])
        for attr in ("href", "src"):
            if attr in values:
                self.links.append((tag, attr, values[attr]))
        if tag == "meta" and values.get("name") == "robots":
            self.robots.extend(value.strip() for value in values.get("content", "").split(","))
        if tag == "article" and "project" in classes:
            self._card = {"number": "", "title": "", "status": "", "links": []}
        if self._card is None:
            return
        if tag == "h3":
            self._field = "title"
        elif tag == "span" and "num" in classes:
            self._field = "number"
        elif tag == "span" and "status" in classes:
            self._field = "status"
        elif tag == "a":
            self._card["links"].append(values.get("href"))

    def handle_data(self, data):
        if self._card is not None and self._field is not None:
            self._card[self._field] += data

    def handle_endtag(self, tag):
        if tag == "article" and self._card is not None:
            self.cards.append(self._card)
            self._card = None
        if tag in {"h3", "span", "article"}:
            self._field = None


def parse(path):
    parser = Parser()
    parser.feed(path.read_text(encoding="utf-8"))
    return parser


class SiteTests(unittest.TestCase):
    def test_links_and_ids(self):
        for file in ROOT.glob("*.html"):
            page = parse(file)
            self.assertEqual(len(page.ids), len(set(page.ids)), file.name)
            for tag, attr, value in page.links:
                url = urlsplit(value)
                if url.scheme or url.netloc:
                    self.assertIn(value, REPO_URLS)
                    self.assertEqual((tag, attr), ("a", "href"))
                    continue
                target = file.parent / url.path if url.path else file
                self.assertTrue(target.is_file(), value)
                if url.fragment:
                    self.assertIn(url.fragment, parse(target).ids, value)

    def test_no_external_assets(self):
        for file in ROOT.glob("*.html"):
            for tag, attr, value in parse(file).links:
                remote = urlsplit(value)
                if not (tag == "a" and attr == "href"):
                    self.assertFalse(remote.scheme or remote.netloc, value)

    def test_public_portfolio_has_exactly_the_four_verified_entries(self):
        page = parse(ROOT / "index.html")
        self.assertEqual(page.cards, [
            {"number": number, "title": title, "status": status, "links": [GITHUB + repo]}
            for number, _, title, repo, status in PROJECTS
        ])
        self.assertIn(("a", "href", "repo.html"), page.links)

    def test_repository_overview_agrees_and_keeps_belegflow_anchor(self):
        path = ROOT / "repo.html"
        html = path.read_text(encoding="utf-8")
        page = parse(path)
        self.assertCountEqual(
            [value for tag, attr, value in page.links if value in REPO_URLS],
            REPO_URLS,
        )
        self.assertNotIn("4", page.ids)
        for number, anchor, title, repo, status in PROJECTS:
            with self.subTest(repo=repo):
                self.assertRegex(
                    html, rf'<p id="{anchor}">{re.escape(number + " · " + title + " · " + status)} · '
                    rf'<a href="{re.escape(GITHUB + repo)}"',
                )

    def test_count_removed_product_and_draft_metadata(self):
        unsupported = re.compile(r"(?:local|lum(?:os)?)[\s_-]*office", re.IGNORECASE)
        for path in ROOT.glob("*.html"):
            self.assertNotRegex(path.read_text(encoding="utf-8"), unsupported, path.name)
        for name, count in (("index.html", "Vier eigenständige Projekte"), ("repo.html", "Die vier Projekte")):
            path = ROOT / name
            self.assertIn(count, path.read_text(encoding="utf-8"))
            self.assertCountEqual(parse(path).robots, ["noindex", "nofollow"])


if __name__ == "__main__":
    unittest.main()
