"""Pack a copy for offline use via file://. No network, framework, or server."""
import base64, json, re
from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parents[1])
source=Path('index.html').read_text()
source=source.replace('<link rel="stylesheet" href="../player/controls.css">',
                      '<style data-player="lennon">\n'+Path('../player/controls.css').read_text()+'</style>')
source=source.replace('<script src="../player/controls.js" data-player="lennon"></script>',
                      '<script data-player="lennon">\n'+Path('../player/controls.js').read_text()+'</script>')
def inline(file, mime):
    return 'data:'+mime+';base64,'+base64.b64encode(Path(file).read_bytes()).decode('ascii')
images={k:inline('assets/'+k+'.png','image/png') for k in ['den','paradise','road','forest']}
source=source.replace('src="assets/medley.mp3"', 'src="'+inline('assets/medley.mp3','audio/mpeg')+'"')
source=source.replace('<script src="assets/timing.js">','<script>window.PLATES='+json.dumps(images)+'</script>\n<script src="assets/timing.js">')
def script(x):
    content=Path(x[1]).read_text()
    assert '</script' not in content.lower()
    return '<script>\n'+content+'\n</script>'
source=re.sub(r'<script src="(assets/[^"]+\.js)"></script>',script,source)
assert not re.search('(?:src|href)="assets/',source)
result=Path('五月天组曲_16x9.html')
result.write_text(source)
print(result.name,result.stat().st_size)
