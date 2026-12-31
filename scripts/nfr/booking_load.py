#!/usr/bin/env python3
"""NFR-2 check: response time of the reservation request under concurrent load.

Usage: python3 scripts/nfr/booking_load.py [base_url] [users] [requests]
Defaults: http://127.0.0.1:8080, 20 concurrent users, 400 requests.
Target (SRS NFR-2): 95 % of reservation requests answered within 2 s with 20 concurrent users.

Needs the availability-demo profile. Each simulated user has its own session, signed in as
one of the two demo students. Every request asks for a free slot on a future date, within the
daily quota, so every one must be stored (HTTP 201). The script therefore ADDS reservations:
use a throwaway database, and a fresh one for each run.
Exit code: 0 when the target is met with no failed request, 1 when it is not,
2 when the test could not run.
Standard library only.
"""
import datetime
import http.cookiejar
import itertools
import json
import queue
import re
import statistics
import sys
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

DEMO_STUDENTS = ("aylin", "mehmet")
DEMO_PASSWORD = "campusdesk-demo"
QUOTA = 2

base = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8080"
users = int(sys.argv[2]) if len(sys.argv) > 2 else 20
total = int(sys.argv[3]) if len(sys.argv) > 3 else 400


class Session:
    def __init__(self, username):
        self.username = username
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        with self.opener.open(f"{base}/login", timeout=10) as response:
            token = re.search(r'name="_csrf"[^>]*value="([^"]+)"', response.read().decode())
        if token is None:
            raise ValueError("no CSRF token on the sign-in page")
        form = urllib.parse.urlencode(
            {"username": username, "password": DEMO_PASSWORD, "_csrf": token[1]}).encode()
        self.opener.open(f"{base}/login", form, timeout=10).close()
        self.session = self.get("/api/session")
        if self.session["username"] != username:
            raise ValueError(f"sign-in as {username} failed; is the availability-demo profile active?")

    def get(self, path):
        with self.opener.open(base + path, timeout=10) as response:
            return json.load(response)

    def book(self, room, date, start, end):
        body = json.dumps({"roomId": room, "date": date, "start": start, "end": end}).encode()
        request = urllib.request.Request(f"{base}/api/reservations", body, {
            "Content-Type": "application/json", self.session["csrfHeader"]: self.session["csrfToken"]})
        with self.opener.open(request, timeout=10) as response:
            response.read()
            return response.status == 201


def slots(rooms):
    """Free, non-overlapping one-hour slots: per student and date, no more than the quota."""
    date = datetime.date.today() + datetime.timedelta(days=30)
    while True:
        for index, username in enumerate(DEMO_STUDENTS):
            for n in range(QUOTA):
                hour = 8 + index * QUOTA + n
                yield username, rooms[n % len(rooms)], date.isoformat(), f"{hour:02}:00", f"{hour + 1:02}:00"
        date += datetime.timedelta(days=1)


def book(slot):
    username, *details = slot
    session = idle[username].get()  # one request at a time per session, like a real user
    started = time.perf_counter()
    try:
        ok = session.book(*details)
    except Exception:
        ok = False
    elapsed = time.perf_counter() - started
    idle[username].put(session)
    return elapsed, ok


try:
    sessions = [Session(DEMO_STUDENTS[i % len(DEMO_STUDENTS)]) for i in range(users)]
    open_rooms = [room["id"] for room in sessions[0].get("/api/rooms") if room["open"]]
except (OSError, ValueError, KeyError) as error:
    print(f"Cannot run the load test on {base}: {error}", file=sys.stderr)
    sys.exit(2)
if not open_rooms:
    print("Cannot run the load test: no open rooms.", file=sys.stderr)
    sys.exit(2)

idle = {username: queue.Queue() for username in DEMO_STUDENTS}
for session in sessions:
    idle[session.username].put(session)
requests = list(itertools.islice(slots(open_rooms), total))

started = time.perf_counter()
with ThreadPoolExecutor(max_workers=users) as pool:
    results = list(pool.map(book, requests))
duration = time.perf_counter() - started

times = sorted(t for t, ok in results if ok)
errors = total - len(times)
print(f"users={users} requests={total} errors={errors} duration={duration:.1f}s throughput={total / duration:.0f} req/s")
if not times:
    print("NFR-2 FAIL: every request failed")
    sys.exit(1)
p95 = times[int(0.95 * len(times)) - 1]
print(f"p50={statistics.median(times) * 1000:.0f} ms  p95={p95 * 1000:.0f} ms  max={times[-1] * 1000:.0f} ms")
passed = errors == 0 and p95 <= 2.0
print("NFR-2 PASS" if passed else "NFR-2 FAIL")
sys.exit(0 if passed else 1)
