import hashlib
import logging
import time

logger = logging.getLogger(__name__)

JACCARD_THRESHOLD = 0.35
MERGE_THRESHOLD = 0.6


def _get_keywords(article):
    kw = article.get("keywords", {})
    all_kw = set()
    for tier_list in kw.values():
        for k in tier_list:
            all_kw.add(k.lower().strip())
    if not all_kw:
        all_kw = {article.get("title", "")[:50].lower()}
    return all_kw


def _jaccard(set_a, set_b):
    if not set_a or not set_b:
        return 0.0
    return len(set_a & set_b) / len(set_a | set_b)


def _make_story_id():
    return hashlib.md5(str(time.time()).encode()).hexdigest()[:12]


def _build_story(articles, existing_story=None):
    kw_sets = [_get_keywords(a) for a in articles]
    all_kw = set()
    for ks in kw_sets:
        all_kw |= ks

    top_kw = sorted(all_kw, key=lambda k: sum(1 for ks in kw_sets if k in ks), reverse=True)[:8]

    article_ids = [a["id"] for a in articles]
    scores = [a.get("impact_score", 0) for a in articles]
    times = [a.get("published", "") for a in articles]
    sources = list({a.get("source", "") for a in articles})

    impact_trend = []
    for a in articles:
        impact_trend.append({
            "time": a.get("published", ""),
            "score": a.get("impact_score", 0),
        })

    story_id = existing_story["story_id"] if existing_story else _make_story_id()
    first_seen = min(t for t in times if t) if times else ""
    last_updated = max(t for t in times if t) if times else ""

    return {
        "story_id": story_id,
        "topic": max(articles, key=lambda a: a.get("impact_score", 0)).get("title", "Untitled"),
        "article_ids": article_ids,
        "impact_score": max(scores) if scores else 0,
        "impact_trend": (existing_story.get("impact_trend", []) + impact_trend) if existing_story else impact_trend,
        "keywords": top_kw,
        "sources": list(set((existing_story.get("sources", []) + sources) if existing_story else sources)),
        "first_seen": existing_story["first_seen"] if existing_story and existing_story.get("first_seen") else first_seen,
        "last_updated": last_updated,
    }


def cluster_articles(new_articles, existing_stories, all_articles, last_merge_time=0):
    now = time.time()

    stories = {sid: s.copy() for sid, s in existing_stories.items()}
    unassigned = list(new_articles)

    for article in unassigned[:]:
        art_kw = _get_keywords(article)
        best_j = 0.0
        best_sid = None

        for sid, story in stories.items():
            story_kw = set(story.get("keywords", []))
            j = _jaccard(art_kw, story_kw)
            if j > best_j:
                best_j = j
                best_sid = sid

        if best_j >= JACCARD_THRESHOLD and best_sid:
            story = stories[best_sid]
            article_ids = story["article_ids"] + [article["id"]]
            all_arts = [all_articles.get(aid) for aid in article_ids if aid in all_articles]
            all_arts = [a for a in all_arts if a]
            if article not in all_arts:
                all_arts.append(article)
            stories[best_sid] = _build_story(all_arts, existing_story=story)
            unassigned.remove(article)

    while unassigned:
        seed = unassigned.pop(0)
        group = [seed]
        seed_kw = _get_keywords(seed)

        for other in unassigned[:]:
            if _jaccard(seed_kw, _get_keywords(other)) >= JACCARD_THRESHOLD:
                group.append(other)
                unassigned.remove(other)

        story = _build_story(group)
        stories[story["story_id"]] = story

    if last_merge_time > 0 and (now - last_merge_time) > 43200:
        logger.info("Running periodic merge sweep")
        sids = list(stories.keys())
        merged = set()
        for i in range(len(sids)):
            if sids[i] in merged:
                continue
            for j in range(i + 1, len(sids)):
                if sids[j] in merged:
                    continue
                kw_i = set(stories[sids[i]].get("keywords", []))
                kw_j = set(stories[sids[j]].get("keywords", []))
                if _jaccard(kw_i, kw_j) >= MERGE_THRESHOLD:
                    all_ids = stories[sids[i]]["article_ids"] + stories[sids[j]]["article_ids"]
                    all_arts = [all_articles.get(aid) for aid in all_ids if aid in all_articles]
                    all_arts = [a for a in all_arts if a]
                    all_arts.sort(key=lambda a: a.get("published", ""))
                    stories[sids[i]] = _build_story(all_arts, existing_story=stories[sids[i]])
                    merged.add(sids[j])
                    logger.info(f"Merged story {sids[j]} into {sids[i]}")

        for sid in merged:
            del stories[sid]

    result = sorted(stories.values(), key=lambda s: s["impact_score"], reverse=True)
    return result
