import logging
import os
import time

from flask import Flask, jsonify, render_template, request

from cache import DigestCache
from clusterer import cluster_articles
from feeds import fetch_all_feeds
from scheduler import HourlyScheduler
from suggester import generate_suggestions

logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger(__name__)

app = Flask(__name__)
cache = DigestCache()

_last_merge_time = 0.0


def run_pipeline():
    global _last_merge_time

    articles, source_stats = fetch_all_feeds()
    logger.info("Fetched %d articles from %d sources",
                len(articles), len(source_stats))

    stories = cluster_articles(
        new_articles=articles,
        existing_stories=cache._stories,
        all_articles=cache._articles_by_id,
        last_merge_time=_last_merge_time,
    )
    _last_merge_time = time.time()

    suggestions = generate_suggestions(articles)
    logger.info("Generated %d trading suggestions", len(suggestions))

    if _last_merge_time - cache._last_prune > 43200:
        pruned = cache.prune_old_stories()
        logger.info("Pruned %d old stories", pruned)

    cache.update_digest(stories, articles, source_stats)
    cache.update_suggestions(suggestions)

    logger.info("Digest updated: %d stories, %d suggestions, top score: %d",
                len(stories), len(suggestions),
                stories[0]["impact_score"] if stories else 0)


scheduler = HourlyScheduler(pipeline_func=run_pipeline, cache=cache)
if os.environ.get("DISABLE_NEWS_SCHEDULER") != "1":
    scheduler.start()


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/motion")
def motion_tool():
    return render_template("motion.html")


@app.route("/api/digest")
def api_digest():
    limit = request.args.get("limit", type=int)
    stories = cache.get_digest(limit=limit)
    stats = cache.get_stats()
    return jsonify({
        "generated_at": time.strftime(
            "%Y-%m-%dT%H:%M:%SZ",
            time.gmtime(stats["last_fetched"])
        ),
        "story_count": len(stories),
        "article_count": stats["total_articles"],
        "source_stats": stats["sources"],
        "stories": stories,
    })


@app.route("/api/story/<story_id>")
def api_story(story_id):
    story = cache.get_story(story_id)
    if not story:
        return jsonify({"error": "Story not found"}), 404
    return jsonify(story)


@app.route("/api/suggestions")
def api_suggestions():
    return jsonify(cache.get_suggestions())


@app.route("/api/refresh", methods=["POST"])
def api_refresh():
    try:
        run_pipeline()
        return jsonify({"status": "ok", **cache.get_stats()})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500


if __name__ == "__main__":
    app.run(
        debug=False,
        threaded=True,
        port=int(os.environ.get("PORT", "8080")),
        use_reloader=False,
    )
