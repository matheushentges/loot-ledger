#!/usr/bin/env python3
"""Gera rotas automáticas para os hunting places a partir do mapa de caminhada do tibiamaps.

Para cada spot com coordenada do TibiaWiki fora do térreo (z != 7, onde a coordenada costuma ser a entrada e não a
hunt), pega a área andável em volta do ponto, escolhe pontos espalhados por ela e liga tudo num circuito fechado sem
atravessar paredes. Não sabe onde os monstros nascem nem troca de andar: é uma sugestão, marcada como automática.

Fontes: data/tibiawiki/hunting-places.json (CC-BY-SA) e floor-XX-path.png do tibia-map-data (tibiamaps.io).
Saída: supabase/seed/auto-routes.sql (apaga e recria as rotas com is_auto = true).

Uso (requer pillow e numpy):
  python3 scripts/routes/generate-auto-routes.py [pasta-de-cache]
"""
import collections, json, os, re, sys, urllib.request, uuid
import numpy as np
from PIL import Image

XMIN, YMIN = 31744, 30976
RADIUS, WAYPOINTS, CELL = 70, 10, 16
NS = uuid.UUID("5d1c7f0e-3b7a-4f7e-9a51-1f2c0a8b6e42")
PATH_URL = "https://tibiamaps.github.io/tibia-map-data/floor-{:02d}-path.png"
TIPS = (
    "Rota sugerida automaticamente pelo Loot Ledger: um circuito pela área andável em volta do ponto do TibiaWiki, "
    "calculado com o mapa de caminhada do tibiamaps.io. Não considera onde os monstros nascem nem trocas de andar. "
    "Conhece um caminho melhor? Desenhe no editor e envie para revisão."
)
N8 = [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)]


def slug(s):
    return re.sub(r"^-+|-+$", "", re.sub(r"[^a-z0-9]+", "-", s.lower()))
def load(z, d):
    f = os.path.join(d, f"floor-{z:02d}-path.png")
    if not os.path.exists(f):
        urllib.request.urlretrieve(PATH_URL.format(z), f)
    a = np.asarray(Image.open(f).convert("RGB")).astype(int)
    walk = (a[:,:,0]==a[:,:,1]) & (a[:,:,1]==a[:,:,2]) & (a[:,:,0]<255)
    return walk
N8=[(1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)]
def bfs(walk, s, limit=None, allowed=None):
    H,W=walk.shape; dist={s:0}; prev={s:None}; q=collections.deque([s])
    while q:
        p=q.popleft(); d=dist[p]
        if limit and d>=limit: continue
        for dx,dy in N8:
            n=(p[0]+dx,p[1]+dy)
            if 0<=n[0]<W and 0<=n[1]<H and walk[n[1],n[0]] and n not in dist and (allowed is None or n in allowed):
                # sem atravessar quina na diagonal
                if dx and dy and not (walk[p[1],p[0]+dx] and walk[p[1]+dy,p[0]]): continue
                dist[n]=d+1; prev[n]=p; q.append(n)
    return dist, prev
def nearest_walk(walk, p, r=12):
    best=None
    for dy in range(-r,r+1):
        for dx in range(-r,r+1):
            x,y=p[0]+dx,p[1]+dy
            if walk[y,x] and (best is None or dx*dx+dy*dy<best[0]): best=(dx*dx+dy*dy,(x,y))
    return best and best[1]
def line_ok(walk,a,b):
    n=max(abs(b[0]-a[0]),abs(b[1]-a[1]))
    for i in range(n+1):
        x=round(a[0]+(b[0]-a[0])*i/max(n,1)); y=round(a[1]+(b[1]-a[1])*i/max(n,1))
        if not walk[y,x]: return False
    return True
def simplify(walk, pts, keep=()):
    keep=set(keep); out=[pts[0]]; i=0
    while i<len(pts)-1:
        j=min(len(pts)-1,i+40)
        for m in range(i+1,j):
            if pts[m] in keep: j=m; break
        while j>i+1 and not line_ok(walk,pts[i],pts[j]): j-=1
        out.append(pts[j]); i=j
    return out
