from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from threading import Lock


class InMemoryRateLimiter:
    """Simple demonstration limiter; not suitable for multi-worker deployments."""

    def __init__(self, per_minute: int, per_day: int):
        self.per_minute = per_minute
        self.per_day = per_day
        self.minute_requests = defaultdict(deque)
        self.day_requests = defaultdict(deque)
        self.lock = Lock()

    def check(self, client_id: str) -> bool:
        now = datetime.now(timezone.utc)
        minute_cutoff = now - timedelta(seconds=60)
        day_cutoff = now - timedelta(days=1)

        with self.lock:
            minute_queue = self.minute_requests[client_id]
            day_queue = self.day_requests[client_id]

            while minute_queue and minute_queue[0] <= minute_cutoff:
                minute_queue.popleft()
            while day_queue and day_queue[0] <= day_cutoff:
                day_queue.popleft()

            if len(minute_queue) >= self.per_minute or len(day_queue) >= self.per_day:
                return False

            minute_queue.append(now)
            day_queue.append(now)
            return True
