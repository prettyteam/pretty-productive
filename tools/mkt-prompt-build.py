#!/usr/bin/env python3
"""Puts the newest monthly Flodesk/Textedly Chrome prompt into Marketing Proofs (Dec 30 2026).
Reads /mnt/project-files/email/chrome-prompt-<yyyy-mm>.md (newest), encrypts it with the marketing passcode
(same key as mkt/c/page.bin, salt from mkt/c/meta.json) and writes mkt/c/prompt.bin. The repo is public:
never commit the plain prompt or the passcode.
Usage: python3 tools/mkt-prompt-build.py PASSCODE [path-to-prompt.md]"""
import glob, json, os, re, sys, calendar
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
code = sys.argv[1]
src = sys.argv[2] if len(sys.argv) > 2 else sorted(glob.glob('/mnt/project-files/email/chrome-prompt-[0-9][0-9][0-9][0-9]-[0-9][0-9].md'))[-1]
m = re.search(r'(\d{4})-(\d{2})', os.path.basename(src))
month = f"{calendar.month_name[int(m.group(2))]} {m.group(1)}" if m else ''
salt = json.load(open(os.path.join(REPO, 'mkt', 'c', 'meta.json')))['salt']
key = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=bytes.fromhex(salt), iterations=310000).derive(code.encode())
iv = os.urandom(12)
data = json.dumps({'month': month, 'text': open(src, encoding='utf-8').read().strip(), 'file': os.path.basename(src)}).encode()
open(os.path.join(REPO, 'mkt', 'c', 'prompt.bin'), 'wb').write(iv + AESGCM(key).encrypt(iv, data, None))
print('wrote mkt/c/prompt.bin for', month or src)
