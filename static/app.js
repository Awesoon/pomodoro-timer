(function () {
  const digestList = document.getElementById("digest-list");
  const loading = document.getElementById("loading");
  const lastUpdated = document.getElementById("last-updated");
  const articleCount = document.getElementById("article-count");
  const btnRefresh = document.getElementById("btn-refresh");
  const digestView = document.getElementById("digest-view");
  const storyView = document.getElementById("story-view");
  const storyDetail = document.getElementById("story-detail");
  const btnBack = document.getElementById("btn-back");

  let autoTimer = null;
  let cachedDigest = null;

  var SOURCE_CN = {
    "Yahoo Finance": "雅虎财经",
    "CNBC": "CNBC 财经",
    "MarketWatch": "市场观察",
    "CoinDesk": "CoinDesk 加密",
    "Cointelegraph": "Cointelegraph",
    "Reuters": "路透社",
  };

  var KW_CN = {
    "federal reserve": "美联储", "interest rate": "利率", "rate hike": "加息", "rate cut": "降息",
    "cpi": "CPI", "inflation": "通胀", "recession": "衰退", "gdp": "GDP",
    "sec": "SEC", "regulation": "监管", "bitcoin etf": "比特币ETF", "ethereum etf": "以太坊ETF",
    "crash": "暴跌", "all-time high": "历史新高", "breaking": "突发",
    "fomc": "FOMC", "powell": "鲍威尔", "treasury yield": "国债收益率",
    "tariff": "关税", "trade war": "贸易战", "whale": "巨鲸",
    "hack": "黑客", "exploit": "漏洞攻击", "liquidation": "清算",
    "s&p 500": "标普500", "nasdaq": "纳斯达克", "dow jones": "道琼斯", "vix": "VIX恐慌指数",
    "aapl": "苹果", "apple": "苹果", "nvda": "英伟达", "nvidia": "英伟达",
    "tsla": "特斯拉", "tesla": "特斯拉", "msft": "微软", "microsoft": "微软",
    "amzn": "亚马逊", "amazon": "亚马逊", "goog": "谷歌", "google": "谷歌",
    "meta": "Meta", "amd": "AMD", "intel": "英特尔", "broadcom": "博通",
    "bitcoin": "比特币", "btc": "BTC", "ethereum": "以太坊", "eth": "ETH",
    "solana": "Solana", "sol": "SOL", "xrp": "XRP", "ripple": "瑞波",
    "dogecoin": "狗狗币", "doge": "DOGE", "cardano": "ADA", "avalanche": "AVAX",
    "ai": "AI", "artificial intelligence": "人工智能", "semiconductor": "半导体",
    "chip": "芯片", "gpu": "GPU", "openai": "OpenAI",
    "defi": "DeFi", "nft": "NFT", "web3": "Web3", "stablecoin": "稳定币",
    "mining": "挖矿", "hash rate": "算力", "memecoin": "模因币",
    "surge": "暴涨", "soar": "飙升", "rally": "反弹", "bullish": "看涨",
    "plunge": "暴跌", "tumble": "大跌", "sell-off": "抛售", "bearish": "看跌",
    "upgrade": "升级", "downgrade": "降级", "earnings": "财报",
    "etf": "ETF", "ipo": "IPO", "dividend": "分红", "buyback": "回购",
    "options": "期权", "futures": "期货",
  };

  function cnSource(name) { return SOURCE_CN[name] || name; }
  function cnKeyword(kw) { return KW_CN[kw.toLowerCase()] || kw; }

  function showLoading() {
    loading.classList.remove("hidden");
  }

  function hideLoading() {
    loading.classList.add("hidden");
  }

  async function fetchJSON(url, opts) {
    const resp = await fetch(url, opts || {});
    if (!resp.ok) throw new Error("HTTP " + resp.status);
    return resp.json();
  }

  async function loadDigest() {
    showLoading();
    try {
      const data = await fetchJSON("/api/digest");
      cachedDigest = data;
      renderDigest(data);
    } catch (e) {
      console.error(e);
      digestList.innerHTML = '<p style="color:var(--text-secondary);text-align:center;padding:60px;">加载失败，请检查服务状态</p>';
    }
    hideLoading();
  }

  function renderDigest(data) {
    digestList.innerHTML = "";

    if (data.story_count !== undefined) {
      lastUpdated.textContent = "更新于 " + new Date(data.generated_at).toLocaleTimeString("zh-CN");
      articleCount.textContent = data.article_count + " 篇文章 · " + data.story_count + " 个事件";
    }

    if (!data.stories || data.stories.length === 0) {
      digestList.innerHTML = '<p style="color:var(--text-secondary);text-align:center;padding:60px;">暂无新闻</p>';
      return;
    }

    data.stories.forEach(function (s, i) {
      const card = document.createElement("div");
      card.className = "story-card";
      card.addEventListener("click", function () { openStory(s.story_id); });

      const previews = (s.article_previews || []).map(function (a) {
        return '<div class="preview-line"><span class="preview-source">' + esc(cnSource(a.source)) + '</span><span class="preview-title">' + esc(a.title) + '</span></div>';
      }).join("");

      const tags = (s.keywords || []).slice(0, 5).map(function (k) {
        return '<span class="kw-tag">' + esc(cnKeyword(k)) + '</span>';
      }).join("");

      card.innerHTML =
        '<div class="card-rank">#' + (i + 1) + '</div>' +
        '<div class="story-header">' +
          '<h2 class="story-topic">' + esc(s.topic) + '</h2>' +
          '<div class="impact-section">' +
            '<div class="impact-bar-wrap"><div class="impact-bar" style="width:' + (s.impact_score || 0) + '%"></div></div>' +
            '<span class="impact-score">' + (s.impact_score || 0) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="story-meta">' +
          '<span>' + (s.sources || []).length + ' 个来源</span>' +
          '<span>' + (s.article_ids || []).length + ' 篇文章</span>' +
          '<span>' + formatTime(s.last_updated) + '</span>' +
        '</div>' +
        '<div class="story-keywords">' + tags + '</div>' +
        '<div class="story-previews">' + previews + '</div>';
      digestList.appendChild(card);
    });
  }

  async function openStory(storyId) {
    showLoading();
    try {
      const data = await fetchJSON("/api/story/" + storyId);
      renderStoryDetail(data);
      digestView.classList.add("hidden");
      storyView.classList.remove("hidden");
    } catch (e) {
      console.error(e);
    }
    hideLoading();
  }

  function renderStoryDetail(data) {
    const articles = (data.articles || []).map(function (a) {
      return '<div class="timeline-entry">' +
        '<div class="timeline-dot"></div>' +
        '<div class="timeline-content">' +
          '<div class="tl-meta">' +
            '<span class="tl-source">' + esc(cnSource(a.source)) + '</span>' +
            '<span>' + formatTime(a.published) + '</span>' +
            '<span class="tl-score">冲击力 ' + (a.impact_score || 0) + '</span>' +
          '</div>' +
          '<h4 class="tl-title"><a href="' + esc(a.link) + '" target="_blank" rel="noopener">' + esc(a.title) + '</a></h4>' +
          (a.summary ? '<p class="tl-summary">' + esc(a.summary) + '</p>' : '') +
        '</div></div>';
    }).join("");

    const trend = (data.impact_trend || []);
    const trendBars = trend.map(function (p) {
      const h = Math.max(4, (p.score || 0) * 0.9);
      return '<div class="trend-bar">' +
        '<div class="trend-bar-fill" style="height:' + h + 'px"></div>' +
        '<span class="trend-score">' + p.score + '</span>' +
        '<span class="trend-label">' + formatTime(p.time) + '</span></div>';
    }).join("");

    storyDetail.innerHTML =
      '<div class="story-detail-header">' +
        '<h2>' + esc(data.topic) + '</h2>' +
        '<div class="impact-bar-wrap large"><div class="impact-bar" style="width:' + (data.impact_score || 0) + '%"></div></div>' +
        '<span style="font-size:14px;color:var(--yellow);font-weight:700;">冲击力 ' + (data.impact_score || 0) + ' / 100</span>' +
        '<div style="margin-top:12px;font-size:13px;color:var(--text-secondary);">' +
          (data.sources || []).length + ' 个来源 · ' + (data.articles || []).length + ' 篇文章 · ' +
          '首发 ' + formatTime(data.first_seen) + ' · 更新 ' + formatTime(data.last_updated) +
        '</div>' +
      '</div>' +
      '<div class="follow-up-summary">' + esc(data.follow_up_summary || "暂无跟进摘要") + '</div>' +
      '<div class="impact-trend-section">' +
        '<h3>影响趋势</h3>' +
        '<div class="trend-chart">' + (trend.length > 0 ? trendBars : '<span style="color:var(--text-secondary)">无趋势数据</span>') + '</div>' +
      '</div>' +
      '<div class="article-timeline"><h3>报道时间线</h3>' + articles + '</div>';
  }

  function closeStory() {
    storyView.classList.add("hidden");
    digestView.classList.remove("hidden");
    if (cachedDigest) { renderDigest(cachedDigest); }
  }

  async function forceRefresh() {
    btnRefresh.classList.add("spinning");
    try {
      await fetchJSON("/api/refresh", { method: "POST" });
      await Promise.all([loadDigest(), loadSuggestions()]);
    } catch (e) { console.error(e); }
    btnRefresh.classList.remove("spinning");
  }

  async function loadSuggestions() {
    try {
      const data = await fetchJSON("/api/suggestions");
      renderSuggestions(data);
    } catch (e) { console.error(e); }
  }

  function renderSuggestions(data) {
    const section = document.getElementById("suggestions-section");
    const list = document.getElementById("suggestions-list");
    list.innerHTML = "";

    if (!data.suggestions || data.suggestions.length === 0) {
      section.classList.add("hidden");
      return;
    }
    section.classList.remove("hidden");

    const actionColors = { "买入": "green", "卖出": "red", "观望": "yellow" };

    data.suggestions.forEach(function (s) {
      const color = actionColors[s.action] || "yellow";
      const card = document.createElement("div");
      card.className = "suggestion-card";

      const articles = (s.key_articles || []).map(function (a) {
        return '<div class="sug-art">' +
          '<span class="sug-art-source">' + esc(cnSource(a.source)) + '</span>' +
          '<a href="' + esc(a.link) + '" target="_blank" rel="noopener" class="sug-art-title">' + esc(a.title) + '</a>' +
          '<span class="sug-art-impact">冲击力 ' + a.impact_score + '</span></div>';
      }).join("");

      card.innerHTML =
        '<div class="sug-header">' +
          '<div class="sug-ticker-info">' +
            '<span class="sug-ticker">' + esc(s.ticker) + '</span>' +
            '<span class="sug-name">' + esc(s.name_cn) + '</span>' +
            '<span class="sug-type-badge">' + esc(s.type) + '</span>' +
          '</div>' +
          '<span class="sug-action-badge badge-' + color + '">' + esc(s.action) + '</span>' +
        '</div>' +
        '<div class="sug-confidence">' +
          '<span class="sug-label">信心度</span>' +
          '<span class="sug-conf-value">' + s.confidence + '%</span>' +
          '<div class="confidence-bar-wrap"><div class="confidence-bar-fill" style="width:' + s.confidence + '%;background:var(--' + color + ')"></div></div>' +
        '</div>' +
        '<div class="sug-strategy">' +
          '<span class="sug-label">策略</span>' +
          '<span class="sug-strategy-name">' + esc(s.strategy_cn) + '</span>' +
          '<span class="sug-strategy-desc">' + esc(s.strategy_desc) + '</span>' +
        '</div>' +
        '<div class="sug-signals">' +
          '<span class="sug-label">信号</span>' +
          '<span class="sig-bull">看涨 ' + s.signals.bullish + '</span>' +
          '<span class="sig-bear">看跌 ' + s.signals.bearish + '</span>' +
          '<span class="sig-articles">' + s.signals.total_articles + ' 篇相关</span>' +
          '<span class="sig-impact">均分 ' + s.signals.avg_impact + '</span>' +
        '</div>' +
        (articles ? '<div class="sug-key-articles">' + articles + '</div>' : '') +
        '<div class="sug-actions">' +
          '<a href="' + esc(s.tradingview_url) + '" target="_blank" rel="noopener" class="tv-link">在 TradingView 查看 ' + esc(s.ticker) + ' 图表 →</a>' +
        '</div>';
      list.appendChild(card);
    });
  }

  function formatTime(isoStr) {
    try {
      const d = new Date(isoStr);
      const now = new Date();
      const diff = now - d;
      const mins = Math.floor(diff / 60000);
      if (mins < 0) return d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
      if (mins < 1) return "刚刚";
      if (mins < 60) return mins + " 分钟前";
      const hours = Math.floor(mins / 60);
      if (hours < 24) return hours + " 小时前";
      return d.toLocaleDateString("zh-CN");
    } catch (e) { return ""; }
  }

  function esc(str) {
    const div = document.createElement("div");
    div.textContent = str || "";
    return div.innerHTML;
  }

  btnRefresh.addEventListener("click", forceRefresh);
  btnBack.addEventListener("click", closeStory);

  autoTimer = setInterval(function () {
    loadDigest();
    loadSuggestions();
  }, 3600000);

  loadDigest();
  loadSuggestions();
})();
