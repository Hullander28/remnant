# Store QA: continue-run minimap, title/pause buttons on-screen, portrait + landscape.
# usage: python3 test_store_qa.py
import os, json, threading, http.server, functools
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
h.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h)
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
SH = os.path.join(ROOT, "shots", "store_qa")
os.makedirs(SH, exist_ok=True)
UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36"
fails = []
report = {}

def chk(name, ok, info=None):
    print(("OK  " if ok else "FAIL") + " " + name + " " + json.dumps(info, default=str)[:320], flush=True)
    if not ok:
        fails.append(name)

def boxes(pg, sel):
    return pg.evaluate(
        """(sel) => [...document.querySelectorAll(sel)].map(e => {
          const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
          if (s.display==='none' || s.visibility==='hidden' || +s.opacity===0 || r.width<1 || r.height<1) return null;
          return {id: e.id || (e.className||'').toString().slice(0,40), text: (e.innerText||'').replace(/\\s+/g,' ').slice(0,50),
                  x: r.x, y: r.y, w: r.width, h: r.height,
                  clip: r.top < -1 || r.left < -1 || r.bottom > innerHeight+1 || r.right > innerWidth+1};
        }).filter(Boolean)""",
        sel,
    )

VIEWS = [
    ("portrait", 412, 915, True, 3),
    ("landscape", 915, 412, True, 3),
    ("desktop", 1280, 800, False, 1),
]

with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path="/usr/bin/google-chrome",
        args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
    )
    for name, W, H, mobile, dpr in VIEWS:
        errs = []
        ctx = b.new_context(
            viewport={"width": W, "height": H},
            is_mobile=mobile,
            has_touch=mobile,
            device_scale_factor=dpr,
            user_agent=UA if mobile else None,
        )
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errs.append("PAGE " + str(e)))
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.goto(f"http://127.0.0.1:{PORT}/index.html?test=1&seed=11&nocut", timeout=120000)
        pg.evaluate("localStorage.clear()")
        pg.reload()
        pg.wait_for_function("window.__ready===true", timeout=240000)
        pg.wait_for_timeout(800)
        if mobile:
            rot = pg.evaluate("getComputedStyle(document.getElementById('rotate')).display")
            chk(f"{name}_no_rotate_overlay", rot == "none", rot)
        pg.screenshot(path=f"{SH}/{name}_title.png")
        title = boxes(pg, "#title.show button, #t-intro")
        chk(f"{name}_title_buttons_on_screen", title and not any(x["clip"] for x in title), title)

        # unlock extra title buttons
        pg.evaluate("window.__game.newRun()")
        pg.wait_for_function("window.__game.state==='play'", timeout=60000)
        pg.evaluate("window.__game.save()")
        pg.evaluate("window.__game.setMeta({ng:2,wins:1,dsc:1,maxFloor:15})")
        pg.reload()
        pg.wait_for_function("window.__ready===true", timeout=240000)
        pg.wait_for_timeout(800)
        pg.screenshot(path=f"{SH}/{name}_title_save.png")
        title2 = boxes(pg, "#title.show button, #t-intro")
        chk(f"{name}_title_save_buttons_on_screen", title2 and not any(x["clip"] for x in title2), title2)

        # continue into dungeon: minimap must appear
        pg.evaluate("window.__game.continueRun()")
        pg.wait_for_function("window.__game.state==='play'", timeout=60000)
        pg.evaluate("window.__game.god(true)")
        pg.evaluate("window.__game.buildLevel(1)")
        pg.wait_for_function("window.__game.floor===1 && !window.__game.inSafe", timeout=60000)
        pg.wait_for_timeout(2200)
        pg.screenshot(path=f"{SH}/{name}_continue_dungeon.png")
        mm = pg.evaluate("window.__game.minimap")
        chk(f"{name}_continue_minimap_visible", mm and mm.get("visible") and mm["rect"]["w"] >= 40 and mm["rect"]["h"] >= 40, mm)
        if mm and mm.get("rect"):
            r = mm["rect"]
            chk(
                f"{name}_minimap_on_screen",
                r["x"] >= -1 and r["y"] >= -1 and r["x"] + r["w"] <= W + 1 and r["y"] + r["h"] <= H + 1,
                r,
            )
        hud = boxes(pg, "#tb-attack,#tb-dodge,#tb-bomb,#tb-potion,#tb-pause,#tb-inv,#minimap,#floor,#bottom,#mats")
        if mobile:
            chk(f"{name}_hud_on_screen", hud and not any(x["clip"] for x in hud), hud)
            def _ov(a, b):
                return not (a["x"]+a["w"] <= b["x"]+1 or b["x"]+b["w"] <= a["x"]+1 or a["y"]+a["h"] <= b["y"]+1 or b["y"]+b["h"] <= a["y"]+1)
            pairs = [("bottom","tb-attack"),("bottom","tb-dodge"),("bottom","tb-bomb"),("mats","tb-pause"),("mats","tb-inv"),("tb-pause","tb-inv"),("minimap","tb-potion"),("minimap","floor")]
            byid = {x["id"]: x for x in hud}
            hits = [f"{a}/{b}" for a,b in pairs if a in byid and b in byid and _ov(byid[a], byid[b])]
            chk(f"{name}_hud_no_overlap", not hits, hits)

        pg.evaluate("window.__game.press('Escape')")
        pg.wait_for_timeout(500)
        pg.screenshot(path=f"{SH}/{name}_pause.png")
        pause = boxes(pg, "#pause.show button, #pause.show input")
        # pause may scroll; every button must be reachable, and initially at least Resume is on screen
        resume = next((x for x in pause if x["id"] == "pa-res"), None)
        chk(f"{name}_pause_resume_on_screen", resume and not resume["clip"], resume)
        clipped_pause = [x for x in pause if x["clip"]]
        if clipped_pause:
            pg.evaluate("document.querySelector('#pause .tbox').scrollTop = 9999")
            pg.wait_for_timeout(200)
            pause2 = boxes(pg, "#pause.show button, #pause.show input")
            still = [x for x in pause2 if x["clip"]]
            chk(f"{name}_pause_buttons_reachable", not still, still)
        else:
            chk(f"{name}_pause_buttons_on_screen", True, pause)

        body = pg.evaluate("document.body.innerText")
        chk(f"{name}_no_stale_iap_price", "$6.99" not in body and "Remove Ads" not in body, None)
        chk(f"{name}_no_console_errors", not errs, errs[:6])
        report[name] = {"mm": mm, "errors": errs, "title": title2}
        ctx.close()
    b.close()
srv.shutdown()
print("FAILS", len(fails), fails)
print("ALL_OK" if not fails else "SOME_FAIL")
