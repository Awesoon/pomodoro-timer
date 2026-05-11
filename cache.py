import threading
import time
from datetime import datetime, timezone


class DigestCache:
    def __init__(self):
        self._lock = threading.RLock()
        self._stories = {}
        self._articles_by_id = {}
        self._digest = []
        self._last_fetched = 0.0
        self._fetching = False
        self._source_stats = {}
        self._last_prune = 0.0
        self._suggestions = []
        self._suggestions_generated_at = ""

    def is_empty(self):
        return len(self._digest) == 0

    def is_stale(self, ttl_seconds=3600):
        return time.time() - self._last_fetched > ttl_seconds

    def mark_fetching(self):
        with self._lock:
            if self._fetching:
                return False
            self._fetching = True
            return True

    def done_fetching(self):
        with self._lock:
            self._fetching = False

    def update_digest(self, stories, articles, source_stats):
        with self._lock:
            self._stories = {s["story_id"]: s for s in stories}
            self._digest = list(stories)
            for a in articles:
                self._articles_by_id[a["id"]] = a
            self._source_stats = source_stats
            self._last_fetched = time.time()

    def update_suggestions(self, suggestions):
        with self._lock:
            self._suggestions = list(suggestions)
            self._suggestions_generated_at = datetime.now(timezone.utc).isoformat()

    def get_digest(self, limit=None):
        with self._lock:
            stories = self._digest[:limit] if limit else list(self._digest)
            for s in stories:
                previews = []
                for aid in s["article_ids"][-3:]:
                    if aid in self._articles_by_id:
                        previews.append(self._articles_by_id[aid])
                s["article_previews"] = previews
            return stories

    def get_story(self, story_id):
        with self._lock:
            story = self._stories.get(story_id)
            if not story:
                return None
            articles = [
                self._articles_by_id[aid]
                for aid in story["article_ids"]
                if aid in self._articles_by_id
            ]
            articles.sort(key=lambda a: a.get("published", ""))
            return {
                **story,
                "articles": articles,
                "follow_up_summary": self._build_follow_up(story, articles),
            }

    def get_stats(self):
        with self._lock:
            return {
                "total_articles": len(self._articles_by_id),
                "total_stories": len(self._stories),
                "sources": dict(self._source_stats),
                "last_fetched": self._last_fetched,
            }

    def get_suggestions(self):
        with self._lock:
            return {
                "generated_at": self._suggestions_generated_at,
                "suggestions": list(self._suggestions),
            }

    def _build_follow_up(self, story, articles):
        if not articles:
            return "暂无报道"

        first = articles[0]
        last = articles[-1]
        sources = story.get("sources", [])
        trend = story.get("impact_trend", [])

        parts = []
        parts.append("该事件最早由 {} 于 {} 报道。".format(
            first.get("source", "未知来源"), _fmt_time(first.get("published", ""))
        ))

        if len(articles) > 1:
            parts.append("最新进展来自 {}，更新于 {}。".format(
                last.get("source", "未知来源"), _fmt_time(last.get("published", ""))
            ))

        if len(sources) > 1:
            parts.append("共 {} 个消息源跟进此事件。".format(len(sources)))

        if len(articles) > 1:
            parts.append("过去 24 小时内共 {} 篇相关报道。".format(len(articles)))

        if len(trend) >= 2:
            first_score = trend[0].get("score", 0)
            last_score = trend[-1].get("score", 0)
            diff = last_score - first_score
            if diff > 15:
                parts.append("影响趋势：显著上升（{} → {}），该事件正在发酵。".format(first_score, last_score))
            elif diff > 5:
                parts.append("影响趋势：上升（{} → {}），关注度增加。".format(first_score, last_score))
            elif diff < -10:
                parts.append("影响趋势：下降（{} → {}），热度减退。".format(first_score, last_score))
            else:
                parts.append("影响趋势：稳定（{} → {}）。".format(first_score, last_score))

        return "".join(parts)

    def prune_old_stories(self, max_age_days=7):
        with self._lock:
            cutoff = datetime.now(timezone.utc).timestamp() - max_age_days * 86400
            stale_sids = []
            for sid, story in self._stories.items():
                last = story.get("last_updated", "")
                try:
                    t = datetime.fromisoformat(last).timestamp()
                    if t < cutoff:
                        stale_sids.append(sid)
                except Exception:
                    pass

            for sid in stale_sids:
                story = self._stories.pop(sid, None)
                if story:
                    for aid in story.get("article_ids", []):
                        self._articles_by_id.pop(aid, None)

            self._last_prune = time.time()
            return len(stale_sids)


def _fmt_time(iso_str):
    try:
        t = datetime.fromisoformat(iso_str)
        local = t.astimezone()
        return local.strftime("%H:%M")
    except Exception:
        return iso_str[:16] if iso_str else "未知时间"
