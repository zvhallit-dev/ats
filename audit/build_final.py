import json, base64, os, hashlib, gzip, re, subprocess, sys

SRC_DIR = '/home/user/ats/audit/source'
OUT_DIR = '/home/user/ats/audit/final'
ASSETS_DIR = os.path.join(OUT_DIR, 'assets')
os.makedirs(ASSETS_DIR, exist_ok=True)

PAGES = [
    ('RBA_Business_Services_standalone.html', 'index.html', 'Home', '/'),
    ('Our_DNA_standalone.html', 'our-dna.html', 'Our DNA', '/our-dna'),
    ('Your_Journey_standalone.html', 'your-journey.html', 'Your Journey', '/your-journey'),
    ('The_Hub_standalone.html', 'the-hub.html', 'The Hub', '/the-hub'),
    ('Join_Our_Network_standalone.html', 'join-our-network.html', 'Join Our Network', '/join-our-network'),
    ('Lets_Talk_standalone.html', 'lets-talk.html', "Let's Talk", '/lets-talk'),
]
SITE = 'https://rbabusiness.sa'

MIME_EXT = {
    'image/png': 'png', 'image/jpeg': 'jpg', 'image/avif': 'avif',
    'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/gif': 'gif',
    'font/woff2': 'woff2', 'font/woff': 'woff', 'font/ttf': 'ttf',
}

def extract_tag(content, tag):
    pattern = f'<script type="__bundler/{tag}">'
    start = content.find(pattern)
    if start == -1:
        return None
    start += len(pattern)
    end = content.find('</script>', start)
    return content[start:end]

# ---------- Pass 1: load all pages, dedup non-JS assets by content hash ----------
hash_to_fname = {}
hash_to_bytes = {}
hash_to_mime = {}
page_data = []

for src_file, out_file, name, slug in PAGES:
    content = open(os.path.join(SRC_DIR, src_file), encoding='utf-8').read()
    manifest = json.loads(extract_tag(content, 'manifest'))
    template = json.loads(extract_tag(content, 'template'))
    page_data.append({
        'src_file': src_file, 'out_file': out_file, 'name': name, 'slug': slug,
        'manifest': manifest, 'template': template, 'uuid_to_path': {},
    })

for pd in page_data:
    for uuid, info in pd['manifest'].items():
        mime = info.get('mime', '')
        if mime in ('text/javascript', 'application/javascript'):
            continue
        raw = base64.b64decode(info['data'])
        if info.get('compressed'):
            raw = gzip.decompress(raw)
        h = hashlib.sha256(raw).hexdigest()[:16]
        if h not in hash_to_fname:
            ext = MIME_EXT.get(mime, 'bin')
            hash_to_fname[h] = f'{h}.{ext}'
            hash_to_bytes[h] = raw
            hash_to_mime[h] = mime
        pd['uuid_to_path'][uuid] = 'assets/' + hash_to_fname[h]

print(f'Unique non-JS assets: {len(hash_to_fname)}')

# write deduped originals to disk (pre-optimization)
for h, fname in hash_to_fname.items():
    with open(os.path.join(ASSETS_DIR, fname), 'wb') as f:
        f.write(hash_to_bytes[h])

# ---------- Pass 2: shared JS runtime (react, react-dom, newest engine) ----------
# Use the newest dc-runtime build (the one shipped on 5 of 6 pages) for consistency
# across the whole site instead of Home's slightly older copy.
engine_source_page = 'Our_DNA_standalone.html'
content = open(os.path.join(SRC_DIR, engine_source_page), encoding='utf-8').read()
manifest = json.loads(extract_tag(content, 'manifest'))

def decode_js(info):
    raw = base64.b64decode(info['data'])
    if info.get('compressed'):
        raw = gzip.decompress(raw)
    return raw

react_bytes = react_dom_bytes = engine_bytes = None
for uuid, info in manifest.items():
    if info.get('mime') not in ('text/javascript', 'application/javascript'):
        continue
    raw = decode_js(info)
    if b'react.production.min.js' in raw[:200] or b'React' in raw[:80] and b'ReactDOM' not in raw[:2000]:
        pass
    if b'@license React' in raw[:100] and b'react-dom' in raw[:200]:
        react_dom_bytes = raw
    elif b'@license React' in raw[:100]:
        react_bytes = raw
    elif b'GENERATED from dc-runtime' in raw[:100]:
        engine_bytes = raw

assert react_bytes and react_dom_bytes and engine_bytes, 'failed to identify JS assets'

with open(os.path.join(ASSETS_DIR, 'react.js'), 'wb') as f:
    f.write(react_bytes)
with open(os.path.join(ASSETS_DIR, 'react-dom.js'), 'wb') as f:
    f.write(react_dom_bytes)
with open(os.path.join(ASSETS_DIR, 'dc-runtime.js'), 'wb') as f:
    f.write(engine_bytes)

print('Wrote react.js', len(react_bytes), 'bytes')
print('Wrote react-dom.js', len(react_dom_bytes), 'bytes')
print('Wrote dc-runtime.js', len(engine_bytes), 'bytes')

# ---------- Save manifest for next stage (image optimization + template fixes) ----------
import pickle
with open('/home/user/ats/audit/build_state.pkl', 'wb') as f:
    pickle.dump({'page_data': page_data, 'hash_to_fname': hash_to_fname, 'hash_to_mime': hash_to_mime}, f)

print('Stage 1 complete.')
