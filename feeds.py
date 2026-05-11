import hashlib
import logging
import re
from datetime import datetime, timedelta, timezone

import feedparser
import requests
from dateutil import parser as dateparser

from scorer import extract_keywords, score_article

logger = logging.getLogger(__name__)

DATE_WINDOW_HOURS = 24

FEEDS = [
    ("Yahoo Finance", "https://finance.yahoo.com/news/rssindex"),
    ("CNBC", "https://www.cnbc.com/id/100003114/device/rss/rss.html"),
    ("MarketWatch", "https://feeds.content.dowjones.io/public/rss/mw_topstories"),
    ("CoinDesk", "https://www.coindesk.com/arc/outboundfeeds/rss/"),
    ("Cointelegraph", "https://cointelegraph.com/rss"),
]


def is_today(published_date):
    if published_date is None:
        return True
    now = datetime.now(timezone.utc)
    window = timedelta(hours=DATE_WINDOW_HOURS / 2)
    return now - window <= published_date <= now + window


def normalize_entry(entry, source_name):
    pid = entry.get("id") or hashlib.md5(
        f"{entry.get('title', '')}{entry.get('link', '')}".encode()
    ).hexdigest()[:16]

    published = None
    if hasattr(entry, "published_parsed") and entry.published_parsed:
        try:
            from calendar import timegm
            published = datetime.fromtimestamp(timegm(entry.published_parsed), tz=timezone.utc)
        except Exception:
            pass
    if published is None and hasattr(entry, "published"):
        try:
            published = dateparser.parse(entry.published)
            if published.tzinfo is None:
                published = published.replace(tzinfo=timezone.utc)
        except Exception:
            published = datetime.now(timezone.utc)
    if published is None:
        published = datetime.now(timezone.utc)

    if hasattr(published, "tzinfo") and published.tzinfo is None:
        published = published.replace(tzinfo=timezone.utc)

    title = entry.get("title", "No Title").strip()
    summary = entry.get("summary", "")
    summary = re.sub(r"<[^>]+>", "", summary)[:300].strip()

    article = {
        "id": pid,
        "title": title,
        "source": source_name,
        "published": published.isoformat(),
        "summary": summary,
        "link": entry.get("link", "#"),
    }
    article["keywords"] = extract_keywords(title, summary)
    article["impact_score"] = score_article(article)
    return article


def fetch_all_feeds():
    all_entries = []
    source_stats = {}

    for name, url in FEEDS:
        try:
            logger.info("Fetching %s: %s", name, url)
            resp = requests.get(url, timeout=10, headers={"User-Agent": "Mozilla/5.0"})
            resp.raise_for_status()
            feed = feedparser.parse(resp.content)
            if feed.bozo and len(feed.entries) == 0:
                logger.warning("Bozo feed with 0 entries: %s", name)
                continue

            count = 0
            for entry in feed.entries:
                article = normalize_entry(entry, name)
                pub = None
                try:
                    pub = datetime.fromisoformat(article["published"])
                except Exception:
                    pass
                if is_today(pub):
                    all_entries.append(article)
                    count += 1
            source_stats[name] = count
            logger.info("  -> %d articles from %s", count, name)
        except Exception as e:
            logger.warning("Failed to fetch %s: %s", name, e)
            source_stats[name] = 0

    deduped = {}
    for entry in all_entries:
        key = hashlib.md5(
            f"{entry['title']}{entry['source']}".encode()
        ).hexdigest()
        if key not in deduped:
            deduped[key] = entry

    result = list(deduped.values())
    result.sort(key=lambda e: e["impact_score"], reverse=True)
    return result, source_stats
