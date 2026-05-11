import logging
import threading
import time

logger = logging.getLogger(__name__)


class HourlyScheduler:
    def __init__(self, pipeline_func, cache, interval_seconds=3600):
        self._pipeline = pipeline_func
        self._cache = cache
        self._interval = interval_seconds
        self._thread = None
        self._stop_event = threading.Event()

    def start(self):
        if self._cache.is_empty():
            logger.info("Cache empty, running initial fetch")
            self._safe_run()

        self._thread = threading.Thread(target=self._run, daemon=True)
        self._thread.start()
        logger.info("Scheduler started (interval=%ds)", self._interval)

    def stop(self):
        self._stop_event.set()

    def run_now(self):
        self._safe_run()

    def _run(self):
        while not self._stop_event.is_set():
            slept = 0
            while slept < self._interval and not self._stop_event.is_set():
                time.sleep(1)
                slept += 1
            if not self._stop_event.is_set():
                self._safe_run()

    def _safe_run(self):
        try:
            logger.info("Scheduler: running pipeline")
            self._pipeline()
        except Exception:
            logger.exception("Pipeline run failed")
