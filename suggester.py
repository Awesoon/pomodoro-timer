import logging

logger = logging.getLogger(__name__)

TICKERS = {
    "AAPL":  {"name_cn": "苹果",       "type": "美股", "tv_symbol": "NASDAQ:AAPL"},
    "NVDA":  {"name_cn": "英伟达",     "type": "美股", "tv_symbol": "NASDAQ:NVDA"},
    "TSLA":  {"name_cn": "特斯拉",     "type": "美股", "tv_symbol": "NASDAQ:TSLA"},
    "MSFT":  {"name_cn": "微软",       "type": "美股", "tv_symbol": "NASDAQ:MSFT"},
    "AMZN":  {"name_cn": "亚马逊",     "type": "美股", "tv_symbol": "NASDAQ:AMZN"},
    "GOOGL": {"name_cn": "谷歌",       "type": "美股", "tv_symbol": "NASDAQ:GOOGL"},
    "META":  {"name_cn": "Meta",       "type": "美股", "tv_symbol": "NASDAQ:META"},
    "AMD":   {"name_cn": "AMD",        "type": "美股", "tv_symbol": "NASDAQ:AMD"},
    "INTC":  {"name_cn": "英特尔",     "type": "美股", "tv_symbol": "NASDAQ:INTC"},
    "BTC":   {"name_cn": "比特币",     "type": "加密货币", "tv_symbol": "BINANCE:BTCUSDT"},
    "ETH":   {"name_cn": "以太坊",     "type": "加密货币", "tv_symbol": "BINANCE:ETHUSDT"},
    "SOL":   {"name_cn": "Solana",     "type": "加密货币", "tv_symbol": "BINANCE:SOLUSDT"},
    "XRP":   {"name_cn": "瑞波币",     "type": "加密货币", "tv_symbol": "BINANCE:XRPUSDT"},
    "DOGE":  {"name_cn": "狗狗币",     "type": "加密货币", "tv_symbol": "BINANCE:DOGEUSDT"},
    "BNB":   {"name_cn": "币安币",     "type": "加密货币", "tv_symbol": "BINANCE:BNBUSDT"},
    "ADA":   {"name_cn": "艾达币",     "type": "加密货币", "tv_symbol": "BINANCE:ADAUSDT"},
    "AVAX":  {"name_cn": "Avalanche",  "type": "加密货币", "tv_symbol": "BINANCE:AVAXUSDT"},
}

TICKER_ALIASES = {
    "AAPL":  ["aapl", "apple", "苹果"],
    "NVDA":  ["nvda", "nvidia", "英伟达"],
    "TSLA":  ["tsla", "tesla", "特斯拉"],
    "MSFT":  ["msft", "microsoft", "微软"],
    "AMZN":  ["amzn", "amazon", "亚马逊"],
    "GOOGL": ["googl", "goog", "google", "alphabet", "谷歌"],
    "META":  ["meta", "facebook"],
    "AMD":   ["amd"],
    "INTC":  ["intc", "intel", "英特尔"],
    "BTC":   ["btc", "bitcoin", "比特币"],
    "ETH":   ["eth", "ethereum", "以太坊"],
    "SOL":   ["sol", "solana"],
    "XRP":   ["xrp", "ripple", "瑞波"],
    "DOGE":  ["doge", "dogecoin", "狗狗币"],
    "BNB":   ["bnb", "币安币"],
    "ADA":   ["ada", "cardano", "艾达币"],
    "AVAX":  ["avax", "avalanche"],
}

SENTIMENT_POSITIVE = [
    "surge", "soar", "skyrocket", "jump", "spike", "boom", "breakout",
    "rally", "rebound", "recovery", "bullish", "bull run",
    "upgrade", "overweight", "record high", "new high", "all-time high",
    "beat", "beats", "outperform", "outperforms", "exceed",
]

SENTIMENT_NEGATIVE = [
    "plunge", "tumble", "nosedive", "sink", "slump", "crater", "collapse",
    "sell-off", "selloff", "bearish", "bear market", "correction",
    "downgrade", "underweight", "record low", "new low",
    "crash", "liquidation", "hack", "exploit", "delist",
    "miss", "misses", "warn", "warning", "cut",
]

