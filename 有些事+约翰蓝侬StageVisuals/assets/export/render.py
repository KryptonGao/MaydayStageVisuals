"""Export the medley directly from its canvas. Requires Playwright Chromium,
websockets, ffmpeg with libx264, and locally installed Source Han Sans SC Bold.
Run with python3 assets/export/render.py from the project folder.
"""
import argparse, base64, json, secrets, subprocess, time
from pathlib import Path
from threading import Thread, Event, Condition
from tempfile import TemporaryDirectory
from urllib.parse import quote
from playwright.sync_api import sync_playwright
from websockets.sync.server import serve

HERE = Path(__file__).resolve().parent
ASSETS=HERE.parent
OUT=ASSETS.parent/'导出'
NAME='五月天组曲_1080p60_双侧字幕.mp4'
SIZE=1920*1080*4

def launch(p):
    browser=p.chromium.launch(headless=True, args=['--allow-file-access-from-files','--force-color-profile=srgb'])
    page=browser.new_page(viewport={'width':1920,'height':1080})
    page.on('pageerror', lambda err: print('Page error',err,flush=True))
    page.goto((HERE/'stage.html').as_uri())
    meta=page.evaluate('init()')
    return browser,page,meta

def export(executable,first,count,dest):
    done=Event()
    turn=Condition()
    workers=min(count,2)
    args=['ffmpeg','-nostdin','-hide_banner','-loglevel','warning','-y',
          '-f','rawvideo','-pix_fmt','rgba','-s:v','1920x1080','-framerate','60','-i','pipe:0',
          '-ss',str(first/60),'-i',str(ASSETS/'medley.mp3'),'-map','0:v:0','-map','1:a:0',
          '-vf','scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p,setsar=1,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
          '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-color_range','tv',
          '-c:v','libx264','-preset','fast','-crf','15','-profile:v','high','-level:v','4.2',
          '-g','120','-x264-params','colorprim=bt709:transfer=bt709:colormatrix=bt709:aq-mode=3:aq-strength=0.85:vbv-maxrate=50000:vbv-bufsize=62500',
          '-c:a','aac','-b:a','320k','-ar','44100','-ac','2','-t',str(count/60),
          '-map_metadata','1','-movflags','+faststart','-video_track_timescale','60000',str(dest)]
    tokens=['/'+secrets.token_urlsafe(28) for i in range(workers)]
    frames=0
    start=time.monotonic()
    def write(sock):
        nonlocal frames
        if sock.request.path not in tokens: return
        offset=tokens.index(sock.request.path)
        # Each renderer evaluates alternate timestamps independently.
        # Commit to the single encoder strictly in presentation order.
        for i, raw in enumerate(sock):
            n=i*workers+offset
            assert len(raw)==SIZE and n<count
            with turn:
                if not turn.wait_for(lambda: frames==n,timeout=25):
                    raise RuntimeError('Missing frame')
                enc.stdin.write(raw)
                frames+=1
                if frames in (10,60,count) or frames%300==0:
                    print(f'{frames:5} / {count:5}    {frames/(time.monotonic()-start):.1f} fps',flush=True)
                turn.notify_all()
            sock.send(str(i+1))
            if n==count-1: done.set()
            if n+workers>=count: return
    with subprocess.Popen(args,stdin=subprocess.PIPE) as enc:
        with serve(write,'127.0.0.1',0,compression=None,max_size=SIZE,max_queue=6,ping_interval=None) as server:
            port=server.socket.getsockname()[1]
            Thread(target=server.serve_forever,daemon=True).start()
            with TemporaryDirectory() as profile:
                processes=[]
                try:
                    for i, token in enumerate(tokens):
                        data=dict(url=f'ws://127.0.0.1:{port}{token}',first=first+i,
                                  count=len(range(i,count,workers)),stride=workers)
                        url=(HERE/'stage.html').as_uri()+'#'+quote(json.dumps(data))
                        processes.append(subprocess.Popen([executable,'--headless','--allow-file-access-from-files',
                            '--user-data-dir='+str(Path(profile)/str(i)),'--force-color-profile=srgb','--no-first-run',
                            '--disable-background-networking','--disable-extensions',url]))
                    previous=-1
                    while not done.wait(20):
                        if previous==frames or enc.poll() is not None or any(p.poll() is not None for p in processes):
                            raise RuntimeError('Rendering stopped')
                        previous=frames
                finally:
                    for proc in processes:
                        proc.terminate()
                        proc.wait()
                    server.shutdown()
        enc.stdin.close()
        if enc.wait() or frames!=count: raise RuntimeError('Export incomplete')

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--first',type=int,default=0)
    parser.add_argument('--count',type=int)
    parser.add_argument('--output',type=Path,default=OUT/NAME)
    parser.add_argument('--stills',nargs='+',type=float)
    args=parser.parse_args()
    args.output.parent.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as p:
        browser,page,meta=launch(p)
        if args.stills:
            for t in args.stills:
                art=page.evaluate('t=>still(t)',t)
                (args.output.parent/f'{t:g}.png').write_bytes(base64.b64decode(art))
        else:
            count = args.count or round(meta['duration']*60)-args.first
            part=args.output.with_suffix('.partial.mp4')
            browser.close()
            root=Path(p.chromium.executable_path).parents[4]
            shells=sorted(root.parent.glob('chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell'))
            export(str(shells[-1]) if shells else p.chromium.executable_path,args.first,count,part)
            part.replace(args.output)
        browser.close()
if __name__=='__main__': main()
