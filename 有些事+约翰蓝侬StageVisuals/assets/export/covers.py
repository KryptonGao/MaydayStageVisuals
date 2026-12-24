"""Render both cover arrangements with the same models and wordmark as the player."""
import base64, re
from render import launch, sync_playwright, HERE, OUT
def main():
    mark = re.search(r'<path fill-rule="evenodd" d="([^"]+)"', (HERE.parents[1]/'index.html').read_text()).group(1)
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser,page,_ = launch(p)
        page.add_script_tag(path=str(HERE/'covers.js'))
        for vertical,name in [(False,'横版_1920x1080'),(True,'竖版_1080x1920')]:
            data = page.evaluate('a=>posterArt(...a)',[vertical,mark])
            out=OUT/('五月天组曲_封面_'+name+'.png')
            out.write_bytes(base64.b64decode(data))
            print(out.name)
        browser.close()
if __name__=='__main__': main()