STRATEGIES = {
    "突破交易": "当资产价格突破关键阻力位或支撑位时进行交易，适合波动剧烈的行情。",
    "趋势跟踪": "跟随当前市场趋势方向进行交易，顺势而为，适合单边行情。",
    "事件驱动": "基于重大新闻事件预期市场反应进行交易，需密切关注消息面。",
    "抄底反弹": "在价格大幅下跌后寻找反弹机会，适合超跌品种的短期操作。",
    "区间交易": "在价格震荡区间内高抛低吸，适合横盘整理行情。",
    "对冲套利": "利用相关资产之间的价差进行套利交易，适合多资产组合操作。",
}


def analyze_ticker_sentiment(articles, ticker):
    aliases = TICKER_ALIASES.get(ticker, [ticker.lower()])
    relevant = []
    for a in articles:
        text = (a.get("title", "") + " " + a.get("summary", "")).lower()
        if any(alias in text for alias in aliases):
            relevant.append(a)

    bullish = 0
    bearish = 0
    for a in relevant:
        text = (a.get("title", "") + " " + a.get("summary", "")).lower()
        pos = sum(1 for w in SENTIMENT_POSITIVE if w in text)
        neg = sum(1 for w in SENTIMENT_NEGATIVE if w in text)
        if pos > neg:
            bullish += 1
        elif neg > pos:
            bearish += 1

    avg_impact = sum(a.get("impact_score", 0) for a in relevant) / max(len(relevant), 1)
    sources = list(set(a.get("source", "") for a in relevant))

    return {
        "ticker": ticker,
        "article_count": len(relevant),
        "bullish": bullish,
        "bearish": bearish,
        "avg_impact": round(avg_impact, 1),
        "sources": sources,
        "top_articles": sorted(relevant, key=lambda a: a.get("impact_score", 0), reverse=True)[:3],
    }


def _pick_strategy(sentiment):
    total = max(sentiment["bullish"] + sentiment["bearish"], 1)
    bull_ratio = sentiment["bullish"] / total

    if sentiment["article_count"] >= 3 and sentiment["avg_impact"] >= 60:
        if bull_ratio > 0.7 or bull_ratio < 0.3:
            return "突破交易"
        return "事件驱动"
    if bull_ratio > 0.6:
        return "趋势跟踪"
    if bull_ratio < 0.4:
        return "抄底反弹"
    if sentiment["article_count"] <= 2:
        return "区间交易"
    return "对冲套利"


def generate_suggestions(all_articles):
    suggestions = []
    total_articles = max(len(all_articles), 1)

    for ticker, info in TICKERS.items():
        sent = analyze_ticker_sentiment(all_articles, ticker)
        if sent["article_count"] == 0:
            continue

        total_signals = sent["bullish"] + sent["bearish"]
        if total_signals == 0:
            continue

        if sent["bullish"] > sent["bearish"] * 1.5:
            action = "买入"
        elif sent["bearish"] > sent["bullish"] * 1.5:
            action = "卖出"
        else:
            action = "观望"

        raw_conf = min(
            (sent["article_count"] / max(total_articles * 0.1, 1)) * 30
            + (max(sent["bullish"], sent["bearish"]) / max(total_signals, 1)) * 35
            + (sent["avg_impact"] / 100.0) * 35,
            100,
        )
        confidence = max(int(raw_conf), 10)

        strategy = _pick_strategy(sent)

        suggestions.append({
            "ticker": ticker,
            "name_cn": info["name_cn"],
            "type": info["type"],
            "action": action,
            "confidence": confidence,
            "strategy_cn": strategy,
            "strategy_desc": STRATEGIES[strategy],
            "signals": {
                "bullish": sent["bullish"],
                "bearish": sent["bearish"],
                "total_articles": sent["article_count"],
                "avg_impact": sent["avg_impact"],
            },
            "key_articles": [
                {
                    "title": a["title"],
                    "source": a["source"],
                    "impact_score": a["impact_score"],
                    "link": a.get("link", "#"),
                }
                for a in sent["top_articles"]
            ],
            "tradingview_url": "https://www.tradingview.com/chart/?symbol={}".format(
                info["tv_symbol"]
            ),
            "tv_symbol": info["tv_symbol"],
        })

    suggestions.sort(key=lambda s: s["confidence"], reverse=True)
    return suggestions
