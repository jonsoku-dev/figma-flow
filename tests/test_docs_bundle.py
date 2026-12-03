import hashlib
from pathlib import Path
import re
import unittest
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
BUNDLE = ROOT / 'library' / 'docs-site'
SITE = ROOT / 'docs' / 'site'
AUDIENCES = ('user', 'dev')
LOCALES = {'ko': '', 'ja': 'ja/'}
INDEX_LINK = re.compile(r'^- \[(?:\\.|[^\]])+\]\(([^)\s]+)\)', re.MULTILINE)


class DocsBundleTests(unittest.TestCase):
    def test_localized_pages_and_llm_text(self):
        for locale, prefix in LOCALES.items():
            with self.subTest(locale=locale):
                for relative in ('', *(f'{audience}/' for audience in AUDIENCES)):
                    page = BUNDLE / prefix / relative / 'index.html'
                    self.assertRegex(page.read_text(encoding='utf-8'), rf'<html\b[^>]*\blang="{locale}"')

                index = (BUNDLE / prefix / 'llms.txt').read_text(encoding='utf-8')
                full_text = (BUNDLE / prefix / 'llms-full.txt').read_text(encoding='utf-8')
                self.assertGreater(len(full_text), len(index))
                self.assertNotRegex(full_text, r'https?://127\.0\.0\.1/')

                pages = set()
                for href in INDEX_LINK.findall(index):
                    url = urlsplit(href)
                    self.assertEqual((url.scheme, url.netloc), ('', ''), href)
                    path = unquote(url.path)
                    self.assertTrue(path.startswith('/' + prefix), href)
                    target = BUNDLE / path.lstrip('/')
                    if path.endswith('/'):
                        target /= 'index.html'
                    self.assertTrue(target.is_file(), href)
                    self.assertTrue(target.resolve().is_relative_to(BUNDLE), href)
                    pages.add(path[1:].removesuffix('.md').rstrip('/'))

                for audience in AUDIENCES:
                    self.assertIn(prefix + audience, pages)
                    docs = SITE / 'docs' if locale == 'ko' else (
                        SITE / 'i18n' / locale / 'docusaurus-plugin-content-docs' / 'current')
                    source = (docs / audience / 'index.md').read_text(encoding='utf-8')
                    title = re.search(r'^title: (.+)$', source, re.MULTILINE).group(1)
                    self.assertIn(title, index)
                    self.assertIn(title, full_text)

    def test_bundle_contains_regular_files_and_original_fonts(self):
        self.assertFalse(BUNDLE.is_symlink())
        for path in BUNDLE.rglob('*'):
            self.assertFalse(path.is_symlink(), path)
            self.assertTrue(path.is_file() or path.is_dir(), path)

        sources = SITE / 'static' / 'fonts'
        shipped = BUNDLE / 'fonts'
        for name in ('OFL.txt', 'SOURCES.txt'):
            self.assertEqual((sources / name).read_bytes(), (shipped / name).read_bytes())
        pins = dict(re.findall(r'^[47]00\s+(\S+\.woff2)\s+([a-f0-9]{64})$',
                               (sources / 'SOURCES.txt').read_text(encoding='utf-8'), re.MULTILINE))
        self.assertEqual(set(pins), {
            'LINESeedKR-Rg.woff2', 'LINESeedKR-Bd.woff2',
            'LINESeedJP-Regular.woff2', 'LINESeedJP-Bold.woff2',
        })
        self.assertEqual(set(BUNDLE.rglob('*.woff2')), {shipped / name for name in pins})
        self.assertFalse((BUNDLE / 'ja' / 'fonts').exists())
        for prefix in LOCALES.values():
            stylesheets = (BUNDLE / prefix / 'assets' / 'css').glob('*.css')
            css = '\n'.join(path.read_text(encoding='utf-8') for path in stylesheets)
            references = set(re.findall(r'url\(["\']?([^)"\']+)', css))
            self.assertEqual({path for path in references if path.endswith('.woff2')},
                             {f'/fonts/{name}' for name in pins})
        for name, digest in pins.items():
            with self.subTest(font=name):
                original = (sources / name).read_bytes()
                self.assertEqual(hashlib.sha256(original).hexdigest(), digest)
                self.assertEqual((shipped / name).read_bytes(), original)


if __name__ == '__main__':
    unittest.main()
