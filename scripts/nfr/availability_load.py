#!/usr/bin/env python3
"""NFR-1 check: response time of the availability request under concurrent load.

Usage: python3 scripts/nfr/availability_load.py [base_url] [users] [requests]
Defaults: http://127.0.0.1:8080, 50 concurrent users, 2000 requests (after 100 warm-up requests).
Target (SRS NFR-1): 95 % of requests answered within 1 s with 50 concurrent users.
Exit code: 0 when the target is met with no failed request, 1 when it is not,
2 when the test could not run (server unreachable or no rooms).
Needs the availability-demo profile: the rooms can only be seen after signing in, so the script signs in once as a demo
student and uses this session for all requests.
Standard library only.
"""
import datetime
import http.cookiejar
import json
import re
import statistics
import sys
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

base = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8080"
users = int(sys.argv[2]) if len(sys.argv) > 2 else 50
total = int(sys.argv[3]) if len(sys.argv) > 3 else 2000

try:
    browser = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    with browser.open(f"{base}/login", timeout=10) as response:
        token = re.search(r'name="_csrf"[^>]*value="([^"]+)"', response.read().decode())
    if token is None:
        raise ValueError("no CSRF token on the sign-in page")
    form = urllib.parse.urlencode({"username": "20270001", "password": "campusdesk-demo", "_csrf": token[1]}).encode()
    browser.open(f"{base}/login", form, timeout=10).close()
    with browser.open(f"{base}/api/rooms", timeout=10) as response:
        rooms = json.load(response)
except (OSError, ValueError) as error:
    print(f"Cannot run the load test: {base}/api/rooms failed: {error}", file=sys.stderr)
    sys.exit(2)
if not rooms:
    print("Cannot run the load test: no rooms. Start the app with the availability-demo profile.", file=sys.stderr)
    sys.exit(2)
today = datetime.date.today().isoformat()
urls = [f"{base}/api/rooms/{room['id']}/availability?date={today}" for room in rooms]


def call(i):
    url = urls[i % len(urls)]
    start = time.perf_counter()
    try:
        with browser.open(url, timeout=10) as response:
            response.read()
            ok = response.status == 200
    except Exception:
        ok = False
    return time.perf_counter() - start, ok


for i in range(100):  # warm-up, not measured
    call(i)

started = time.perf_counter()
with ThreadPoolExecutor(max_workers=users) as pool:
    results = list(pool.map(call, range(total)))
elapsed = time.perf_counter() - started

times = sorted(t for t, ok in results if ok)
errors = sum(1 for _, ok in results if not ok)
print(f"users={users} requests={total} errors={errors} duration={elapsed:.1f}s throughput={total / elapsed:.0f} req/s")
if not times:
    print("NFR-1 FAIL: every request failed")
    sys.exit(1)
p95 = times[int(0.95 * len(times)) - 1]
print(f"p50={statistics.median(times) * 1000:.0f} ms  p95={p95 * 1000:.0f} ms  max={times[-1] * 1000:.0f} ms")
passed = errors == 0 and p95 <= 1.0
print("NFR-1 PASS" if passed else "NFR-1 FAIL")
sys.exit(0 if passed else 1)
