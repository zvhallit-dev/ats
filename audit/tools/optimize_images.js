const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const ASSETS = '/home/user/ats/audit/final/assets';
const catalog = JSON.parse(fs.readFileSync('/home/user/ats/audit/image_catalog.json', 'utf8'));
const LOGO_FILE = '343f5aa94f1cb8a1.png';

async function main() {
  const renameMap = {};
  let totalBefore = 0, totalAfter = 0;

  for (const item of catalog) {
    const src = path.join(ASSETS, item.file);
    if (!fs.existsSync(src)) { console.log('MISSING', item.file); continue; }
    const before = fs.statSync(src).size;
    totalBefore += before;

    const ext = item.file.split('.').pop();
    const stem = item.file.slice(0, -(ext.length + 1));
    let img = sharp(src);
    const meta = await img.metadata();

    let outBuf, outExt;

    if (item.file === LOGO_FILE) {
      // fixed 160px display everywhere -> 320px (2x) is ample
      outBuf = await sharp(src).resize(320, 320, { fit: 'cover' }).png({ compressionLevel: 9, palette: true }).toBuffer();
      outExt = 'png';
    } else if (item.is_logo_or_icon) {
      let pipeline = sharp(src);
      if (meta.width > 700) pipeline = pipeline.resize({ width: 700, withoutEnlargement: true });
      if (ext === 'jpg' || ext === 'jpeg') {
        outBuf = await pipeline.jpeg({ quality: 85, mozjpeg: true }).toBuffer();
        outExt = 'jpg';
      } else {
        outBuf = await pipeline.png({ compressionLevel: 9, palette: true }).toBuffer();
        outExt = 'png';
      }
    } else if (ext === 'avif') {
      outBuf = fs.readFileSync(src);
      outExt = 'avif';
    } else {
      // photographic content -> JPEG, cap long edge at 1200px
      let pipeline = sharp(src).flatten({ background: '#ffffff' });
      const longEdge = Math.max(meta.width, meta.height);
      if (longEdge > 1200) {
        pipeline = meta.width >= meta.height
          ? pipeline.resize({ width: 1200, withoutEnlargement: true })
          : pipeline.resize({ height: 1200, withoutEnlargement: true });
      }
      outBuf = await pipeline.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
      outExt = 'jpg';
    }

    const newFname = `${stem}.${outExt}`;
    fs.writeFileSync(path.join(ASSETS, newFname), outBuf);
    if (newFname !== item.file) fs.unlinkSync(src);
    renameMap[item.file] = newFname;
    totalAfter += outBuf.length;
    console.log(item.file, '->', newFname, before, '->', outBuf.length, `(${Math.round(100 - outBuf.length/before*100)}% smaller)`);
  }

  fs.writeFileSync('/home/user/ats/audit/image_rename_map.json', JSON.stringify(renameMap, null, 2));
  console.log('\nTOTAL:', totalBefore, '->', totalAfter, `(${Math.round(100 - totalAfter/totalBefore*100)}% smaller)`);
}
main().catch(e => { console.error(e); process.exit(1); });
