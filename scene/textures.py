# Turns Blender's 16-bit bakes into web textures: fills the gaps between UV islands (so distant mip levels do not pick up
# black), then writes the sizes the browser asks for. Run: python scene/textures.py <bakeDir> [stop-theme ...]
import glob, hashlib, json, os, sys
import cv2
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'counter')
# suffix, size, AVIF quality. Full size for the stop you are at, half for phones, quarter for stops in the distance.
SIZES = {'night': (('', 2048, 52), ('-m', 1024, 53), ('-s', 512, 55)), 'day': (('', 2048, 52), ('-m', 1024, 53), ('-s', 512, 55)), 'off': (('-m', 1024, 48), ('-s', 512, 48))}


def fill(rgb):
    """Push-pull: average the filled texels down to 1x1, then pour each level back into the holes of the one above."""
    mask = (rgb.sum(2) > 0).astype(np.float32); levels = [(rgb * mask[..., None], mask)]
    while levels[-1][1].shape[0] > 1:
        c, m = levels[-1]; h = c.shape[0] // 2
        c2 = c.reshape(h, 2, h, 2, 3).sum((1, 3)); m2 = m.reshape(h, 2, h, 2).sum((1, 3)); k = np.maximum(m2, 1e-6)[..., None]
        levels.append((c2 / k * (m2 > 0)[..., None], (m2 > 0).astype(np.float32)))
    out = levels[-1][0]
    for c, m in reversed(levels[:-1]): out = np.where(m[..., None] > 0, c, cv2.resize(out, c.shape[1::-1], interpolation=cv2.INTER_LINEAR).reshape(c.shape))
    return out


def main():
    src = sys.argv[1]; only = set(sys.argv[2:]); os.makedirs(OUT, exist_ok=True)
    for f in sorted(glob.glob(os.path.join(src, 'stop*-*.png'))):
        name = os.path.basename(f)[:-4]; theme = name.split('-')[1]
        if only and name not in only: continue
        im = cv2.imread(f, cv2.IMREAD_UNCHANGED)[..., 2::-1].astype(np.float32) / 65535; full = fill(im); said = []
        for suffix, size, q in SIZES[theme]:
            if size > full.shape[0]: size = full.shape[0]
            small = cv2.resize(full, (size, size), interpolation=cv2.INTER_AREA) if size != full.shape[0] else full
            path = os.path.join(OUT, name + suffix + '.avif'); Image.fromarray((np.clip(small, 0, 1) * 255 + .5).astype(np.uint8)).save(path, quality=q, speed=3); said.append('%s %d KB' % (size, os.path.getsize(path) // 1024))
        print(name, ', '.join(said))
    for f in glob.glob(os.path.join(src, 'env-*.png')):  # 16 columns are plenty: the sky only changes slowly around the compass
        im = cv2.imread(f, cv2.IMREAD_UNCHANGED)[..., 2::-1].astype(np.float32) / 65535; im = cv2.resize(im, (64, 1024), interpolation=cv2.INTER_AREA)
        if 'day' in f:  # the tone mapping greys a pale morning: carry the window side's sky all the way round and bring its blue back
            im[:512] = im[:512] * .15 + im[:512, 28:36].mean(1, keepdims=True) * .85
            grey = im.mean(2, keepdims=True); im = np.clip(grey + (im - grey) * 1.9, 0, 1) ** .93
        path = os.path.join(OUT, os.path.basename(f)[:-4] + '.png'); Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(path, optimize=True); print(os.path.basename(path), os.path.getsize(path) // 1024, 'KB')

    root = os.path.dirname(os.path.dirname(OUT)); meta = json.load(open(os.path.join(root, 'src', 'scene', 'counter.json'), encoding='utf8'))
    for i, d in enumerate(meta['screens']):
        for n, cap in enumerate(d['captures']):
            im = Image.open(os.path.join(root, 'public', 'shots', *cap.split('/'))).convert('RGB'); w, h = im.size; a = d['aspect']
            cw, ch = (w, round(w / a)) if w / h < a else (round(h * a), h); x = (w - cw) // 2 if d['centre'] else 0
            size = (1024, round(1024 / a)) if a > 1 else (round(1024 * a), 1024)
            if cw < size[0]: size = (cw, ch)
            for suffix, k in (('', 1), ('-m', .5)):  # half size for phones
                im.crop((x, 0, x + cw, min(h, ch))).resize((round(size[0] * k), round(size[1] * k)), Image.LANCZOS).save(os.path.join(OUT, 'screen-%d-%d%s.avif' % (i + 1, n + 1, suffix)), quality=64, speed=3)
    # A new address for every bake, because browsers keep these files for a year.
    seen = hashlib.md5()
    for f in sorted(glob.glob(os.path.join(OUT, '*'))):
        if os.path.basename(f).startswith(('stop', 'env', 'screen')): seen.update(open(f, 'rb').read())
    meta['version'] = seen.hexdigest()[:8]; json.dump(meta, open(os.path.join(root, 'src', 'scene', 'counter.json'), 'w'), separators=(',', ':')); print('version', meta['version'])


if __name__ == '__main__': main()
