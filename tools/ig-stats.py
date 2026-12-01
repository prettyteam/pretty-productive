#!/usr/bin/env python3
"""Seals the newest Instagram stats into mkt/c/ig.bin for Marketing Proofs (Alexandra 12-01: stats were stuck on Nov 2-8).
The Proofs page decrypts it when it opens and fills the "Newest Instagram insights" box, so new numbers show
without rebuilding Proofs. Data comes from /mnt/project-files/ig-insights/ig-mkt.json (bake_ig.py, Meta Business Suite).
  MKT_CODE=<passcode> python3 tools/ig-stats.py /mnt/project-files/ig-insights/ig-mkt.json"""
import sys, os, re, json
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
meta = json.load(open(os.path.join(REPO, 'mkt', 'c', 'meta.json')))
code = re.sub(r'\s+', '', os.environ['MKT_CODE'])
key = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=bytes.fromhex(meta['salt']), iterations=meta.get('iter', 310000)).derive(code.encode())
data = json.dumps(json.load(open(sys.argv[1])), separators=(',', ':')).encode()
iv = os.urandom(12)
open(os.path.join(REPO, 'mkt', 'c', 'ig.bin'), 'wb').write(iv + AESGCM(key).encrypt(iv, data, None))
print('mkt/c/ig.bin sealed,', len(data), 'bytes')