def route(walk, start, radius=RADIUS, k=WAYPOINTS, cell=CELL):
    s=nearest_walk(walk,start)
    if not s: return None
    region,_=bfs(walk,s,limit=radius)
    if len(region)<150: return None
    # waypoints: um por célula da grade, o ponto mais "interno" (mais perto do centróide da célula)
    cells=collections.defaultdict(list)
    for p in region: cells[(p[0]//cell,p[1]//cell)].append(p)
    wps=[]
    for c,ps in cells.items():
        if len(ps)<cell*cell*0.15: continue
        cx=sum(p[0] for p in ps)/len(ps); cy=sum(p[1] for p in ps)/len(ps)
        wps.append(min(ps,key=lambda p:(p[0]-cx)**2+(p[1]-cy)**2))
    # farthest point sampling até k pontos, a partir do início
    chosen=[s]; dists={s:region}
    while len(chosen)<k+1 and len(chosen)<=len(wps):
        cand=max(wps,key=lambda w:min(dists[c].get(w,10**6) for c in chosen))
        if min(dists[c].get(cand,10**6) for c in chosen)<cell: break
        chosen.append(cand); dists[cand],_=bfs(walk,cand,allowed=region)
    if len(chosen)<3: return None
    # ordem: vizinho mais próximo + 2-opt (circuito fechado)
    D=lambda a,b: dists[a].get(b,10**6)
    tour=[s]; rest=set(chosen[1:])
    while rest:
        n=min(rest,key=lambda w:D(tour[-1],w)); tour.append(n); rest.remove(n)
    improved=True
    while improved:
        improved=False
        for i in range(1,len(tour)-1):
            for j in range(i+1,len(tour)):
                a,b,c,d=tour[i-1],tour[i],tour[j],tour[(j+1)%len(tour)]
                if D(a,c)+D(b,d)<D(a,b)+D(c,d)-1: tour[i:j+1]=tour[i:j+1][::-1]; improved=True
    tour.append(s)
    path=[]
    for a,b in zip(tour,tour[1:]):
        _,prev=bfs(walk,a,allowed=region)
        seg=[]; p=b
        while p: seg.append(p); p=prev[p]
        seg.reverse(); path+= seg if not path else seg[1:]
    return simplify(walk,path,tour), tour, region


def q(s):
    return "null" if s is None else "'" + str(s).replace("'", "''") + "'"


def main():
    cache = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.expanduser("~"), ".cache", "tibiamaps")
    os.makedirs(cache, exist_ok=True)
    places = json.load(open("data/tibiawiki/hunting-places.json"))["items"]
    walks, out, skipped = {}, [], collections.Counter()
    for p in places:
        if not p["coords"]:
            skipped["sem coordenada"] += 1
            continue
        c = p["coords"][0]
        if c["z"] == 7:
            skipped["coordenada no térreo (entrada)"] += 1
            continue
        if c["z"] not in walks:
            walks[c["z"]] = load(c["z"], cache)
        r = route(walks[c["z"]], (c["x"] - XMIN, c["y"] - YMIN))
        if not r:
            skipped["área pequena demais"] += 1
            continue
        pts = [(x + XMIN, y + YMIN, c["z"]) for x, y in r[0]]
        levels = [v for v in p["level"].values() if v]
        out.append((p, pts, min(levels) if levels else None))

    lines = [
        "-- Gerado por scripts/routes/generate-auto-routes.py. Não edite à mão. Rode numa transação.",
        "delete from public.routes where is_auto;",
    ]
    for p, pts, lvl in out:
        rid = uuid.uuid5(NS, slug(p["title"]))
        title = ("Rota automática: " + p["name"])[:80]
        lines.append(
            "insert into public.routes (id, author_id, spot_id, title, kind, level_min, tips, status, is_auto) select "
            f"'{rid}', (select id from public.profiles where is_admin order by created_at limit 1), "
            f"(select id from public.spots where slug = {q(slug(p['title']))}), {q(title)}, 'hunt', "
            f"{lvl if lvl else 'null'}, {q(TIPS)}, 'published', true;"
        )
        vals = ",".join(
            f"('{rid}',{i},{x},{y},{z},'walk',{q('Início (ponto do TibiaWiki)') if i == 0 else 'null'})"
            for i, (x, y, z) in enumerate(pts)
        )
        lines.append(f"insert into public.route_points (route_id, seq, x, y, z, kind, note) values {vals};")
    open("supabase/seed/auto-routes.sql", "w").write("\n".join(lines) + "\n")
    print(f"{len(out)} rotas geradas; ignorados: {dict(skipped)}", file=sys.stderr)


if __name__ == "__main__":
    main()
