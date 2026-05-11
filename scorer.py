import logging

logger = logging.getLogger(__name__)

TIER1_KEYWORDS = [
    "federal reserve", "interest rate", "rate hike", "rate cut",
    "cpi", "consumer price index", "nonfarm payrolls", "unemployment",
    "gdp", "recession", "inflation", "deflation", "stagflation",
    "sec", "securities and exchange commission", "regulation", "cftc",
    "bitcoin etf", "ethereum etf", "spot etf", "crypto etf",
    "halving", "liquidation", "crash", "all-time high", "all time high",
    "breaking", "exclusive", "urgent", "flash crash",
    "fomc", "federal open market committee", "powell", "jerome powell",
    "quantitative easing", "quantitative tightening", "qe", "qt",
    "treasury yield", "bond yield", "yield curve", "inverted yield",
    "black swan", "systemic risk", "contagion", "bailout",
    "executive order", "tariff", "trade war",
    "jobs report", "jobs data", "payroll",
    "whale", "whale alert", "large transfer",
    "hack", "exploit", "rug pull", "ponzi",
    "delist", "delisting", "suspension",
]

TIER2_KEYWORDS = [
    "s&p 500", "spx", "nasdaq", "dow jones", "dow", "vix", "volatility index",
    "aapl", "apple", "nvda", "nvidia", "tsla", "tesla",
    "msft", "microsoft", "amzn", "amazon", "goog", "googl", "google", "alphabet",
    "meta", "facebook", "amd", "intc", "intel", "avgo", "broadcom",
    "bitcoin", "btc", "ethereum", "eth", "solana", "sol", "xrp", "ripple",
    "bnb", "cardano", "ada", "avalanche", "avax", "dogecoin", "doge",
    "market cap", "market capitalization", "trading volume",
    "options", "futures", "expiry", "open interest",
    "earnings report", "earnings call", "revenue", "guidance",
    "analyst upgrade", "analyst downgrade", "price target",
    "short squeeze", "gamma squeeze",
    "ipo", "direct listing", "spac",
    "stock split", "dividend", "buyback",
    "resistance", "support level", "moving average",
]

TIER3_KEYWORDS = [
    "ai", "artificial intelligence", "semiconductor", "chip", "gpu",
    "openai", "deepseek", "llm", "large language model",
    "defi", "decentralized finance", "nft", "web3", "metaverse",
    "stablecoin", "usdt", "usdc", "tether", "circle",
    "mining", "hash rate", "difficulty", "miner",
    "layer 2", "l2", "rollup", "zk", "zero knowledge",
    "memecoin", "meme coin",
    "surge", "soar", "skyrocket", "jump", "spike", "boom", "breakout",
    "plunge", "tumble", "nosedive", "sink", "slump", "crater", "collapse",
    "rally", "rebound", "recovery", "bullish", "bull run",
    "sell-off", "selloff", "bearish", "bear market", "correction",
    "upgrade", "downgrade", "overweight", "underweight",
    "unlock", "token unlock", "vesting",
    "inflow", "outflow", "capital flow",
    "record high", "record low", "new high",
]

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

SOURCE_CREDIBILITY = {
    "CNBC": 1.0,
    "MarketWatch": 0.90,
    "CoinDesk": 0.85,
    "Cointelegraph": 0.80,
    "Yahoo Finance": 0.75,
}


def score_article(article):
    title = article.get("title", "").lower()
    summary = article.get("summary", "").lower()
    source = article.get("source", "")
    keywords = article.get("keywords", {"tier1": [], "tier2": [], "tier3": []})

    tier1_matches = keywords.get("tier1", [])
    tier2_matches = keywords.get("tier2", [])
    tier3_matches = keywords.get("tier3", [])

    base = min(len(tier1_matches) * 25, 50) + min(len(tier2_matches) * 15, 30) + min(len(tier3_matches) * 8, 20)

    all_kw = tier1_matches + tier2_matches + tier3_matches
    title_words = set(title.split())
    kw_in_title = sum(1 for kw in all_kw if any(t in title_words for t in kw.split()))
    total_kw = max(len(all_kw), 1)
    title_mult = 1.0 + 0.5 * (kw_in_title / total_kw)

    pos_count = sum(1 for w in SENTIMENT_POSITIVE if w in title or w in summary)
    neg_count = sum(1 for w in SENTIMENT_NEGATIVE if w in title or w in summary)
    sentiment_bonus = min((pos_count + neg_count) * 5, 15)

    text_len = max(len(title) + len(summary), 1)
    density = total_kw / (text_len / 100.0 if text_len > 100 else 1.0)
    density_bonus = min(density * 10, 10)

    src_mult = SOURCE_CREDIBILITY.get(source, 0.70)

    score = (base * title_mult + sentiment_bonus + density_bonus) * src_mult
    return min(int(score), 100)


def extract_keywords(title, summary):
    text = f"{title or ''} {summary or ''}".lower()
    tier1 = []
    tier2 = []
    tier3 = []

    for kw in TIER1_KEYWORDS:
        if kw in text:
            tier1.append(kw)

    for kw in TIER2_KEYWORDS:
        if kw in text:
            tier2.append(kw)

    for kw in TIER3_KEYWORDS:
        if kw in text:
            tier3.append(kw)

    return {"tier1": tier1, "tier2": tier2, "tier3": tier3}
