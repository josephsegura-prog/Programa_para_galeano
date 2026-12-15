#!/usr/bin/env sh
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$SCRIPT_DIR/.."

python3 - <<'PY'
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import time
from pathlib import Path

example = Path(".env.example").read_text(encoding="utf-8")
secret = secrets.token_urlsafe(48)


def b64url(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).rstrip(b"=").decode("ascii")


def api_key(role: str) -> str:
    header = b64url(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode())
    payload = b64url(json.dumps({
        "role": role,
        "iss": "supabase",
        "iat": int(time.time()),
        "exp": 4102444800,
    }, separators=(",", ":")).encode())
    signing_input = f"{header}.{payload}"
    signature = hmac.new(secret.encode(), signing_input.encode(), hashlib.sha256).digest()
    return f"{signing_input}.{b64url(signature)}"


values = {
    "POSTGRES_PASSWORD": secrets.token_urlsafe(36),
    "JWT_SECRET": secret,
    "ANON_KEY": api_key("anon"),
    "SERVICE_ROLE_KEY": api_key("service_role"),
    "SECRET_KEY_BASE": secrets.token_urlsafe(48),
    "RELEASE_COOKIE": secrets.token_hex(32),
    "STUDENT_LOGIN_PEPPER": secrets.token_urlsafe(48),
}

for key, value in values.items():
    example, count = re.subn(rf"(?m)^{re.escape(key)}=.*$", f"{key}={value}", example)
    if count != 1:
        raise SystemExit(f".env.example must contain exactly one {key} entry")

try:
    fd = os.open(".env", os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
except FileExistsError:
    raise SystemExit(".env already exists; it was left unchanged")

with os.fdopen(fd, "w", encoding="utf-8") as env_file:
    env_file.write(example)

print("Created .env with fresh local keys (mode 0600). Keep it out of Git.")
PY
