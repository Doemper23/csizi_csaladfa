#!/usr/bin/env python3
"""src/ -> app.html (Artifact-részlet) és index.html (önálló oldal)."""
import pathlib
r = pathlib.Path(__file__).parent / 'src'
head, body = (r/'head.html').read_text(), (r/'body.html').read_text()
js = (r/'data.js').read_text() + '\n' + (r/'fields.js').read_text() + '\n' + (r/'app.js').read_text()
frag = f"{head}\n{body}\n<script>\n{js}\n</script>\n"
(r.parent/'app.html').write_text(frag)
(r.parent/'index.html').write_text('<!doctype html>\n<html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'+head+'</head><body>\n'+body+'<script>\n'+js+'\n</script>\n</body></html>\n')
print('ok')
