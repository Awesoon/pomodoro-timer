(function () {
  const $ = (id) => document.getElementById(id);

  const els = {
    fileInput: $("figma-file"),
    jsonInput: $("json-input"),
    importJson: $("import-json"),
    sampleBtn: $("sample-btn"),
    importStatus: $("import-status"),
    layerTree: $("layer-tree"),
    layerCount: $("layer-count"),
    layerFilter: $("layer-filter"),
    fileName: $("file-name"),
    sourceViewport: $("source-viewport"),
    targetViewport: $("target-viewport"),
    sourceFrame: $("source-frame"),
    targetFrame: $("target-frame"),
    sourceStage: $("source-stage"),
    targetStage: $("target-stage"),
    sourceSize: $("source-size"),
    targetSize: $("target-size"),
    playBtn: $("play-btn"),
    resetTargetBtn: $("reset-target-btn"),
    commitTargetBtn: $("commit-target-btn"),
    motionSummary: $("motion-summary"),
    timelineList: $("timeline-list"),
    selectedType: $("selected-type"),
    selectedEmpty: $("selected-empty"),
    inspectorFields: $("inspector-fields"),
    fieldName: $("field-name"),
    fieldX: $("field-x"),
    fieldY: $("field-y"),
    fieldW: $("field-w"),
    fieldH: $("field-h"),
    fieldOpacity: $("field-opacity"),
    fieldRotation: $("field-rotation"),
    durationInput: $("duration-input"),
    durationOutput: $("duration-output"),
    staggerInput: $("stagger-input"),
    staggerOutput: $("stagger-output"),
    easingSelect: $("easing-select"),
    exportCode: $("export-code"),
    copyExport: $("copy-export"),
    botStatus: $("bot-status"),
    botLog: $("bot-log"),
    botForm: $("bot-form"),
    botInput: $("bot-input"),
    botTargetChip: $("bot-target-chip"),
    layersToggle: $("layers-toggle"),
    layersToggleLabel: $("layers-toggle-label"),
    layersBody: $("layers-body"),
    modeBot: $("mode-bot"),
    modeDirect: $("mode-direct"),
    presetSelect: $("preset-select"),
    presetName: $("preset-name"),
    savePreset: $("save-preset"),
    curveValue: $("curve-value"),
    curvePath: $("curve-path"),
    curveP1: $("curve-p1"),
    curveP2: $("curve-p2"),
    curveX1: $("curve-x1"),
    curveY1: $("curve-y1"),
    curveX2: $("curve-x2"),
    curveY2: $("curve-y2"),
    appendCurve: $("append-curve"),
    directGenerate: $("direct-generate"),
  };

  const CONTAINER_TYPES = new Set([
    "FRAME",
    "GROUP",
    "COMPONENT",
    "COMPONENT_SET",
    "INSTANCE",
    "SECTION",
  ]);

  const SHAPE_TYPES = new Set([
    "RECTANGLE",
    "ELLIPSE",
    "POLYGON",
    "STAR",
    "LINE",
    "VECTOR",
    "BOOLEAN_OPERATION",
  ]);

  const STORAGE_KEY = "motion-composer-presets";
  const BUILT_IN_PRESETS = [
    {
      id: "intro-rise",
      name: "Intro rise",
      prompt: "从下往上淡入，轻微放大",
      duration: 900,
      stagger: 35,
      easing: "cubic-bezier(.2,.8,.2,1)",
      builtIn: true,
    },
    {
      id: "pop-focus",
      name: "Pop focus",
      prompt: "弹出淡入，放大一点，节奏更有弹性",
      duration: 620,
      stagger: 0,
      easing: "cubic-bezier(.7,0,.2,1)",
      builtIn: true,
    },
    {
      id: "slide-left",
      name: "Slide left",
      prompt: "从左侧滑入并淡入",
      duration: 760,
      stagger: 25,
      easing: "cubic-bezier(.2,.8,.2,1)",
      builtIn: true,
    },
    {
      id: "gather",
      name: "Gather",
      prompt: "向中心聚拢，节奏慢一点",
      duration: 1250,
      stagger: 65,
      easing: "ease-in-out",
      builtIn: true,
    },
    {
      id: "poster",
      name: "Poster",
      prompt: "海报构图，放大居中，旋转一点",
      duration: 1050,
      stagger: 45,
      easing: "cubic-bezier(.7,0,.2,1)",
      builtIn: true,
    },
  ];

  const BOT_ACTION_WORDS = {
    reset: ["reset", "重置", "还原", "恢复", "原始"],
    poster: ["poster", "海报", "封面", "主视觉"],
    gather: ["gather", "聚拢", "集合", "收拢", "中心集合"],
    spread: ["spread", "散开", "发散", "炸开", "分散"],
    title: ["title", "标题", "headline", "主标题"],
    grid: ["并排", "横排", "grid", "两列", "双列"],
    stack: ["堆叠", "列表", "纵向", "竖排", "stack"],
    center: ["居中", "center", "中间"],
    rotate: ["旋转", "倾斜", "rotate", "tilt"],
    scaleUp: ["放大", "变大", "big", "large", "scale up"],
    scaleDown: ["缩小", "变小", "small", "scale down"],
  };

  const BOT_ACTION_RULES = [
    {
      words: BOT_ACTION_WORDS.poster,
      apply: (text, notes) => applyPosterLayout(notes),
    },
    {
      words: BOT_ACTION_WORDS.gather,
      apply: (text, notes) => applyGatherLayout(text, notes),
    },
    {
      words: BOT_ACTION_WORDS.spread,
      apply: (text, notes) => applySpreadLayout(text, notes),
    },
    {
      words: BOT_ACTION_WORDS.title,
      apply: (text, notes) => applyTitleLayout(text, notes),
    },
    {
      words: BOT_ACTION_WORDS.grid,
      apply: (text, notes) => arrangeCards("grid", notes),
    },
    {
      words: BOT_ACTION_WORDS.stack,
      apply: (text, notes) => arrangeCards("stack", notes),
    },
    {
      words: BOT_ACTION_WORDS.center,
      apply: (text, notes) => centerPromptLayers(text, notes),
    },
    {
      words: BOT_ACTION_WORDS.rotate,
      apply: (text, notes) => rotatePromptLayers(text, notes),
    },
    {
      words: BOT_ACTION_WORDS.scaleUp,
      apply: (text, notes) => scalePromptLayers(text, 1.16, notes),
    },
    {
      words: BOT_ACTION_WORDS.scaleDown,
      apply: (text, notes) => scalePromptLayers(text, 0.86, notes),
    },
  ];

  const state = {
    fileName: "Sample Figma JSON",
    layers: [],
    layerById: new Map(),
    selectedId: null,
    activePose: "target",
    canvas: { width: 390, height: 844 },
    sourceScale: 1,
    targetScale: 1,
    duration: 900,
    stagger: 40,
    easing: "cubic-bezier(.2,.8,.2,1)",
    playing: false,
    animations: [],
    drag: null,
    layersOpen: false,
    presets: [],
    activePresetId: "intro-rise",
    mode: "bot",
    curve: { x1: 0.2, y1: 0.8, x2: 0.2, y2: 1 },
    botSelection: { start: 0, end: 0 },
  };

  function init() {
    els.fileInput.addEventListener("change", handleFileImport);
    els.importJson.addEventListener("click", handleTextImport);
    els.sampleBtn.addEventListener("click", loadSample);
    els.layerFilter.addEventListener("input", renderLayerTree);
    els.sourceStage.addEventListener("pointerdown", handleStagePointerDown);
    els.targetStage.addEventListener("pointerdown", handleStagePointerDown);
    els.playBtn.addEventListener("click", playMotion);
    els.resetTargetBtn.addEventListener("click", resetTarget);
    els.commitTargetBtn.addEventListener("click", commitTargetAsSource);
    els.durationInput.addEventListener("input", syncMotionControls);
    els.staggerInput.addEventListener("input", syncMotionControls);
    els.easingSelect.addEventListener("change", syncMotionControls);
    els.copyExport.addEventListener("click", copyExportCode);
    els.botForm.addEventListener("submit", handleBotSubmit);
    els.botTargetChip.addEventListener("click", insertSelectedMention);
    ["input", "click", "keyup", "select", "focus"].forEach((eventName) => {
      els.botInput.addEventListener(eventName, rememberBotSelection);
    });
    els.layersToggle.addEventListener("click", toggleLayersPanel);
    els.presetSelect.addEventListener("change", applySelectedPreset);
    els.savePreset.addEventListener("click", saveCurrentPreset);
    els.modeBot.addEventListener("click", () => setMode("bot"));
    els.modeDirect.addEventListener("click", () => setMode("direct"));
    els.appendCurve.addEventListener("click", appendCurveToCurrentLine);
    els.directGenerate.addEventListener("click", generateDirectMotion);
    [els.curveX1, els.curveY1, els.curveX2, els.curveY2].forEach((input) => {
      input.addEventListener("input", syncCurveControls);
    });
    document.querySelectorAll(".bot-chips button").forEach((button) => {
      button.addEventListener("click", () => {
        els.botInput.value = button.dataset.prompt || "";
        handleBotSubmit();
      });
    });
    window.addEventListener("resize", resizeStages);

    [
      [els.fieldX, "x"],
      [els.fieldY, "y"],
      [els.fieldW, "width"],
      [els.fieldH, "height"],
      [els.fieldOpacity, "opacity"],
      [els.fieldRotation, "rotation"],
    ].forEach(([input, key]) => {
      input.addEventListener("input", () => updateSelectedField(key, input.value));
    });

    state.presets = loadPresets();
    renderPresetSelect();
    syncCurveControls();
    setMode("bot");
    syncMotionControls();
    loadSample();
    addBotMessage("bot", "把想要的构图和动效告诉我。");
  }

  async function handleFileImport(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      importFigmaData(data, file.name);
      setStatus("Imported");
    } catch (error) {
      setStatus("JSON error");
      console.error(error);
    } finally {
      event.target.value = "";
    }
  }

  function handleTextImport() {
    const raw = els.jsonInput.value.trim();
    if (!raw) {
      setStatus("Empty");
      return;
    }

    try {
      importFigmaData(JSON.parse(raw), "Pasted Figma JSON");
      setStatus("Imported");
    } catch (error) {
      setStatus("JSON error");
      console.error(error);
    }
  }

  function importFigmaData(data, name) {
    cancelAnimations();

    const root = extractDocumentRoot(data);
    const records = collectLayerRecords(root);

    if (!records.length) {
      throw new Error("No supported Figma layers found.");
    }

    const bounds = getDocumentBounds(records);
    const layers = records.map((record, index) => createLayer(record, bounds, index));
    const layerById = new Map(layers.map((layer) => [layer.id, layer]));

    layers.forEach((layer) => {
      if (layer.parentId && layerById.has(layer.parentId)) {
        layerById.get(layer.parentId).childrenIds.push(layer.id);
      }
    });

    state.fileName = data.name || root.name || name || "Figma JSON";
    state.layers = layers;
    state.layerById = layerById;
    state.selectedId = layers[0] ? layers[0].id : null;
    state.activePose = "target";
    state.canvas = {
      width: Math.max(1, Math.round(bounds.maxX - bounds.minX)),
      height: Math.max(1, Math.round(bounds.maxY - bounds.minY)),
    };

    renderAll();
  }

  function extractDocumentRoot(data) {
    if (data && data.document) return data.document;
    if (data && data.node) return data.node;
    if (data && data.nodes) {
      const first = Object.values(data.nodes)[0];
      if (first && first.document) return first.document;
      if (first) return first;
    }
    return data;
  }

  function collectLayerRecords(root) {
    const records = [];
    const usedIds = new Set();
    let generated = 0;

    function uniqueId(node) {
      const raw = node.id || node.key || `generated-${generated++}`;
      const base = `figma-${String(raw).replace(/[^a-zA-Z0-9_-]/g, "-")}`;
      let id = base;
      let suffix = 2;
      while (usedIds.has(id)) {
        id = `${base}-${suffix++}`;
      }
      usedIds.add(id);
      return id;
    }

    function walk(node, depth, nearestParentId) {
      if (!node || node.visible === false) return;

      const children = Array.isArray(node.children) ? node.children : [];
      const bbox = getBBox(node);
      const canRecord = bbox && node.type !== "DOCUMENT" && node.type !== "CANVAS";
      let currentParentId = nearestParentId;

      if (canRecord && bbox.width > 0 && bbox.height > 0) {
        const id = uniqueId(node);
        records.push({
          id,
          node,
          bbox,
          depth,
          parentId: nearestParentId,
        });
        currentParentId = id;
      }

      children.forEach((child) => walk(child, depth + 1, currentParentId));
    }

    walk(root, 0, null);
    return records;
  }

  function getBBox(node) {
    const box = node.absoluteBoundingBox || node.absoluteRenderBounds;
    if (box && isFiniteNumber(box.x) && isFiniteNumber(box.y)) {
      return {
        x: Number(box.x),
        y: Number(box.y),
        width: Number(box.width),
        height: Number(box.height),
      };
    }

    if (node.size && node.relativeTransform) {
      return {
        x: Number(node.relativeTransform[0][2] || 0),
        y: Number(node.relativeTransform[1][2] || 0),
        width: Number(node.size.x || 0),
        height: Number(node.size.y || 0),
      };
    }

    if (isFiniteNumber(node.x) && isFiniteNumber(node.y)) {
      return {
        x: Number(node.x),
        y: Number(node.y),
        width: Number(node.width || 0),
        height: Number(node.height || 0),
      };
    }

    return null;
  }

  function getDocumentBounds(records) {
    return records.reduce((acc, record) => {
      acc.minX = Math.min(acc.minX, record.bbox.x);
      acc.minY = Math.min(acc.minY, record.bbox.y);
      acc.maxX = Math.max(acc.maxX, record.bbox.x + record.bbox.width);
      acc.maxY = Math.max(acc.maxY, record.bbox.y + record.bbox.height);
      return acc;
    }, {
      minX: Infinity,
      minY: Infinity,
      maxX: -Infinity,
      maxY: -Infinity,
    });
  }

  function createLayer(record, bounds, order) {
    const node = record.node;
    const visual = extractVisual(node);
    const width = Math.max(1, round(record.bbox.width));
    const height = Math.max(1, round(record.bbox.height));
    const source = {
      x: round(record.bbox.x - bounds.minX),
      y: round(record.bbox.y - bounds.minY),
      width,
      height,
      opacity: clamp(Number(node.opacity == null ? 1 : node.opacity), 0, 1),
      rotation: round(getRotation(node), 2),
    };

    return {
      id: record.id,
      figmaId: node.id || record.id,
      name: node.name || node.type || "Layer",
      type: node.type || "UNKNOWN",
      depth: record.depth,
      parentId: record.parentId,
      order,
      childrenIds: [],
      originalSource: { ...source },
      source,
      target: { ...source },
      visual,
      isContainer: CONTAINER_TYPES.has(node.type),
      isShape: SHAPE_TYPES.has(node.type),
    };
  }

  function extractVisual(node) {
    const fill = paintToCss(node.fills);
    const stroke = paintToCss(node.strokes);
    const imageFill = hasPaintType(node.fills, "IMAGE");
    const style = node.style || {};
    const textFill = fill && fill.kind === "color" ? fill.value : "#17191f";

    return {
      fill: fill ? fill.value : "",
      fillKind: fill ? fill.kind : "",
      stroke: stroke ? stroke.value : "",
      imageFill,
      strokeWeight: Math.max(0, Number(node.strokeWeight || 0)),
      radius: getCornerRadius(node),
      text: node.characters || "",
      fontSize: Math.max(8, Number(style.fontSize || 16)),
      fontWeight: String(style.fontWeight || 700),
      fontFamily: style.fontFamily || "Inter, sans-serif",
      textColor: textFill,
      textAlign: (style.textAlignHorizontal || "LEFT").toLowerCase(),
      lineHeight: Number(style.lineHeightPx || style.fontSize || 18),
    };
  }

  function paintToCss(paints) {
    if (!Array.isArray(paints)) return null;
    const paint = paints.find((item) => item && item.visible !== false && item.opacity !== 0);
    if (!paint) return null;

    if (paint.type === "SOLID" && paint.color) {
      return {
        kind: "color",
        value: colorToCss(paint.color, paint.opacity == null ? 1 : paint.opacity),
      };
    }

    if (paint.type && paint.type.indexOf("GRADIENT") === 0) {
      const stops = Array.isArray(paint.gradientStops) ? paint.gradientStops : [];
      const cssStops = stops.map((stop) => {
        const color = colorToCss(stop.color, stop.color && stop.color.a == null ? 1 : stop.color.a);
        return `${color} ${Math.round((stop.position || 0) * 100)}%`;
      });
      return {
        kind: "gradient",
        value: cssStops.length ? `linear-gradient(135deg, ${cssStops.join(", ")})` : "",
      };
    }

    if (paint.type === "IMAGE") {
      return { kind: "image", value: "" };
    }

    return null;
  }

  function hasPaintType(paints, type) {
    return Array.isArray(paints) && paints.some((paint) => paint && paint.visible !== false && paint.type === type);
  }

  function colorToCss(color, opacity) {
    const alpha = color.a == null ? opacity : color.a * opacity;
    return `rgba(${Math.round((color.r || 0) * 255)}, ${Math.round((color.g || 0) * 255)}, ${Math.round((color.b || 0) * 255)}, ${round(alpha, 3)})`;
  }

  function getCornerRadius(node) {
    const radius = node.cornerRadius != null ? node.cornerRadius : node.rectangleCornerRadii && node.rectangleCornerRadii[0];
    return Math.max(0, Number(radius || 0));
  }

  function getRotation(node) {
    if (isFiniteNumber(node.rotation)) return Number(node.rotation);
    const matrix = node.relativeTransform;
    if (!Array.isArray(matrix) || !matrix[0] || !matrix[1]) return 0;
    return Math.atan2(Number(matrix[1][0] || 0), Number(matrix[0][0] || 1)) * 180 / Math.PI;
  }

  function renderAll() {
    els.fileName.textContent = state.fileName;
    els.sourceSize.textContent = `${state.canvas.width} x ${state.canvas.height}`;
    els.targetSize.textContent = `${state.canvas.width} x ${state.canvas.height}`;
    els.layerCount.textContent = String(state.layers.length);

    renderStage(els.sourceStage, "source");
    renderStage(els.targetStage, "target");
    renderLayerTree();
    renderLayersPanel();
    renderInspector();
    renderTargetChip();
    renderTimeline();
    updateExport();
    requestAnimationFrame(resizeStages);
  }

  function setMode(mode) {
    state.mode = mode;
    document.querySelector(".motion-app").classList.toggle("mode-direct", mode === "direct");
    els.modeBot.classList.toggle("active", mode === "bot");
    els.modeDirect.classList.toggle("active", mode === "direct");
    els.playBtn.textContent = state.playing ? "Stop" : "Generate";
    renderTargetChip();
  }

  function renderStage(stage, poseKey) {
    stage.innerHTML = "";
    stage.style.width = `${state.canvas.width}px`;
    stage.style.height = `${state.canvas.height}px`;

    state.layers.forEach((layer) => {
      const pose = layer[poseKey];
      const el = document.createElement("div");
      el.className = "stage-layer";
      el.dataset.id = layer.id;
      el.dataset.motionId = layer.figmaId;
      el.style.left = `${pose.x}px`;
      el.style.top = `${pose.y}px`;
      el.style.width = `${pose.width}px`;
      el.style.height = `${pose.height}px`;
      el.style.opacity = pose.opacity;
      el.style.zIndex = String(layer.order + 1);
      el.style.transform = `rotate(${pose.rotation}deg)`;

      applyLayerVisual(el, layer);

      if (poseKey === state.activePose && layer.id === state.selectedId) {
        el.classList.add("selected");
        const handle = document.createElement("div");
        handle.className = "resize-handle";
        handle.dataset.resize = "se";
        el.appendChild(handle);
      }

      stage.appendChild(el);
    });
  }

  function applyLayerVisual(el, layer) {
    const visual = layer.visual;
    const hasFill = Boolean(visual.fill);
    const hasStroke = Boolean(visual.stroke && visual.strokeWeight);

    if (layer.type === "ELLIPSE") {
      el.style.borderRadius = "50%";
    } else {
      el.style.borderRadius = `${visual.radius}px`;
    }

    if (visual.imageFill) {
      el.classList.add("image-fill");
    } else if (hasFill && layer.type !== "TEXT") {
      el.style.background = visual.fill;
    }

    if (hasStroke) {
      el.style.border = `${visual.strokeWeight}px solid ${visual.stroke}`;
    }

    if (layer.type === "TEXT") {
      const text = document.createElement("div");
      text.className = "layer-text";
      text.textContent = visual.text || layer.name;
      text.style.color = visual.textColor;
      text.style.fontSize = `${visual.fontSize}px`;
      text.style.fontWeight = visual.fontWeight;
      text.style.fontFamily = visual.fontFamily;
      text.style.lineHeight = `${visual.lineHeight}px`;
      text.style.textAlign = visual.textAlign;
      text.style.justifyContent = textAlignToJustify(visual.textAlign);
      el.appendChild(text);
    }

    if (!hasFill && !visual.imageFill && layer.type !== "TEXT" && layer.isContainer) {
      el.classList.add("container-wire");
    }

    if (!hasFill && !visual.imageFill && !hasStroke && layer.isShape) {
      el.style.background = "rgba(21, 159, 100, 0.1)";
      el.style.border = "1px solid rgba(21, 159, 100, 0.45)";
    }
  }

  function textAlignToJustify(align) {
    if (align === "center") return "center";
    if (align === "right") return "flex-end";
    return "flex-start";
  }

  function resizeStages() {
    state.sourceScale = fitStage(els.sourceViewport, els.sourceFrame, els.sourceStage);
    state.targetScale = fitStage(els.targetViewport, els.targetFrame, els.targetStage);
  }

  function fitStage(viewport, frame, stage) {
    const maxW = Math.max(160, viewport.clientWidth - 36);
    const maxH = Math.max(160, viewport.clientHeight - 36);
    let scale = Math.min(maxW / state.canvas.width, maxH / state.canvas.height);
    if (!Number.isFinite(scale) || scale <= 0) scale = 1;
    scale = clamp(scale, 0.08, 1.4);

    frame.style.width = `${Math.round(state.canvas.width * scale)}px`;
    frame.style.height = `${Math.round(state.canvas.height * scale)}px`;
    stage.style.transform = `scale(${scale})`;
    return scale;
  }

  function renderLayerTree() {
    const filter = els.layerFilter.value.trim().toLowerCase();
    els.layerTree.innerHTML = "";

    state.layers.forEach((layer) => {
      if (filter && !`${layer.name} ${layer.type}`.toLowerCase().includes(filter)) return;

      const row = document.createElement("button");
      row.type = "button";
      row.className = "layer-row";
      row.role = "treeitem";
      row.dataset.id = layer.id;
      row.style.paddingLeft = `${8 + Math.min(layer.depth, 8) * 12}px`;
      if (layer.id === state.selectedId) row.classList.add("active");

      const dot = document.createElement("span");
      dot.className = `layer-type-dot ${typeClass(layer)}`;
      dot.setAttribute("aria-hidden", "true");

      const name = document.createElement("span");
      name.className = "layer-name";
      name.textContent = layer.name;

      const meta = document.createElement("span");
      meta.className = "layer-meta";
      meta.textContent = layer.type.replace("_", " ");

      row.append(dot, name, meta);
      row.addEventListener("click", () => selectLayer(layer.id, { mention: false }));
      els.layerTree.appendChild(row);
    });
  }

  function renderLayersPanel() {
    els.layerCount.textContent = String(state.layers.length);
    els.layersToggle.setAttribute("aria-expanded", String(state.layersOpen));
    els.layersToggleLabel.textContent = state.layersOpen ? "收起" : "展开";
    els.layersBody.classList.toggle("hidden", !state.layersOpen);
  }

  function toggleLayersPanel() {
    state.layersOpen = !state.layersOpen;
    renderLayersPanel();
  }

  function typeClass(layer) {
    if (layer.type === "TEXT") return "text";
    if (layer.isContainer) return layer.type.toLowerCase();
    if (layer.isShape) return "shape";
    return "other";
  }

  function selectLayer(id, options) {
    if (!state.layerById.has(id)) return;
    state.selectedId = id;
    if (options && options.poseKey) state.activePose = options.poseKey;
    renderStage(els.sourceStage, "source");
    renderStage(els.targetStage, "target");
    renderLayerTree();
    renderInspector();
    renderTargetChip();
    if (options && options.mention) insertSelectedMention();
    updateExport();
  }

  function renderInspector() {
    const layer = getSelectedLayer();

    if (!layer) {
      els.selectedType.textContent = "None";
      els.selectedEmpty.classList.remove("hidden");
      els.inspectorFields.classList.add("hidden");
      return;
    }

    const pose = layer[state.activePose];
    els.selectedType.textContent = `${layer.type} · ${state.activePose === "source" ? "A" : "B"}`;
    els.selectedEmpty.classList.add("hidden");
    els.inspectorFields.classList.remove("hidden");
    els.fieldName.value = layer.name;
    els.fieldX.value = round(pose.x);
    els.fieldY.value = round(pose.y);
    els.fieldW.value = round(pose.width);
    els.fieldH.value = round(pose.height);
    els.fieldOpacity.value = round(pose.opacity, 2);
    els.fieldRotation.value = round(pose.rotation, 1);
  }

  function updateSelectedField(key, rawValue) {
    const layer = getSelectedLayer();
    if (!layer) return;

    const value = Number(rawValue);
    if (!Number.isFinite(value)) return;

    const pose = layer[state.activePose];
    if (key === "width" || key === "height") {
      pose[key] = Math.max(1, value);
    } else if (key === "opacity") {
      pose[key] = clamp(value, 0, 1);
    } else {
      pose[key] = value;
    }

    renderStage(getStageForPose(state.activePose), state.activePose);
    renderTimeline();
    updateExport();
  }

  function getStageForPose(poseKey) {
    return poseKey === "source" ? els.sourceStage : els.targetStage;
  }

  function getScaleForPose(poseKey) {
    return poseKey === "source" ? state.sourceScale : state.targetScale;
  }

  function handleStagePointerDown(event) {
    const layerEl = event.target.closest(".stage-layer");
    if (!layerEl) return;

    const id = layerEl.dataset.id;
    const layer = state.layerById.get(id);
    if (!layer) return;

    const poseKey = event.currentTarget === els.sourceStage ? "source" : "target";
    selectLayer(id, { mention: false, poseKey });
    event.preventDefault();

    const mode = event.target.closest(".resize-handle") ? "resize" : "move";
    const branchIds = mode === "move" ? getBranchIds(id) : [id];
    state.drag = {
      mode,
      poseKey,
      id,
      moved: false,
      mentionOnClick: state.mode === "bot",
      startX: event.clientX,
      startY: event.clientY,
      originals: branchIds.map((branchId) => ({
        id: branchId,
        pose: { ...state.layerById.get(branchId)[poseKey] },
      })),
    };

    document.addEventListener("pointermove", handleDocumentPointerMove);
    document.addEventListener("pointerup", handleDocumentPointerUp, { once: true });
  }

  function handleDocumentPointerMove(event) {
    if (!state.drag) return;

    const poseKey = state.drag.poseKey;
    const dx = (event.clientX - state.drag.startX) / getScaleForPose(poseKey);
    const dy = (event.clientY - state.drag.startY) / getScaleForPose(poseKey);
    const moved = Math.hypot(event.clientX - state.drag.startX, event.clientY - state.drag.startY) > 3;
    state.drag.moved = state.drag.moved || moved;
    if (!state.drag.moved && state.drag.mentionOnClick) return;

    if (state.drag.mode === "move") {
      state.drag.originals.forEach((item) => {
        const layer = state.layerById.get(item.id);
        const pose = layer[poseKey];
        pose.x = round(item.pose.x + dx, 1);
        pose.y = round(item.pose.y + dy, 1);
      });
    } else {
      const layer = state.layerById.get(state.drag.id);
      const pose = layer[poseKey];
      const original = state.drag.originals[0].pose;
      pose.width = Math.max(1, round(original.width + dx, 1));
      pose.height = Math.max(1, round(original.height + dy, 1));
    }

    renderStage(getStageForPose(poseKey), poseKey);
    renderInspector();
    renderTimeline();
    updateExport();
  }

  function handleDocumentPointerUp() {
    if (state.drag && state.drag.mentionOnClick && !state.drag.moved) {
      insertSelectedMention();
    }
    state.drag = null;
    document.removeEventListener("pointermove", handleDocumentPointerMove);
  }

  function getBranchIds(id) {
    const ids = [];

    function visit(layerId) {
      const layer = state.layerById.get(layerId);
      if (!layer) return;
      ids.push(layerId);
      layer.childrenIds.forEach(visit);
    }

    visit(id);
    return ids;
  }

  function playMotion(forcePreview) {
    if (state.playing) {
      cancelAnimations();
      renderStage(els.targetStage, "target");
      return;
    }

    if (state.mode === "bot" && !forcePreview) {
      handleBotSubmit();
      return;
    }

    if (!state.layers.length) return;

    renderStage(els.targetStage, "target");
    state.playing = true;
    els.playBtn.textContent = "Stop";

    const animations = [];

    state.layers.forEach((layer, index) => {
      const el = findStageLayer(els.targetStage, layer.id);
      if (!el) return;

      const from = layer.source;
      const to = layer.target;

      const delayIndex = Number.isFinite(layer.motionLine) ? layer.motionLine : index;
      const animation = el.animate(buildLayerAnimationFrames(layer, from, to), {
        duration: state.duration,
        delay: delayIndex * state.stagger,
        easing: layer.motionKeyframes ? "linear" : layer.easingOverride || state.easing,
        fill: "both",
      });

      animations.push(animation);
    });

    state.animations = animations;

    Promise.all(animations.map((animation) => animation.finished.catch(() => null))).then(() => {
      if (!state.playing) return;
      state.playing = false;
      els.playBtn.textContent = "Generate";
      renderStage(els.targetStage, "target");
    });
  }

  function cancelAnimations() {
    state.animations.forEach((animation) => animation.cancel());
    state.animations = [];
    state.playing = false;
    els.playBtn.textContent = "Generate";
  }

  function findStageLayer(stage, id) {
    return Array.from(stage.children).find((child) => child.dataset.id === id);
  }

  function buildLayerAnimationFrames(layer, from, to) {
    if (layer.motionKeyframes && layer.motionKeyframes.type === "bounds-bounce") {
      return buildBoundsBounceFrames(layer, from, to);
    }

    if (layer.motionKeyframes && layer.motionKeyframes.type === "gravity-fall") {
      return [
        {
          transform: poseToTransform(from, to),
          opacity: from.opacity,
          offset: 0,
          easing: "cubic-bezier(.34,0,.98,.62)",
        },
        {
          transform: poseToTransform(to, to),
          opacity: to.opacity,
          offset: 1,
        },
      ];
    }

    if (layer.motionKeyframes && layer.motionKeyframes.type === "gravity-bounce") {
      const bounceHeight = layer.motionKeyframes.bounceHeight || 36;
      return [
        {
          transform: poseToTransform(from, to),
          opacity: from.opacity,
          offset: 0,
          easing: "cubic-bezier(.36,0,.95,.55)",
        },
        {
          transform: poseToTransform(to, to),
          opacity: to.opacity,
          offset: 0.68,
          easing: "cubic-bezier(.16,.84,.3,1)",
        },
        {
          transform: `translate(0px, -${bounceHeight}px) rotate(${to.rotation}deg) scale(1, 1)`,
          opacity: to.opacity,
          offset: 0.84,
          easing: "cubic-bezier(.38,0,.88,.45)",
        },
        {
          transform: poseToTransform(to, to),
          opacity: to.opacity,
          offset: 1,
        },
      ];
    }

    return [
      {
        transform: poseToTransform(from, to),
        opacity: from.opacity,
      },
      {
        transform: poseToTransform(to, to),
        opacity: to.opacity,
      },
    ];
  }

  function buildBoundsBounceFrames(layer, from, to) {
    const count = Math.max(1, Math.round(layer.motionKeyframes.count || 3));
    const amplitude = Math.max(12, layer.motionKeyframes.amplitude || 80);
    const frames = [];

    for (let i = 0; i <= count * 2; i += 1) {
      const progress = i / (count * 2);
      const y = i % 2 === 0 ? from.y : clamp(from.y + (i % 4 === 1 ? amplitude : -amplitude), 0, state.canvas.height - from.height);
      frames.push({
        transform: poseToTransform({ ...from, y }, to),
        opacity: from.opacity,
        offset: progress,
        easing: i % 2 === 0 ? "cubic-bezier(.16,.84,.3,1)" : "cubic-bezier(.38,0,.88,.45)",
      });
    }

    frames[frames.length - 1] = {
      transform: poseToTransform(to, to),
      opacity: to.opacity,
      offset: 1,
    };
    return frames;
  }

  function poseToTransform(pose, targetPose) {
    const scaleX = safeRatio(pose.width, targetPose.width);
    const scaleY = safeRatio(pose.height, targetPose.height);
    const dx = pose.x - targetPose.x;
    const dy = pose.y - targetPose.y;
    return `translate(${dx}px, ${dy}px) rotate(${pose.rotation}deg) scale(${scaleX}, ${scaleY})`;
  }

  function resetTarget() {
    cancelAnimations();
    state.layers.forEach((layer) => {
      layer.target = { ...layer.source };
    });
    renderAll();
    setStatus("Reset");
  }

  function commitTargetAsSource() {
    cancelAnimations();
    state.layers.forEach((layer) => {
      layer.source = { ...layer.target };
    });
    renderAll();
    setStatus("A updated");
  }

  function syncMotionControls() {
    state.duration = Number(els.durationInput.value);
    state.stagger = Number(els.staggerInput.value);
    state.easing = els.easingSelect.value || state.easing || "cubic-bezier(.2,.8,.2,1)";
    els.durationOutput.textContent = `${state.duration}ms`;
    els.staggerOutput.textContent = `${state.stagger}ms`;
    renderTimeline();
    updateExport();
  }

  function syncCurveControls() {
    state.curve = {
      x1: Number(els.curveX1.value),
      y1: Number(els.curveY1.value),
      x2: Number(els.curveX2.value),
      y2: Number(els.curveY2.value),
    };
    state.easing = curveToCss(state.curve);
    syncEasingSelect(state.easing);
    els.curveValue.textContent = state.easing;
    drawCurvePreview();
    updateExport();
  }

  function syncEasingSelect(easing) {
    const options = Array.from(els.easingSelect.options);
    const existing = options.find((option) => option.value === easing && !option.dataset.customEasing);
    const custom = els.easingSelect.querySelector("[data-custom-easing]");

    if (existing) {
      if (custom) custom.remove();
      els.easingSelect.value = easing;
      return;
    }

    const customOption = custom || document.createElement("option");
    customOption.dataset.customEasing = "true";
    customOption.value = easing;
    customOption.textContent = "Custom Curve";
    if (!custom) els.easingSelect.appendChild(customOption);
    els.easingSelect.value = easing;
  }

  function drawCurvePreview() {
    const p1 = curvePoint(state.curve.x1, state.curve.y1);
    const p2 = curvePoint(state.curve.x2, state.curve.y2);
    els.curvePath.setAttribute("d", `M10 70 C${p1.x} ${p1.y}, ${p2.x} ${p2.y}, 110 10`);
    els.curveP1.setAttribute("cx", p1.x);
    els.curveP1.setAttribute("cy", p1.y);
    els.curveP2.setAttribute("cx", p2.x);
    els.curveP2.setAttribute("cy", p2.y);
  }

  function curvePoint(x, y) {
    return {
      x: 10 + x * 100,
      y: 70 - y * 60,
    };
  }

  function curveToCss(curve) {
    return `cubic-bezier(${round(curve.x1, 2)},${round(curve.y1, 2)},${round(curve.x2, 2)},${round(curve.y2, 2)})`;
  }

  function appendCurveToCurrentLine() {
    const token = ` [curve:${state.easing}]`;
    const input = els.botInput;
    const value = input.value;
    const caret = input.selectionStart == null ? value.length : input.selectionStart;
    const lineStart = value.lastIndexOf("\n", Math.max(0, caret - 1)) + 1;
    let lineEnd = value.indexOf("\n", caret);
    if (lineEnd === -1) lineEnd = value.length;

    const line = value.slice(lineStart, lineEnd);
    const cleanedLine = line.replace(/\s*\[curve:[^\]]+\]/i, "");
    const nextValue = `${value.slice(0, lineStart)}${cleanedLine}${token}${value.slice(lineEnd)}`;
    input.value = nextValue;
    const nextCaret = lineStart + cleanedLine.length + token.length;
    input.focus();
    input.setSelectionRange(nextCaret, nextCaret);
  }

  function generateDirectMotion() {
    setMode("direct");
    clearLayerEasingOverrides();
    state.easing = curveToCss(state.curve);
    syncEasingSelect(state.easing);
    renderAll();
    requestAnimationFrame(() => playMotion(true));
  }

  function renderTimeline() {
    els.timelineList.innerHTML = "";
    if (!state.layers.length) {
      els.motionSummary.textContent = "No layers";
      return;
    }

    const total = Math.max(state.duration, state.duration + (state.layers.length - 1) * state.stagger);
    els.motionSummary.textContent = `${state.layers.length} layers · ${total}ms`;

    state.layers.forEach((layer, index) => {
      const row = document.createElement("div");
      row.className = "timeline-row";

      const name = document.createElement("div");
      name.className = "timeline-name";
      name.textContent = layer.name;

      const track = document.createElement("div");
      track.className = "timeline-track";

      const bar = document.createElement("div");
      bar.className = "timeline-bar";
      bar.style.left = `${round(index * state.stagger / total * 100, 2)}%`;
      bar.style.width = `${round(state.duration / total * 100, 2)}%`;
      track.appendChild(bar);

      const delta = document.createElement("div");
      delta.className = "timeline-delta";
      delta.textContent = `${Math.round(getLayerDelta(layer))}px`;

      row.append(name, track, delta);
      els.timelineList.appendChild(row);
    });
  }

  function getLayerDelta(layer) {
    const dx = layer.target.x - layer.source.x;
    const dy = layer.target.y - layer.source.y;
    const dw = layer.target.width - layer.source.width;
    const dh = layer.target.height - layer.source.height;
    return Math.hypot(dx, dy) + Math.abs(dw) * 0.5 + Math.abs(dh) * 0.5;
  }

  function updateExport() {
    const spec = {
      canvas: state.canvas,
      duration: state.duration,
      stagger: state.stagger,
      easing: state.easing,
      layers: state.layers.map((layer) => ({
        id: layer.figmaId,
        name: layer.name,
        type: layer.type,
        easing: layer.easingOverride || undefined,
        line: Number.isFinite(layer.motionLine) ? layer.motionLine : undefined,
        motion: layer.motionKeyframes || undefined,
        from: cleanPose(layer.source),
        to: cleanPose(layer.target),
      })),
    };

    els.exportCode.value = `const motionSpec = ${JSON.stringify(spec, null, 2)};

function playMotion(root = document, spec = motionSpec) {
  spec.layers.forEach((layer, index) => {
    const selector = \`[data-motion-id="\${CSS.escape(String(layer.id))}"]\`;
    const el = root.querySelector(selector);
    if (!el) return;

    const dx = layer.from.x - layer.to.x;
    const dy = layer.from.y - layer.to.y;
    const sx = layer.from.width / Math.max(1, layer.to.width);
    const sy = layer.from.height / Math.max(1, layer.to.height);

    const frames = layer.motion && layer.motion.type === "bounds-bounce"
      ? buildExportBoundsBounceFrames(layer, dx, dy, sx, sy)
      : layer.motion && layer.motion.type === "gravity-fall"
      ? [
        {
          transform: \`translate(\${dx}px, \${dy}px) rotate(\${layer.from.rotation}deg) scale(\${sx}, \${sy})\`,
          opacity: layer.from.opacity,
          offset: 0,
          easing: "cubic-bezier(.34,0,.98,.62)"
        },
        {
          transform: \`translate(0px, 0px) rotate(\${layer.to.rotation}deg) scale(1, 1)\`,
          opacity: layer.to.opacity,
          offset: 1
        }
      ]
      : layer.motion && layer.motion.type === "gravity-bounce"
        ? [
        {
          transform: \`translate(\${dx}px, \${dy}px) rotate(\${layer.from.rotation}deg) scale(\${sx}, \${sy})\`,
          opacity: layer.from.opacity,
          offset: 0,
          easing: "cubic-bezier(.36,0,.95,.55)"
        },
        {
          transform: \`translate(0px, 0px) rotate(\${layer.to.rotation}deg) scale(1, 1)\`,
          opacity: layer.to.opacity,
          offset: 0.68,
          easing: "cubic-bezier(.16,.84,.3,1)"
        },
        {
          transform: \`translate(0px, -\${layer.motion.bounceHeight || 36}px) rotate(\${layer.to.rotation}deg) scale(1, 1)\`,
          opacity: layer.to.opacity,
          offset: 0.84,
          easing: "cubic-bezier(.38,0,.88,.45)"
        },
        {
          transform: \`translate(0px, 0px) rotate(\${layer.to.rotation}deg) scale(1, 1)\`,
          opacity: layer.to.opacity,
          offset: 1
        }
      ]
        : [
        {
          transform: \`translate(\${dx}px, \${dy}px) rotate(\${layer.from.rotation}deg) scale(\${sx}, \${sy})\`,
          opacity: layer.from.opacity
        },
        {
          transform: \`translate(0px, 0px) rotate(\${layer.to.rotation}deg) scale(1, 1)\`,
          opacity: layer.to.opacity
        }
      ];

    el.animate(frames, {
      duration: spec.duration,
      delay: index * spec.stagger,
      easing: layer.motion ? "linear" : layer.easing || spec.easing,
      fill: "both"
    });
  });

  function buildExportBoundsBounceFrames(layer, dx, dy, sx, sy) {
    const count = Math.max(1, Math.round(layer.motion.count || 3));
    const amplitude = Math.max(12, layer.motion.amplitude || 80);
    const frames = [];
    for (let i = 0; i <= count * 2; i += 1) {
      const progress = i / (count * 2);
      const offsetY = i % 2 === 0 ? dy : dy + (i % 4 === 1 ? -amplitude : amplitude);
      frames.push({
        transform: \`translate(\${dx}px, \${offsetY}px) rotate(\${layer.from.rotation}deg) scale(\${sx}, \${sy})\`,
        opacity: layer.from.opacity,
        offset: progress,
        easing: i % 2 === 0 ? "cubic-bezier(.16,.84,.3,1)" : "cubic-bezier(.38,0,.88,.45)"
      });
    }
    frames[frames.length - 1] = {
      transform: \`translate(0px, 0px) rotate(\${layer.to.rotation}deg) scale(1, 1)\`,
      opacity: layer.to.opacity,
      offset: 1
    };
    return frames;
  }
}`;
  }

  function cleanPose(pose) {
    return {
      x: round(pose.x, 2),
      y: round(pose.y, 2),
      width: round(pose.width, 2),
      height: round(pose.height, 2),
      opacity: round(pose.opacity, 3),
      rotation: round(pose.rotation, 2),
    };
  }

  async function copyExportCode() {
    try {
      await navigator.clipboard.writeText(els.exportCode.value);
      setStatus("Copied");
    } catch (error) {
      els.exportCode.select();
      document.execCommand("copy");
      setStatus("Copied");
    }
  }

  function loadPresets() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const saved = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(saved)) return [...BUILT_IN_PRESETS];
      return [...BUILT_IN_PRESETS, ...saved.filter((preset) => preset && preset.id && preset.name)];
    } catch (error) {
      return [...BUILT_IN_PRESETS];
    }
  }

  function persistUserPresets() {
    const userPresets = state.presets.filter((preset) => !preset.builtIn);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userPresets));
  }

  function renderPresetSelect() {
    els.presetSelect.innerHTML = "";
    state.presets.forEach((preset) => {
      const option = document.createElement("option");
      option.value = preset.id;
      option.textContent = preset.name;
      els.presetSelect.appendChild(option);
    });
    els.presetSelect.value = state.activePresetId;
    const active = getActivePreset();
    if (active) els.presetName.value = active.prompt;
  }

  function getActivePreset() {
    return state.presets.find((preset) => preset.id === state.activePresetId) || state.presets[0] || null;
  }

  function applySelectedPreset() {
    state.activePresetId = els.presetSelect.value;
    const preset = getActivePreset();
    if (!preset) return;

    setMotionValues({
      duration: preset.duration,
      stagger: preset.stagger,
      easing: preset.easing,
    });

    els.presetName.value = preset.prompt || "";
    els.botInput.value = buildPromptWithContext(preset.prompt || "");

    addBotMessage("user", els.botInput.value);
    clearLayerEasingOverrides();
    const result = applyBotPrompt(els.botInput.value);
    addBotMessage("bot", result.message);
    els.botStatus.textContent = preset.name;
    els.botInput.value = "";
    renderAll();
    if (result.shouldPlay) {
      requestAnimationFrame(() => {
        resizeStages();
        window.setTimeout(() => playMotion(true), 80);
      });
    }
  }

  function saveCurrentPreset() {
    const prompt = els.presetName.value.trim() || stripSelectedMention(els.botInput.value.trim());
    if (!prompt) {
      els.botStatus.textContent = "Need prompt";
      return;
    }

    const name = prompt.length > 22 ? `${prompt.slice(0, 22)}...` : prompt;
    const id = `custom-${Date.now()}`;
    const preset = {
      id,
      name,
      prompt,
      duration: state.duration,
      stagger: state.stagger,
      easing: state.easing,
      builtIn: false,
    };

    state.presets.push(preset);
    state.activePresetId = id;
    persistUserPresets();
    renderPresetSelect();
    els.botStatus.textContent = "Saved";
    addBotMessage("bot", `已保存预设：${name}`);
  }

  function handleBotSubmit(event) {
    if (event) event.preventDefault();

    const rawPrompt = els.botInput.value.trim();
    if (!rawPrompt) {
      addBotMessage("bot", "先点击元素生成 @ 引用，再写一行动画描述。");
      return;
    }

    const lines = rawPrompt.split(/\n+/).map((line) => buildPromptWithContext(line.trim())).filter(Boolean);
    if (!lines.some(hasPromptAction)) {
      addBotMessage("bot", "还没有动画描述。请在 @ 元素后写“放大”“向右运动30px”“旋转”等动作。");
      els.botStatus.textContent = "Need action";
      return;
    }

    els.botInput.value = "";
    state.botSelection = { start: 0, end: 0 };
    addBotMessage("user", rawPrompt);

    clearLayerEasingOverrides();
    const results = lines.map((line, index) => applyBotPrompt(line, { index }));
    const notes = uniqueNotes(results.flatMap((result) => result.notes || []));
    const playedCount = results.filter((result) => result.shouldPlay).length;
    addBotMessage("bot", playedCount
      ? `已生成 ${playedCount} 行动画：${notes.join("、")}。`
      : "没有生成动画，请补充更明确的动作描述。");
    els.botStatus.textContent = "Done";

    renderAll();

    if (results.some((result) => result.shouldPlay)) {
      requestAnimationFrame(() => {
        resizeStages();
        window.setTimeout(() => playMotion(true), 80);
      });
    }
  }

  function addBotMessage(role, text) {
    const message = document.createElement("div");
    message.className = `bot-message ${role}`;
    message.textContent = text;
    els.botLog.appendChild(message);
    els.botLog.scrollTop = els.botLog.scrollHeight;
  }

  function applyBotPrompt(prompt, context) {
    if (!state.layers.length) {
      return {
        message: "先导入 Figma JSON，我再根据图层生成动画。",
        status: "Waiting",
        shouldPlay: false,
        notes: [],
      };
    }

    cancelAnimations();

    const curve = extractCurveFromText(prompt);
    const text = normalizeText(stripCurveToken(prompt));
    const actionText = stripLayerMentions(text);
    const notes = [];
    let didTransform = false;

    if (hasAny(actionText, BOT_ACTION_WORDS.reset)) {
      restoreOriginalComposition();
      return {
        message: "已经恢复到导入时的原始构图。",
        status: "Reset",
        shouldPlay: false,
        notes: ["恢复原始构图"],
      };
    }

    applyMotionTiming(actionText, notes);

    const previousBotPose = state.botApplyPose;
    state.botApplyPose = getPromptPose(text);
    const physicsIntent = getPhysicsIntent(text);
    const moveIntent = physicsIntent ? null : getMoveIntent(actionText);

    didTransform = applyBotActionRules(actionText, text, notes, didTransform);

    if (physicsIntent) {
      didTransform = runMotionStep(didTransform, notes, () => applyPhysicsMotion(text, physicsIntent, notes));
    }

    if (moveIntent) {
      didTransform = runMotionStep(didTransform, notes, () => movePromptLayers(text, moveIntent, notes));
    }

    if (hasEntranceIntent(actionText) && !moveIntent) {
      didTransform = runMotionStep(didTransform, notes, () => applyEntranceStart(text, notes));
    }

    if (!didTransform) {
      state.botApplyPose = previousBotPose;
      return {
        message: "还没有识别到动作描述。",
        status: "Need action",
        shouldPlay: false,
        notes: [],
      };
    }

    const promptLayers = resolvePromptLayers(text);
    promptLayers.forEach((layer) => {
      if (context && Number.isFinite(context.index)) layer.motionLine = context.index;
      if (curve) layer.easingOverride = curve;
    });

    if (curve) {
      state.easing = curve;
      syncEasingSelect(curve);
      els.curveValue.textContent = curve;
      notes.push("曲线缓动");
    }

    state.botApplyPose = previousBotPose;
    return {
      message: `已生成：${uniqueNotes(notes).join("、")}。`,
      status: "Done",
      shouldPlay: true,
      notes,
    };
  }

  function applyBotActionRules(actionText, text, notes, didTransform) {
    return BOT_ACTION_RULES.reduce((current, rule) => {
      if (!hasAny(actionText, rule.words)) return current;
      return runMotionStep(current, notes, () => rule.apply(text, notes));
    }, didTransform);
  }

  function runMotionStep(current, notes, action) {
    const before = notes.length;
    action();
    return current || notes.length > before;
  }

  function hasPromptAction(prompt) {
    const fullText = normalizeText(stripCurveToken(prompt));
    if (getPhysicsIntent(fullText)) return true;

    const text = stripLayerMentions(fullText);
    if (!text) return false;
    if (hasAny(text, BOT_ACTION_WORDS.reset)) return true;
    if (getMoveIntent(text)) return true;
    if (hasEntranceIntent(text)) return true;

    return BOT_ACTION_RULES.some((rule) => hasAny(text, rule.words));
  }

  function stripLayerMentions(text) {
    let result = normalizeText(text);
    Array.from(state.layers)
      .flatMap((layer) => getLayerMentionAliases(layer).map(normalizeText))
      .sort((a, b) => b.length - a.length)
      .forEach((mention) => {
        if (!mention) return;
        result = result.replace(new RegExp(escapeRegExp(mention), "g"), " ");
      });

    return result.replace(/@[^\s，。；、,.!?]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function getPromptPose(text) {
    const normalized = normalizeText(text);
    if (hasAny(normalized, ["@a:", "@source:", "a画面", "a状态", "起点", "开始状态", "首帧"])) {
      return "source";
    }
    if (hasAny(normalized, ["@b:", "@target:", "b画面", "b状态", "终点", "结束状态", "尾帧"])) {
      return "target";
    }
    return state.activePose || "target";
  }

  function getEditPose(layer) {
    return layer[state.botApplyPose || "target"];
  }

  function getPhysicsIntent(text) {
    const actionText = stripLayerMentions(text);
    const wantsGravity = hasAny(actionText, ["自由落体", "重力", "下坠", "掉落", "落下", "gravity", "free fall"]);
    const wantsBounce = hasAny(actionText, ["反弹", "弹起", "回弹", "bounce"]);
    const wantsExit = hasAny(actionText, ["出画面", "出屏", "离开画面", "画面外", "出界", "离场", "飞出", "offscreen", "out of frame", "outside"]);
    const wantsBounds = hasAny(actionText, ["界面内", "画面内", "区域内", "边界内", "within bounds", "inside"]);
    if (!wantsGravity && !wantsBounce && !wantsExit) return null;

    const reference = getReferenceLayer(text);
    const edge = getReferenceEdge(actionText);
    return {
      type: wantsBounce && wantsBounds ? "bounds-bounce" : wantsBounce ? "gravity-bounce" : "gravity-fall",
      reference,
      edge,
      exit: wantsExit,
      distance: extractMoveDistance(actionText),
      bounceHeight: extractBounceHeight(actionText),
      bounceCount: extractBounceCount(actionText),
    };
  }

  function applyPhysicsMotion(text, intent, notes) {
    const layers = resolvePromptLayers(text);
    if (!layers.length) return;

    const reference = intent.reference;
    const edge = intent.edge;

    layers.forEach((layer) => {
      const pose = getEditPose(layer);
      if (intent.type === "bounds-bounce") {
        applyBoundsBounce(layer, intent);
        return;
      }

      if (reference && reference.id !== layer.id) {
        pose.y = getCollisionY(layer, reference, edge);
      } else if (intent.exit) {
        pose.y = getExitY(layer);
      } else {
        pose.y = round(pose.y + intent.distance, 1);
      }

      layer.motionKeyframes = {
        type: intent.type,
        bounceHeight: intent.bounceHeight || getAutoBounceHeight(layer),
      };
      layer.easingOverride = "linear";
    });

    const destinationNote = intent.type === "bounds-bounce"
      ? `在界面内上下反弹 ${intent.bounceCount} 次`
      : reference
      ? `到 @${reference.name} ${edge === "top" ? "上边缘" : "下边缘"}`
      : intent.exit
        ? "出画面"
        : `向下 ${intent.distance}px`;
    notes.push(intent.type === "bounds-bounce"
      ? destinationNote
      : `自由落体${destinationNote}${intent.type === "gravity-bounce" ? "反弹" : ""}`);
    setMotionValues({
      duration: Math.max(state.duration, 1200),
      stagger: state.stagger,
      easing: "linear",
    });
  }

  function applyBoundsBounce(layer, intent) {
    const amplitude = intent.bounceHeight || getBoundsBounceAmplitude(layer);
    layer.motionKeyframes = {
      type: "bounds-bounce",
      count: intent.bounceCount,
      amplitude,
    };
    layer.easingOverride = "linear";
  }

  function getBoundsBounceAmplitude(layer) {
    const pose = getEditPose(layer);
    const topRoom = pose.y;
    const bottomRoom = state.canvas.height - pose.y - pose.height;
    return round(clamp(Math.max(24, Math.min(topRoom, bottomRoom, 96)), 24, Math.max(28, state.canvas.height * 0.35)), 1);
  }

  function getExitY(layer) {
    const pose = getEditPose(layer);
    return round(state.canvas.height + Math.max(24, pose.height * 0.35), 1);
  }

  function getCollisionY(layer, reference, edge) {
    const pose = getEditPose(layer);
    const referencePose = getEditPose(reference);
    if (edge === "top") return round(referencePose.y - pose.height, 1);
    return round(referencePose.y + referencePose.height - pose.height, 1);
  }

  function getReferenceEdge(text) {
    if (hasAny(text, ["上边缘", "上沿", "顶部边缘", "top edge"])) return "top";
    return "bottom";
  }

  function extractBounceHeight(text) {
    const match = text.match(/(?:弹起|反弹|回弹|bounce)\s*(-?\d+(?:\.\d+)?)\s*(px|像素|点|pt)?/i);
    if (!match) return 0;
    const value = Math.abs(Number(match[1]));
    if (!Number.isFinite(value)) return 0;
    return clamp(value, 8, Math.max(12, Math.min(state.canvas.width, state.canvas.height) * 0.4));
  }

  function extractBounceCount(text) {
    const match = text.match(/([一二两三四五六七八九十\d]+)\s*(?:次|遍|回)/);
    if (!match) return 3;
    return clamp(parseChineseNumber(match[1]), 1, 12);
  }

  function parseChineseNumber(text) {
    const raw = String(text || "").trim();
    if (/^\d+$/.test(raw)) return Number(raw);

    const digits = {
      一: 1,
      二: 2,
      两: 2,
      三: 3,
      四: 4,
      五: 5,
      六: 6,
      七: 7,
      八: 8,
      九: 9,
    };

    if (raw === "十") return 10;
    if (raw.startsWith("十")) return 10 + (digits[raw.slice(1)] || 0);
    if (raw.includes("十")) {
      const [tens, ones] = raw.split("十");
      return (digits[tens] || 1) * 10 + (digits[ones] || 0);
    }
    return digits[raw] || 3;
  }

  function getAutoBounceHeight(layer) {
    const pose = getEditPose(layer);
    const fallDistance = Math.max(0, pose.y - layer.source.y);
    return round(clamp(fallDistance * 0.28, 24, Math.max(28, pose.height * 0.65)), 1);
  }

  function restoreOriginalComposition() {
    state.layers.forEach((layer) => {
      const original = layer.originalSource || layer.source;
      layer.source = { ...original };
      layer.target = { ...original };
    });
  }

  function applyMotionTiming(text, notes) {
    if (hasAny(text, ["慢", "slow", "舒缓", "cinematic"])) {
      setMotionValues({ duration: 1450, stagger: Math.max(state.stagger, 70) });
      notes.push("慢速节奏");
    }

    if (hasAny(text, ["快", "fast", "迅速", "干脆"])) {
      setMotionValues({ duration: 620, stagger: Math.min(state.stagger, 25) });
      notes.push("快速节奏");
    }

    if (hasAny(text, ["弹性", "弹", "expressive", "冲击"])) {
      setMotionValues({ easing: "cubic-bezier(.7,0,.2,1)" });
      notes.push("弹性缓动");
    }

    if (hasAny(text, ["线性", "linear"])) {
      setMotionValues({ easing: "linear" });
      notes.push("线性缓动");
    }

    if (hasAny(text, ["错落", "stagger", "依次", "逐个"])) {
      setMotionValues({ stagger: Math.max(state.stagger, 80) });
      notes.push("错落时间");
    }

    if (hasAny(text, ["同时", "一起", "同步"])) {
      setMotionValues({ stagger: 0 });
      notes.push("同步播放");
    }
  }

  function setMotionValues(values) {
    if (values.duration != null) {
      state.duration = clamp(Number(values.duration), 200, 3000);
      els.durationInput.value = String(state.duration);
      els.durationOutput.textContent = `${state.duration}ms`;
    }

    if (values.stagger != null) {
      state.stagger = clamp(Number(values.stagger), 0, 160);
      els.staggerInput.value = String(state.stagger);
      els.staggerOutput.textContent = `${state.stagger}ms`;
    }

    if (values.easing) {
      state.easing = values.easing;
      syncEasingSelect(state.easing);
      els.curveValue.textContent = state.easing;
    }
  }

  function applyTitleLayout(text, notes) {
    const titles = getTitleLayers();
    if (!titles.length) return;

    titles.forEach((layer, index) => {
      const pose = getEditPose(layer);
      if (hasAny(text, ["放大", "变大", "大标题", "hero"])) {
        resizeLayerAroundCenter(layer, 1.18);
      }

      if (hasAny(text, ["顶部", "上方", "top", "向上"])) {
        pose.y = 42 + index * 18;
      } else if (hasAny(text, ["底部", "下方", "bottom"])) {
        pose.y = state.canvas.height - pose.height - 88 - index * 18;
      }

      if (hasAny(text, ["居中", "center", "中间"])) {
        pose.x = (state.canvas.width - pose.width) / 2;
      } else if (hasAny(text, ["右", "right"])) {
        pose.x = state.canvas.width - pose.width - 32;
      } else {
        pose.x = 32;
      }
    });

    notes.push("标题构图");
  }

  function arrangeCards(mode, notes) {
    const cards = getCardLayers();
    if (!cards.length) return;

    const margin = 32;
    const gap = 16;

    if (mode === "grid") {
      const cols = cards.length > 1 ? 2 : 1;
      const width = (state.canvas.width - margin * 2 - gap * (cols - 1)) / cols;
      const height = Math.max(84, Math.min(132, average(cards.map((layer) => getEditPose(layer).height)) * 1.25));
      const startY = Math.max(210, Math.round(state.canvas.height * 0.31));

      cards.forEach((layer, index) => {
        const pose = getEditPose(layer);
        pose.width = width;
        pose.height = height;
        pose.x = margin + (index % cols) * (width + gap);
        pose.y = startY + Math.floor(index / cols) * (height + gap);
      });

      notes.push("卡片并排");
      return;
    }

    const width = state.canvas.width - margin * 2;
    const height = Math.max(68, Math.min(96, average(cards.map((layer) => getEditPose(layer).height))));
    const startY = Math.max(220, Math.round(state.canvas.height * 0.34));

    cards.forEach((layer, index) => {
      const pose = getEditPose(layer);
      pose.width = width;
      pose.height = height;
      pose.x = margin;
      pose.y = startY + index * (height + 14);
    });

    notes.push("卡片堆叠");
  }

  function applyPosterLayout(notes) {
    const title = getTitleLayers()[0];
    const visual = getVisualLayers()[0];
    const buttons = getButtonLayers();

    if (title) {
      const pose = getEditPose(title);
      pose.width = state.canvas.width - 56;
      pose.height = Math.max(pose.height, title.source.height * 1.16);
      pose.x = 28;
      pose.y = 54;
    }

    if (visual) {
      const pose = getEditPose(visual);
      const ratio = pose.height / Math.max(1, pose.width);
      pose.width = state.canvas.width - 64;
      pose.height = pose.width * ratio;
      pose.x = 32;
      pose.y = Math.round(state.canvas.height * 0.34);
      pose.rotation = -5;
    }

    arrangeCards("stack", notes);

    buttons.forEach((layer, index) => {
      const pose = getEditPose(layer);
      pose.width = state.canvas.width - 64;
      pose.x = 32;
      pose.y = state.canvas.height - pose.height - 36 - index * 8;
    });

    notes.push("海报式构图");
  }

  function applyGatherLayout(text, notes) {
    const layers = resolvePromptLayers(text);
    const centerX = state.canvas.width / 2;
    const centerY = state.canvas.height / 2;

    layers.forEach((layer, index) => {
      const pose = getEditPose(layer);
      const column = index % 3 - 1;
      const row = Math.floor(index / 3) - 1;
      pose.x = centerX - pose.width / 2 + column * 18;
      pose.y = centerY - pose.height / 2 + row * 16;
      pose.rotation = 0;
    });

    notes.push("中心聚拢");
  }

  function applySpreadLayout(text, notes) {
    const layers = resolvePromptLayers(text);
    const centerX = state.canvas.width / 2;
    const centerY = state.canvas.height / 2;
    const radius = Math.min(state.canvas.width, state.canvas.height) * 0.34;

    layers.forEach((layer, index) => {
      const pose = getEditPose(layer);
      const angle = -Math.PI / 2 + (Math.PI * 2 * index) / Math.max(1, layers.length);
      pose.x = centerX + Math.cos(angle) * radius - pose.width / 2;
      pose.y = centerY + Math.sin(angle) * radius - pose.height / 2;
      pose.rotation = round((index % 2 === 0 ? -1 : 1) * 7, 1);
    });

    notes.push("散开构图");
  }

  function centerPromptLayers(text, notes) {
    const layers = resolvePromptLayers(text);
    if (!layers.length) return;

    layers.forEach((layer) => {
      const pose = getEditPose(layer);
      pose.x = (state.canvas.width - pose.width) / 2;
      pose.y = (state.canvas.height - pose.height) / 2;
    });

    notes.push("居中对齐");
  }

  function rotatePromptLayers(text, notes) {
    const layers = hasAny(text, ["图片", "图像", "视觉", "头像", "image", "avatar", "hero"])
      ? getVisualLayers()
      : resolvePromptLayers(text);
    if (!layers.length) return;

    layers.forEach((layer, index) => {
      const direction = index % 2 === 0 ? -1 : 1;
      getEditPose(layer).rotation += direction * 6;
    });

    notes.push("轻微旋转");
  }

  function movePromptLayers(text, intent, notes) {
    const layers = resolvePromptLayers(text);
    if (!layers.length) return;

    layers.forEach((layer) => {
      const pose = getEditPose(layer);
      pose.x = round(pose.x + intent.dx, 1);
      pose.y = round(pose.y + intent.dy, 1);
    });

    notes.push(`图层${intent.label}移动 ${intent.distance}px`);
  }

  function scalePromptLayers(text, factor, notes) {
    const layers = resolvePromptLayers(text);
    if (!layers.length) return;

    layers.forEach((layer) => resizeLayerAroundCenter(layer, factor));
    notes.push(factor > 1 ? "图层放大" : "图层缩小");
  }

  function applyEntranceStart(text, notes) {
    const layers = resolvePromptLayers(text);
    const offset = Math.max(96, Math.min(state.canvas.width, state.canvas.height) * 0.28);
    const direction = getEntranceDirection(text);
    const fade = hasAny(text, ["淡入", "fade", "入场", "出现"]);
    const scale = hasAny(text, ["缩放", "scale", "弹出", "pop"]);

    layers.forEach((layer) => {
      const start = { ...layer.target };

      if (direction === "left") start.x -= offset;
      if (direction === "right") start.x += offset;
      if (direction === "top") start.y -= offset;
      if (direction === "bottom") start.y += offset;

      if (fade) start.opacity = 0;

      if (scale) {
        start.width = Math.max(1, start.width * 0.86);
        start.height = Math.max(1, start.height * 0.86);
      }

      layer.source = start;
    });

    notes.push("入场起点");
  }

  function hasEntranceIntent(text) {
    return hasAny(text, [
      "从下",
      "从上",
      "从左",
      "从右",
      "往上",
      "往下",
      "入场",
      "飞入",
      "淡入",
      "fade in",
      "slide",
      "enter",
    ]);
  }

  function getEntranceDirection(text) {
    if (hasAny(text, ["从左", "左侧", "left"])) return "left";
    if (hasAny(text, ["从右", "右侧", "right"])) return "right";
    if (hasAny(text, ["从上", "上方进入", "top"])) return "top";
    return "bottom";
  }

  function getMoveIntent(text) {
    const directions = [
      {
        label: "向右",
        dx: 1,
        dy: 0,
        words: ["向右", "往右", "朝右", "右移", "右移动", "move right", "slide right", "shift right", "right by"],
      },
      {
        label: "向左",
        dx: -1,
        dy: 0,
        words: ["向左", "往左", "朝左", "左移", "左移动", "move left", "slide left", "shift left", "left by"],
      },
      {
        label: "向上",
        dx: 0,
        dy: -1,
        words: ["向上", "往上", "朝上", "上移", "上移动", "move up", "slide up", "shift up", "up by"],
      },
      {
        label: "向下",
        dx: 0,
        dy: 1,
        words: ["向下", "往下", "朝下", "下移", "下移动", "move down", "slide down", "shift down", "down by"],
      },
    ];

    const direction = directions.find((item) => hasAny(text, item.words));
    if (!direction) return null;

    const distance = extractMoveDistance(text);
    return {
      label: direction.label,
      distance,
      dx: direction.dx * distance,
      dy: direction.dy * distance,
    };
  }

  function extractMoveDistance(text) {
    const match = text.match(/(-?\d+(?:\.\d+)?)\s*(px|像素|点|pt)?/i);
    if (!match) return 48;

    const value = Math.abs(Number(match[1]));
    if (!Number.isFinite(value)) return 48;
    return clamp(value, 1, Math.max(state.canvas.width, state.canvas.height));
  }

  function resolvePromptLayers(text) {
    const mentioned = getMentionedLayers(text);
    if (mentioned.length) return hasReferenceIntent(text) ? [mentioned[0]] : mentioned;

    const named = getNamedLayers(text);
    if (named.length > 1 && hasReferenceIntent(text)) return [named[0]];
    if (named.length) return named;
    if (hasAny(text, ["全部", "整体", "所有", "all", "everything"])) return getMotionLayers();
    if (hasAny(text, ["标题", "title", "headline", "主标题"])) return getTitleLayers();
    if (hasAny(text, ["文字", "文案", "text"])) return state.layers.filter((layer) => layer.type === "TEXT");
    if (hasAny(text, ["卡片", "card"])) return getCardLayers();
    if (hasAny(text, ["按钮", "button", "cta"])) return getButtonLayers();
    if (hasAny(text, ["图片", "图像", "视觉", "头像", "image", "avatar", "hero"])) return getVisualLayers();

    const selected = getSelectedLayer();
    if (selected && !isSceneFrame(selected)) return [selected];
    return getMotionLayers();
  }

  function getNamedLayers(text) {
    return state.layers.map((layer) => {
      const name = normalizeText(layer.name);
      return {
        layer,
        index: name.length >= 2 ? normalizeText(text).indexOf(name) : -1,
      };
    })
      .filter((item) => item.index >= 0 && !isSceneFrame(item.layer))
      .sort((a, b) => a.index - b.index || a.layer.order - b.layer.order)
      .map((item) => item.layer);
  }

  function getMentionedLayers(text) {
    const normalized = normalizeText(text);
    return state.layers.map((layer) => {
      const indexes = getLayerMentionAliases(layer)
        .map((mention) => normalized.indexOf(normalizeText(mention)))
        .filter((index) => index >= 0);
      return {
        layer,
        index: indexes.length ? Math.min(...indexes) : -1,
      };
    })
      .filter((item) => item.index >= 0 && !isSceneFrame(item.layer))
      .sort((a, b) => a.index - b.index || a.layer.order - b.layer.order)
      .map((item) => item.layer);
  }

  function getReferenceLayer(text) {
    const mentioned = getMentionedLayers(text);
    if (mentioned.length > 1) return mentioned[1];

    const named = getNamedLayers(text);
    if (named.length > 1) return named[1];
    return null;
  }

  function hasReferenceIntent(text) {
    return hasAny(normalizeText(text), [
      "到",
      "边缘",
      "边界",
      "下沿",
      "上沿",
      "碰撞",
      "撞到",
      "反弹",
      "弹起",
      "参照",
      "参考",
      "edge",
      "boundary",
      "bounce",
    ]);
  }

  function getMotionLayers() {
    return state.layers.filter((layer) => !isSceneFrame(layer));
  }

  function isSceneFrame(layer) {
    return layer.isContainer &&
      layer.parentId === null &&
      Math.abs(layer.source.width - state.canvas.width) < 2 &&
      Math.abs(layer.source.height - state.canvas.height) < 2;
  }

  function getTitleLayers() {
    const namedTitles = state.layers.filter((layer) => {
      const name = normalizeText(layer.name);
      return layer.type === "TEXT" && hasAny(name, ["title", "headline", "标题", "主标题"]);
    });

    if (namedTitles.length) return namedTitles;
    return state.layers.filter((layer) => layer.type === "TEXT").slice(0, 1);
  }

  function getCardLayers() {
    const cards = state.layers.filter((layer) => {
      const name = normalizeText(layer.name);
      return !isSceneFrame(layer) &&
        (hasAny(name, ["card", "卡片"]) ||
          (layer.type === "RECTANGLE" &&
            layer.source.width > state.canvas.width * 0.34 &&
            layer.source.height < state.canvas.height * 0.18 &&
            !hasAny(name, ["cta", "button", "按钮", "header", "背景"])));
    });

    return cards.sort((a, b) => a.order - b.order);
  }

  function getButtonLayers() {
    return state.layers.filter((layer) => {
      const name = normalizeText(layer.name);
      return !isSceneFrame(layer) && hasAny(name, ["cta", "button", "按钮"]);
    });
  }

  function getVisualLayers() {
    return state.layers.filter((layer) => {
      const name = normalizeText(layer.name);
      return !isSceneFrame(layer) &&
        layer.type !== "TEXT" &&
        !getCardLayers().includes(layer) &&
        !hasAny(name, ["cta", "button", "按钮"]);
    }).sort((a, b) => (b.source.width * b.source.height) - (a.source.width * a.source.height));
  }

  function resizeLayerAroundCenter(layer, factor) {
    const pose = getEditPose(layer);
    const cx = pose.x + pose.width / 2;
    const cy = pose.y + pose.height / 2;
    pose.width = Math.max(1, pose.width * factor);
    pose.height = Math.max(1, pose.height * factor);
    pose.x = cx - pose.width / 2;
    pose.y = cy - pose.height / 2;
  }

  function average(values) {
    if (!values.length) return 0;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }

  function clearLayerEasingOverrides() {
    state.layers.forEach((layer) => {
      delete layer.easingOverride;
      delete layer.motionLine;
      delete layer.motionKeyframes;
    });
  }

  function extractCurveFromText(text) {
    const match = String(text || "").match(/\[curve:\s*([^\]]+)\]/i);
    if (!match) return "";

    const easing = match[1].trim();
    if (isSafeEasing(easing)) return easing;
    return "";
  }

  function stripCurveToken(text) {
    return String(text || "").replace(/\s*\[curve:[^\]]+\]/ig, " ");
  }

  function isSafeEasing(easing) {
    if (/^(linear|ease|ease-in|ease-out|ease-in-out)$/i.test(easing)) return true;
    const match = easing.match(/^cubic-bezier\(([^)]+)\)$/i);
    if (!match) return false;
    const values = match[1].split(",").map((value) => Number(value.trim()));
    return values.length === 4 && values.every((value) => Number.isFinite(value));
  }

  function uniqueNotes(notes) {
    return Array.from(new Set(notes));
  }

  function normalizeText(text) {
    return String(text || "").trim().toLowerCase();
  }

  function hasAny(text, words) {
    return words.some((word) => text.includes(word));
  }

  function renderTargetChip() {
    const selected = getSelectedLayer();
    const hasTarget = selected && !isSceneFrame(selected);
    els.botTargetChip.textContent = hasTarget ? getLayerMention(selected, state.activePose) : "未选择元素";
    els.botTargetChip.classList.toggle("active", Boolean(hasTarget));
  }

  function rememberBotSelection() {
    if (els.botInput.selectionStart == null) return;
    state.botSelection = {
      start: els.botInput.selectionStart,
      end: els.botInput.selectionEnd == null ? els.botInput.selectionStart : els.botInput.selectionEnd,
    };
  }

  function insertSelectedMention() {
    const selected = getSelectedLayer();
    if (!selected || isSceneFrame(selected)) return;

    const mention = getLayerMention(selected, state.activePose);
    const input = els.botInput;
    const value = input.value;
    const useLiveSelection = document.activeElement === input && input.selectionStart != null;
    const savedStart = clamp(state.botSelection.start, 0, value.length);
    const savedEnd = clamp(state.botSelection.end, 0, value.length);
    const start = useLiveSelection ? input.selectionStart : savedStart;
    const end = useLiveSelection ? input.selectionEnd : savedEnd;
    const before = value.slice(0, start);
    const after = value.slice(end);
    const leading = before && !/[\s([{（【]$/.test(before) ? " " : "";
    const trailing = after && !/^[\s,.;:!?，。；：、)）】]/.test(after) ? " " : " ";
    const insert = `${leading}${mention}${trailing}`;
    const nextValue = `${before}${insert}${after}`;
    const nextCaret = before.length + insert.length;

    input.value = nextValue;
    input.focus();
    input.setSelectionRange(nextCaret, nextCaret);
    state.botSelection = { start: nextCaret, end: nextCaret };
  }

  function buildPromptWithContext(prompt) {
    const cleanPrompt = String(prompt || "").trim();
    const selected = getSelectedLayer();
    if (!selected || isSceneFrame(selected)) return cleanPrompt;
    if (!cleanPrompt) return "";

    const normalized = normalizeText(cleanPrompt);
    if (cleanPrompt.includes("@") || hasAny(normalized, ["整体", "全部", "所有", "all", "everything"])) {
      return cleanPrompt;
    }

    return `${cleanPrompt} ${getLayerMention(selected)}`;
  }

  function stripSelectedMention(text) {
    const selected = getSelectedLayer();
    if (!selected) return String(text || "");
    return getLayerMentionAliases(selected).reduce((value, mention) => {
      return value.replace(new RegExp(escapeRegExp(mention), "ig"), "");
    }, String(text || "")).trim();
  }

  function getLayerMention(layer, poseKey) {
    const prefix = (poseKey || state.activePose) === "source" ? "A" : "B";
    return `@${prefix}:${layer.name}`;
  }

  function getLayerMentionAliases(layer) {
    return [
      `@${layer.name}`,
      `@A:${layer.name}`,
      `@B:${layer.name}`,
      `@source:${layer.name}`,
      `@target:${layer.name}`,
    ];
  }

  function escapeRegExp(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function getSelectedLayer() {
    return state.selectedId ? state.layerById.get(state.selectedId) : null;
  }

  function setStatus(message) {
    els.importStatus.textContent = message;
  }

  function isFiniteNumber(value) {
    return Number.isFinite(Number(value));
  }

  function round(value, precision) {
    const factor = Math.pow(10, precision == null ? 0 : precision);
    return Math.round(Number(value) * factor) / factor;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function safeRatio(a, b) {
    return Number(a) / Math.max(1, Number(b));
  }

  function loadSample() {
    const sample = {
      name: "Sample onboarding card",
      document: {
        id: "0:0",
        name: "Document",
        type: "DOCUMENT",
        children: [
          {
            id: "0:1",
            name: "Page 1",
            type: "CANVAS",
            children: [
              {
                id: "1:1",
                name: "Mobile screen",
                type: "FRAME",
                absoluteBoundingBox: { x: 100, y: 80, width: 390, height: 844 },
                fills: [{ type: "SOLID", color: { r: 0.969, g: 0.976, b: 0.988 }, opacity: 1 }],
                cornerRadius: 0,
                children: [
                  {
                    id: "1:2",
                    name: "Header block",
                    type: "RECTANGLE",
                    absoluteBoundingBox: { x: 124, y: 116, width: 342, height: 244 },
                    cornerRadius: 28,
                    fills: [{
                      type: "GRADIENT_LINEAR",
                      gradientStops: [
                        { position: 0, color: { r: 0.055, g: 0.082, b: 0.145, a: 1 } },
                        { position: 1, color: { r: 0.0, g: 0.565, b: 0.612, a: 1 } },
                      ],
                    }],
                  },
                  {
                    id: "1:3",
                    name: "Avatar",
                    type: "ELLIPSE",
                    absoluteBoundingBox: { x: 156, y: 154, width: 96, height: 96 },
                    fills: [{ type: "SOLID", color: { r: 0.945, g: 0.702, b: 0.231 }, opacity: 1 }],
                  },
                  {
                    id: "1:4",
                    name: "Title",
                    type: "TEXT",
                    characters: "Design motion in context",
                    absoluteBoundingBox: { x: 132, y: 398, width: 326, height: 76 },
                    fills: [{ type: "SOLID", color: { r: 0.07, g: 0.08, b: 0.11 }, opacity: 1 }],
                    style: { fontSize: 34, fontWeight: 800, lineHeightPx: 38, textAlignHorizontal: "LEFT" },
                  },
                  {
                    id: "1:5",
                    name: "Subtitle",
                    type: "TEXT",
                    characters: "Import layers, reshape the second composition, then preview the generated transition.",
                    absoluteBoundingBox: { x: 132, y: 492, width: 300, height: 66 },
                    fills: [{ type: "SOLID", color: { r: 0.38, g: 0.42, b: 0.49 }, opacity: 1 }],
                    style: { fontSize: 17, fontWeight: 500, lineHeightPx: 22, textAlignHorizontal: "LEFT" },
                  },
                  {
                    id: "1:6",
                    name: "Card one",
                    type: "RECTANGLE",
                    absoluteBoundingBox: { x: 132, y: 594, width: 326, height: 74 },
                    cornerRadius: 18,
                    fills: [{ type: "SOLID", color: { r: 1, g: 1, b: 1 }, opacity: 1 }],
                    strokes: [{ type: "SOLID", color: { r: 0.82, g: 0.85, b: 0.9 }, opacity: 1 }],
                    strokeWeight: 1,
                  },
                  {
                    id: "1:7",
                    name: "Card two",
                    type: "RECTANGLE",
                    absoluteBoundingBox: { x: 132, y: 684, width: 326, height: 74 },
                    cornerRadius: 18,
                    fills: [{ type: "SOLID", color: { r: 1, g: 1, b: 1 }, opacity: 1 }],
                    strokes: [{ type: "SOLID", color: { r: 0.82, g: 0.85, b: 0.9 }, opacity: 1 }],
                    strokeWeight: 1,
                  },
                  {
                    id: "1:8",
                    name: "CTA",
                    type: "RECTANGLE",
                    absoluteBoundingBox: { x: 132, y: 790, width: 326, height: 58 },
                    cornerRadius: 18,
                    fills: [{ type: "SOLID", color: { r: 0.141, g: 0.42, b: 0.996 }, opacity: 1 }],
                  },
                  {
                    id: "1:9",
                    name: "CTA label",
                    type: "TEXT",
                    characters: "Preview transition",
                    absoluteBoundingBox: { x: 218, y: 809, width: 154, height: 22 },
                    fills: [{ type: "SOLID", color: { r: 1, g: 1, b: 1 }, opacity: 1 }],
                    style: { fontSize: 16, fontWeight: 800, lineHeightPx: 20, textAlignHorizontal: "CENTER" },
                  },
                ],
              },
            ],
          },
        ],
      },
    };

    importFigmaData(sample, "Sample Figma JSON");
    applySampleTarget();
    renderAll();
    setStatus("Sample");
  }

  function applySampleTarget() {
    const changes = {
      "1:2": { x: 24, y: 438, width: 342, height: 244, rotation: -4 },
      "1:3": { x: 246, y: 484, width: 86, height: 86 },
      "1:4": { x: 32, y: 64, width: 326, height: 76 },
      "1:5": { x: 32, y: 154, width: 300, height: 66 },
      "1:6": { x: 32, y: 258, width: 150, height: 126 },
      "1:7": { x: 208, y: 258, width: 150, height: 126 },
      "1:8": { x: 32, y: 748, width: 326, height: 58 },
      "1:9": { x: 118, y: 767, width: 154, height: 22 },
    };

    state.layers.forEach((layer) => {
      const change = changes[layer.figmaId];
      if (change) {
        layer.target = { ...layer.target, ...change };
      }
    });
  }

  init();
}());
