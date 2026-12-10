from html.parser import HTMLParser
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class ContactFormParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.form = None
        self.fields = {}

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "form" and values.get("id") == "contact":
            self.form = values
        elif self.form is not None and tag in {"select", "textarea", "input"}:
            field_id = values.get("id")
            if field_id:
                self.fields[field_id] = values


class ContactFormTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = (ROOT / "index.html").read_text(encoding="utf-8")
        cls.parser = ContactFormParser()
        cls.parser.feed(cls.html)
        cls.script = (ROOT / "assets" / "main.js").read_text(encoding="utf-8")

    def test_form_posts_named_fields_to_user_supplied_formspree_endpoint(self):
        self.assertIsNotNone(self.parser.form)
        self.assertEqual(self.parser.form.get("action"), "https://formspree.io/f/xgayorvl")
        self.assertEqual(self.parser.form.get("method"), "POST")
        email = self.parser.fields["contact-email"]
        self.assertEqual(email.get("name"), "email")
        self.assertEqual(email.get("type"), "email")
        self.assertEqual(email.get("autocomplete"), "email")
        self.assertIn("required", email)
        self.assertEqual(
            email.get("aria-describedby"),
            "contact-email-help contact-email-error",
        )
        self.assertEqual(self.html.count('name="email"'), 1)
        self.assertIn('<label for="contact-email">', self.html)
        self.assertIn(
            '<p id="contact-email-error" class="field-error" role="alert" hidden></p>',
            self.html,
        )
        self.assertEqual(self.parser.fields["topic"].get("name"), "topic")
        self.assertEqual(self.parser.fields["message"].get("name"), "message")

    def test_submission_uses_ajax_and_local_draft_remains_separate(self):
        self.assertIn("form.addEventListener('submit'", self.script)
        self.assertIn("await fetch(form.action", self.script)
        self.assertIn("body: new FormData(form)", self.script)
        self.assertIn("Ihre Eingaben bleiben erhalten", self.script)
        self.assertEqual(self.script.count("form.reset()"), 1)
        self.assertIn("document.querySelector('#prepare').addEventListener('click'", self.script)
        self.assertIn("Anfrage lokal vorbereitet. Es wurde nichts versendet.", self.script)
        self.assertIn("Formspree hat die Anfrage angenommen. Die E-Mail-Zustellung ist damit nicht bestätigt.", self.script)
        self.assertIn("Beim Absenden werden E-Mail-Adresse, Projektbereich und Nachricht", self.html)


if __name__ == "__main__":
    unittest.main()
