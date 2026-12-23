#!/usr/bin/env python3
"""Cut the studio's own marks out of the mark-system sheet.

Source of truth: design-src/brand/switch-case-studio-mark-system-v3.svg (one
sheet, nine marks, three colors: lilac #daa9e0, orange #f16636, off-white
#fef7ed; all lettering outlined). This script writes everything the site uses:

  public/brand/switch-case-studio-<mark>.svg   one file per mark, plus
                                               logo-light (no ground)
  public/brand/switch-case-studio-logo.png     1200px square, for JSON-LD
  public/images/favicon/*                      the star, 16px to 512px
  src/components/ui/brandMarkPaths.js          path data for the inline
                                               header logo and footer seal

Minimum sizes (from the sheet): logo 140px wide, seal 200px, badge 96px,
arched seal 150px, the star alone 16 to 96px.

Never hand-export a mark: change the sheet, then run
  .venv/bin/python scripts/cut-brand-marks.py
Needs Pillow (.venv) and Chrome (rasterizer; set CHROME to override the path).
Added 2026-12-22 (owner: the v3 mark system goes on the site).
"""
import json, os, re, subprocess, tempfile
import xml.etree.ElementTree as ET
from PIL import Image

SRC = 'design-src/brand/switch-case-studio-mark-system-v3.svg'
OUT = 'public/brand'
FAV = 'public/images/favicon'
JS = 'src/components/ui/brandMarkPaths.js'
NS = 'http://www.w3.org/2000/svg'
CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
ORANGE, OFF_WHITE = '#f16636', '#fef7ed'

ET.register_namespace('', NS)
root = ET.parse(SRC).getroot()
by_id = {e.get('id'): e for e in root.iter() if e.get('id')}


def markup(el):
    """An element as a string, without the namespace ElementTree repeats."""
    return ET.tostring(el, encoding='unicode').replace(f' xmlns="{NS}"', '').strip()


def children(group_id):
    return '\n  '.join(markup(c) for c in by_id[group_id])


def document(view_box, title, body):
    return (f'<svg xmlns="{NS}" viewBox="{view_box}">\n  <title>{title}</title>\n  {body}\n</svg>\n')


def write(name, text):
    path = f'{OUT}/switch-case-studio-{name}.svg'
    open(path, 'w').write(text)
    print(f'{path}  {len(text) / 1024:.1f} KB')
    return text


def tile(group_id, title):
    """A logo on its colored ground, as drawn on the sheet."""
    ground = by_id[f'{group_id}-ground']
    gx, gy = float(ground.get('x')), float(ground.get('y'))
    w, h, rx, fill = ground.get('width'), ground.get('height'), ground.get('rx'), ground.get('fill')
    tx, ty, s = map(float, re.match(r'translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)', by_id[group_id].get('transform')).groups())
    body = (f'<rect width="{w}" height="{h}" rx="{rx}" fill="{fill}"/>\n  '
            f'<g transform="translate({tx - gx:g} {ty - gy:g}) scale({s:g})">\n  {children(group_id)}\n  </g>')
    return document(f'0 0 {w} {h}', title, body)


os.makedirs(OUT, exist_ok=True)
SQUARE = '0 0 1000 1000'
logo = write('logo', document('0 0 1706.24 1029.5', 'Switch Case Studio', children('scs-logo')))
# Off-white lettering and the orange star with no ground under them: the logo
# for black and for any colored ground (the lettering of "Logo on lilac").
write('logo-light', document('0 0 1706.24 1029.5', 'Switch Case Studio', children('scs-logo-on-lilac')))
write('logo-on-lilac', tile('scs-logo-on-lilac', 'Switch Case Studio'))
write('logo-on-orange', tile('scs-logo-on-orange', 'Switch Case Studio'))
write('seal', document(SQUARE, 'Switch Case Studio seal', children('scs-seal')))
write('badge', document(SQUARE, 'Switch Case Studio badge', children('scs-badge')))
# The reverse seal sits on orange grounds, so it ships without the sheet's tile.
write('seal-reverse', document(SQUARE, 'Switch Case Studio seal, reversed', children('scs-seal-reverse')))
write('seal-arched', document(SQUARE, 'Switch Case Studio arched seal', children('scs-seal-arched')))
write('stamp', document(SQUARE, 'Switch Case Studio stamp', children('scs-stamp')))
# The star fills its box: a favicon has no room for the sheet's 4% margin.
STAR_BOX = '40 40 920 920'
star = write('star', document(STAR_BOX, 'Switch Case Studio star', children('scs-favicon')))

# ---------------------------------------------------------------- rasters
tmp = tempfile.mkdtemp()


def render(svg_text, size=1024):
    """Rasterize an SVG at size x size on a transparent page with Chrome."""
    sized = svg_text.replace('<svg ', f'<svg width="{size}" height="{size}" style="display:block" ', 1)
    html, png = f'{tmp}/page.html', f'{tmp}/shot.png'
    open(html, 'w').write(f'<!doctype html><body style="margin:0;background:transparent">{sized}</body>')
    subprocess.run([CHROME, '--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1',
                    '--default-background-color=00000000', f'--window-size={size},{size}',
                    f'--screenshot={png}', f'file://{html}'], check=True, capture_output=True)
    return Image.open(png).convert('RGBA')


def save_png(im, path, size):
    im.resize((size, size), Image.LANCZOS).save(path, optimize=True)
    print(f'{path}  {os.path.getsize(path) / 1024:.1f} KB')


