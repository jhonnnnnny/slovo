#!/usr/bin/env python3
"""Z app.html (telo pre Claude artifact) vyrobi index.html pre staticky hosting.

Artifact si doctype, charset, viewport a maly reset dopis sam, GitHub Pages nie,
tak ich tu dolepime. Obsah app.html ide cely do <head>; parser head sam zavrie
pri prvom <div> a zvysok hodi do <body>.
"""
import io, os

HEAD = """<!doctype html>
<html lang="sk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>
:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
body{margin:0;font:14px system-ui,-apple-system,'Segoe UI',sans-serif}
img{max-width:100%}
[hidden]{display:none!important}
</style>
"""
TAIL = "\n</body>\n</html>\n"

here = os.path.dirname(os.path.abspath(__file__))
app = io.open(os.path.join(here, 'app.html'), encoding='utf-8').read()
io.open(os.path.join(here, 'index.html'), 'w', encoding='utf-8').write(HEAD + app + TAIL)
print('index.html hotovy (%d kB)' % (len(HEAD + app + TAIL) // 1024))
