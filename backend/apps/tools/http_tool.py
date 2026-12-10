"""Server-side HTTP request tester with SSRF protection (browsers cannot call most APIs because of CORS)."""
import ipaddress
import socket
import time
from urllib.parse import urljoin, urlparse

import requests

MAX_BODY = 200_000
BLOCKED_HEADERS = {"host", "content-length", "connection", "transfer-encoding", "proxy-authorization"}


class Blocked(Exception):
    pass


def check_url(url):
    p = urlparse(url)
    if p.scheme not in ("http", "https"):
        raise Blocked("Only http:// and https:// URLs are allowed.")
    if not p.hostname:
        raise Blocked("Invalid URL.")
    if p.port and p.port not in (80, 443, 8080, 8443, 3000, 5000, 8000):
        raise Blocked("This port is not allowed.")
    try:
        infos = socket.getaddrinfo(p.hostname, p.port or (443 if p.scheme == "https" else 80), proto=socket.IPPROTO_TCP)
    except socket.gaierror:
        raise Blocked("Could not resolve that host.")
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_multicast or ip.is_reserved or ip.is_unspecified:
            raise Blocked("Requests to private or internal addresses are blocked.")
    return p


def send(method, url, headers=None, body=None):
    method = method.upper()
    if method not in ("GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"):
        raise Blocked("Unsupported method.")
    headers = {k: str(v) for k, v in (headers or {}).items() if k.lower() not in BLOCKED_HEADERS}
    headers.setdefault("User-Agent", "CodeMaster-API-Tester/1.0")
    start = time.time()
    for hop in range(4):
        check_url(url)
        resp = requests.request(method, url, headers=headers, data=body if method not in ("GET", "HEAD") else None, timeout=8, allow_redirects=False, stream=True)
        if resp.status_code in (301, 302, 303, 307, 308) and resp.headers.get("Location"):
            url = urljoin(url, resp.headers["Location"])
            if resp.status_code == 303:
                method, body = "GET", None
            resp.close()
            continue
        break
    else:
        raise Blocked("Too many redirects.")
    chunks, size = [], 0
    for chunk in resp.iter_content(8192):
        size += len(chunk)
        chunks.append(chunk)
        if size > MAX_BODY:
            break
    resp.close()
    raw = b"".join(chunks)[:MAX_BODY]
    text = raw.decode(resp.encoding or "utf-8", "replace")
    parsed = None
    if "json" in resp.headers.get("Content-Type", ""):
        try:
            import json
            parsed = json.loads(text)
        except ValueError:
            pass
    return {"status": resp.status_code, "reason": resp.reason, "headers": dict(resp.headers), "body": text, "json": parsed,
            "time_ms": int((time.time() - start) * 1000), "size": size, "truncated": size > MAX_BODY, "final_url": url}