star_im = render(star)
os.makedirs(FAV, exist_ok=True)
open(f'{FAV}/favicon.svg', 'w').write(star)
save_png(star_im, f'{FAV}/favicon-16x16.png', 16)
save_png(star_im, f'{FAV}/favicon-32x32.png', 32)
star_im.resize((48, 48), Image.LANCZOS).save(f'{FAV}/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
print(f'{FAV}/favicon.ico')

# Home-screen icons need a ground (iOS paints transparency black): the star on
# off-white at 60%, inside the circle Android masks to.
star_body = children('scs-favicon')
app_icon = render(document(SQUARE, 'Switch Case Studio',
                           f'<rect width="1000" height="1000" fill="{OFF_WHITE}"/>\n  '
                           f'<g transform="translate(200 200) scale(0.6)">{star_body}</g>'))
save_png(app_icon, f'{FAV}/apple-touch-icon.png', 180)
save_png(app_icon, f'{FAV}/android-chrome-192x192.png', 192)
save_png(app_icon, f'{FAV}/android-chrome-512x512.png', 512)

# The logo as Organization.logo: orange on off-white, square, 1200px.
w = 1706.24 * 0.44
logo_square = render(document(SQUARE, 'Switch Case Studio',
                              f'<rect width="1000" height="1000" fill="{OFF_WHITE}"/>\n  '
                              f'<g transform="translate({(1000 - w) / 2:.2f} {(1000 - 1029.5 * 0.44) / 2:.2f}) scale(0.44)">{children("scs-logo")}</g>'), 1200)
save_png(logo_square, f'{OUT}/switch-case-studio-logo.png', 1200)

# ---------------------------------------------------------- inline paths
# The header moves each letter and the footer turns the burst, so both are
# inline SVG. The wordmark is one compound path on the sheet: cut it into
# letters, keeping every counter (the hole in a, e, D, O) with its letter.


def subpaths(d):
    return [p.strip() for p in re.findall(r'M[^M]*', d)]


def polygon(sub):
    pts, cur = [], (0, 0)
    for cmd, args in re.findall(r'([MLCZ])([^MLCZ]*)', sub):
        n = [float(v) for v in re.findall(r'-?\d*\.?\d+', args)]
        if cmd in 'ML':
            for i in range(0, len(n), 2):
                cur = (n[i], n[i + 1]); pts.append(cur)
        elif cmd == 'C':
            for i in range(0, len(n), 6):
                p0, p1, p2, p3 = cur, (n[i], n[i + 1]), (n[i + 2], n[i + 3]), (n[i + 4], n[i + 5])
                for t in (0.25, 0.5, 0.75, 1):
                    u = 1 - t
                    pts.append(tuple(u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * e
                                     for a, b, c, e in zip(p0, p1, p2, p3)))
                cur = p3
    return pts


def area(pts):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1]))) / 2


def inside(pt, pts):
    x, y = pt; hit = False
    for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            hit = not hit
    return hit


def letters(d):
    shapes = sorted(({'d': s, 'pts': polygon(s)} for s in subpaths(d)), key=lambda s: -area(s['pts']))
    outers = []
    for s in shapes:
        home = [o for o in outers if inside(s['pts'][0], o['pts'])]
        if home:
            home[-1]['d'] += s['d']  # the smallest shape that holds it
        else:
            outers.append(s)
    return [o['d'] for o in sorted(outers, key=lambda o: min(p[0] for p in o['pts']))]


def short(d):
    """One decimal is 0.006px at header size; it trims the bundle by a sixth."""
    return re.sub(r'-?\d+\.\d+', lambda m: f'{float(m.group()):.1f}'.rstrip('0').rstrip('.'), d)


def d_of(el_id):
    return by_id[el_id].get('d')


logo_letters = [short(d) for d in letters(d_of('scs-logo-wordmark'))]
# The seal's lettering is the logo, scaled: one copy of the paths serves both.
lw, sw = by_id['scs-logo-wordmark'], by_id['scs-seal-wordmark']
first = lambda el: [float(v) for v in re.findall(r'-?\d*\.?\d+', el.get('d'))[:2]]
(lx, ly), (sx, sy) = first(lw), first(sw)
pts_l, pts_s = polygon(subpaths(lw.get('d'))[0]), polygon(subpaths(sw.get('d'))[0])
scale = (max(p[0] for p in pts_s) - min(p[0] for p in pts_s)) / (max(p[0] for p in pts_l) - min(p[0] for p in pts_l))
seal_transform = f'translate({sx - lx * scale:.2f} {sy - ly * scale:.2f}) scale({scale:.5f})'

js = f'''// GENERATED by scripts/cut-brand-marks.py from
// design-src/brand/switch-case-studio-mark-system-v3.svg. Do not edit by hand.
// LOGO_*: the wordmark on its 1706.24 x 1029.5 box, one path per letter (left
// to right) and the star that dots the i. SEAL_*: the burst and the services
// line on a 1000 x 1000 square; the seal's lettering is the logo under
// SEAL_LOGO_TRANSFORM.
export const LOGO_VIEWBOX = "0 0 1706.24 1029.5";
export const LOGO_LETTERS = {json.dumps(logo_letters)};
export const LOGO_STAR = {json.dumps(short(d_of('scs-logo-star')))};
export const SEAL_VIEWBOX = "0 0 1000 1000";
export const SEAL_BURST = {json.dumps(short(d_of('scs-seal-burst')))};
export const SEAL_LINE = {json.dumps(short(d_of('scs-seal-line')))};
export const SEAL_LOGO_TRANSFORM = {json.dumps(seal_transform)};
'''
open(JS, 'w').write(js)
print(f'{JS}  {len(js) / 1024:.1f} KB, {len(logo_letters)} letters, seal: {seal_transform}')
