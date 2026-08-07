import json, base64, os, sys, gzip, io

SRC_DIR = '/home/user/ats/audit/source'
OUT_DIR = '/home/user/ats/audit/extracted'
ASSETS_DIR = os.path.join(OUT_DIR, 'assets')

PAGES = {
    'RBA_Business_Services_standalone.html': 'index.html',
    'Our_DNA_standalone.html': 'Our DNA.html',
    'Your_Journey_standalone.html': 'Your Journey.html',
    'The_Hub_standalone.html': 'The Hub.html',
    'Join_Our_Network_standalone.html': 'Join Our Network.html',
    'Lets_Talk_standalone.html': "Let's Talk.html",
}

MIME_EXT = {
    'image/png': 'png', 'image/jpeg': 'jpg', 'image/avif': 'avif',
    'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/gif': 'gif',
    'font/woff2': 'woff2', 'font/woff': 'woff', 'font/ttf': 'ttf',
    'text/javascript': 'js', 'application/javascript': 'js',
    'text/css': 'css',
}

def extract_tag(content, tag):
    pattern = f'<script type="__bundler/{tag}">'
    start = content.find(pattern)
    if start == -1:
        return None
    start += len(pattern)
    end = content.find('</script>', start)
    return content[start:end]

asset_registry = {}  # asset_id -> filename (global, shared across pages since content-addressed by uuid)

def process_asset(asset_id, info):
    if asset_id in asset_registry:
        return asset_registry[asset_id]
    mime = info.get('mime', 'application/octet-stream')
    ext = MIME_EXT.get(mime, 'bin')
    raw = base64.b64decode(info['data'])
    if info.get('compressed'):
        try:
            raw = gzip.decompress(raw)
        except Exception:
            try:
                import zlib
                raw = zlib.decompress(raw)
            except Exception as e:
                print(f'  WARN: failed to decompress {asset_id}: {e}')
    fname = f'{asset_id}.{ext}'
    with open(os.path.join(ASSETS_DIR, fname), 'wb') as f:
        f.write(raw)
    asset_registry[asset_id] = fname
    return fname

report = []

for src_file, out_name in PAGES.items():
    path = os.path.join(SRC_DIR, src_file)
    with open(path, encoding='utf-8') as f:
        content = f.read()

    manifest_raw = extract_tag(content, 'manifest')
    template_raw = extract_tag(content, 'template')
    ext_raw = extract_tag(content, 'ext_resources')
    page_order_raw = extract_tag(content, 'page_order')

    manifest = json.loads(manifest_raw) if manifest_raw else {}
    template = json.loads(template_raw) if template_raw else ''
    ext_resources = json.loads(ext_raw) if ext_raw else None
    page_order = json.loads(page_order_raw) if page_order_raw else []

    # decode all assets in this page's manifest
    local_map = {}
    for asset_id, info in manifest.items():
        fname = process_asset(asset_id, info)
        local_map[asset_id] = fname

    # substitute asset ids in template with relative asset paths
    # references appear as bare uuid strings in src="", url("uuid"), etc.
    new_template = template
    for asset_id, fname in local_map.items():
        new_template = new_template.replace(asset_id, f'assets/{fname}')

    out_path = os.path.join(OUT_DIR, out_name)
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write(new_template)

    report.append({
        'source': src_file,
        'output': out_name,
        'template_chars': len(template),
        'manifest_assets': len(manifest),
        'ext_resources': ext_resources,
        'page_order': page_order,
    })

for r in report:
    print(r)

print()
print('Total unique assets decoded:', len(asset_registry))
