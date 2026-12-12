"""Build standalone pages for single Learning Setup tabs from index.html.

Usage: python3 scripts/export_tabs.py
Writes release-calendar.html and checklist-templates.html next to index.html.
index.html is only read; each output keeps the shell, demo role bar,
requirements panel and the one tab's screen.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PANES = ['checklists', 'scales', 'portfolio', 'calendar']
EXPORTS = {
    'calendar': ('release-calendar.html', 'Release calendar'),
    'checklists': ('checklist-templates.html', 'Checklist templates'),
}


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise SystemExit(f'Expected one match for {old[:70]!r}, found {text.count(old)}')
    return text.replace(old, new)


def build(source, pane, label):
    page = source
    # Drop the other screens.
    for other in PANES:
        if other == pane:
            continue
        pattern = re.compile(r'<iframe class="pane" id="' + other + r'"[^>]*?srcdoc=".*?"[^>]*></iframe>', re.S)
        page, count = pattern.subn('', page)
        if count != 1:
            raise SystemExit(f'Could not remove pane {other}')
    # Keep only this tab's button, shown as the current tab.
    page = re.sub(r'<button data-pane="(?!' + pane + r'")[^"]*"[^>]*>.*?</button>', '', page)
    page = re.sub(r'(<button data-pane="' + pane + r'"[^>]*?class=")', r'\1current ', page)
    page = re.sub(r'<title>[^<]*</title>', f'<title>BeeHive · {label}</title>', page, count=1)
    page = re.sub(r'(<iframe class="pane" id="' + pane + r'"[^>]*?) hidden(?= srcdoc=)', r'\1', page)
    # Shell script: tolerate the missing screens and open this tab on load.
    page = replace_once(page,
        "const frames={checklists:document.querySelector('#checklists'),scales:document.querySelector('#scales'),portfolio:document.querySelector('#portfolio'),calendar:document.querySelector('#calendar')};let active='scales';",
        "const frames=Object.fromEntries(Object.entries({checklists:document.querySelector('#checklists'),scales:document.querySelector('#scales'),portfolio:document.querySelector('#portfolio'),calendar:document.querySelector('#calendar')}).filter(([,f])=>f));let active='" + pane + "';")
    page = replace_once(page, "const date=frames[id].contentDocument?.getElementById('demo-date')",
                        "const date=frames[id]?.contentDocument?.getElementById('demo-date')")
    page = replace_once(page, """document.querySelector('[data-pane="portfolio"]').click();""",
                        """document.querySelector('[data-pane="portfolio"]')?.click();""")
    # Sprint 6 screens and the sprint switch belong to the full prototype only.
    page = re.sub(r'<!--s6-->.*?<!--/s6-->', '', page, flags=re.S)
    page = re.sub(r'/\*s6\*/.*?/\*/s6\*/', '', page, flags=re.S)
    page = page.replace('</body>', "<script>document.querySelector('[data-pane=\"" + pane + "\"]').click();</script></body>", 1)
    return page


def main():
    source = (ROOT / 'index.html').read_text(encoding='utf-8')
    for pane, (filename, label) in EXPORTS.items():
        out = build(source, pane, label)
        (ROOT / filename).write_text(out, encoding='utf-8')
        print(f'{filename}: {len(out):,} bytes')


if __name__ == '__main__':
    main()
