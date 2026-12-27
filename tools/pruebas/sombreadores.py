# Revisa todas las fases: sombreadores que no enlazan, huella del trazado y plantas junto a la pista. uso: python3 sombreadores.py <dist> <ids,separados,por,comas> "&full"
import sys, json, threading, functools, http.server, socketserver, os
from playwright.sync_api import sync_playwright
d, ids, q = sys.argv[1], sys.argv[2].split(','), sys.argv[3]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=os.path.abspath(d))); threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = r"""async (id) => { const G = window.__srs; const wait = (f, ms = 200000) => new Promise((ok, no) => { const t0 = Date.now(), h = setInterval(() => { try { G.noRender = true; G.tick(1/30); } catch (e) {} if (f()) { clearInterval(h); ok(); } else if (Date.now() - t0 > ms) { clearInterval(h); no(new Error('timeout')); } }, 30); });
 G.store.set('sarus-trained', true); G.store.set('sarus-lineage', true); G.select(); G.showChoice(0); G.unlocked.add(id); G.pickCircuit(id); G.confirm(); await wait(() => ['intro','countdown','race'].includes(G.state));
 const tr = G.track, F = tr.frame(); let h = 0; for (let s = 0; s < tr.length; s += 5) { tr.sample(s, F); for (const v of [F.pos.x, F.pos.y, F.pos.z, F.up.y]) h = (h * 31 + Math.round(v * 100)) | 0; }
 // nada invade la pista: vértices/instancias de la nave o del bosque a menos de 20 m del eje
 let cerca = 1e9; const lc = {}, T = G.THREE, m = new T.Matrix4(), p = new T.Vector3(); G.world.traverse((o) => { if (o.isInstancedMesh && /ITAKA \|/.test(o.name) && o.userData.chunk) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); p.setFromMatrixPosition(m); tr.locate(p, lc); if (!lc.far) cerca = Math.min(cerca, lc.dist); } });
 if (G.insignia) await wait(() => G.insignia.casco, 60000).catch(() => {});
 G.noRender = false; G.tick(1/30); G.renderer.compile(G.world.parent, G.camera); G.noRender = true;
 const gl = G.renderer.getContext(), mal = []; let n = 0; for (const p of G.renderer.info.programs) { n++; if (!gl.getProgramParameter(p.program, gl.LINK_STATUS)) mal.push(p.name + ' ' + (gl.getProgramInfoLog(p.program) || '').slice(0, 80)); }
 let dm = 99; G.world.traverse((o) => { if (o.isInstancedMesh && /ARCADIA \| (adelfas|arbustos|verde|árboles cerca)/.test(o.name)) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); p.setFromMatrixPosition(m); tr.locate(p, lc); if (!lc.far && Math.abs(p.y - lc.deckY) < 9) dm = Math.min(dm, lc.dist); } });
 return ['programas', n, 'fallan', mal, 'planta-eje', dm,  id, Math.round(tr.length), h, 'veg. más próxima al eje', cerca < 1e8 ? +cerca.toFixed(1) : '-', 'nave', !!G.insignia?.casco, 'promo', !!G.insignia?.promo]; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    for i in ids:
        pg = b.new_page(viewport={"width": 480, "height": 270}); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); pg.on("console", lambda m: m.type == "error" and "404" not in m.text and errs.append(m.text[:300]))
        pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/index.html?lang=es&test&nogov{q}", timeout=300000); pg.wait_for_function("window.__srs && window.__srs.fleet && window.__srs.fleet.length>=20 && window.__srs.state!=='loading'", timeout=300000)
        print(q, pg.evaluate(JS, i), errs[:3], flush=True); pg.close()
    b.close()
srv.shutdown()
