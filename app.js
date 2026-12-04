"use strict";

// ===== ユーティリティ（textContentベースで描画し、データ由来のHTML注入を避ける） =====
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function rarityClass(rarity) {
  return "rarity-" + rarity.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
}

function makeInitials(name) {
  const words = name.replace(/[^A-Za-z0-9 ]+/g, " ").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function createIconBox(imgUrl, altText, wrapClass, imgClass) {
  const wrap = el("div", wrapClass);
  const showFallback = () => {
    wrap.replaceChildren(el("span", "item-icon-fallback", makeInitials(altText)));
  };
  if (!imgUrl) {
    showFallback();
    return wrap;
  }
  const img = document.createElement("img");
  img.className = imgClass;
  img.src = imgUrl;
  img.alt = altText;
  img.loading = "lazy";
  img.decoding = "async";
  img.referrerPolicy = "no-referrer";
  img.addEventListener("error", showFallback, { once: true });
  wrap.appendChild(img);
  return wrap;
}

// ===== ヘッダー =====
document.getElementById("summary-line").textContent =
  `アイテム ${ROR2_ITEMS.length}件 ／ サバイバー ${ROR2_SURVIVORS.length}名 ／ ステージ ${ROR2_STAGES.length}件`;

// ===== タブ切り替え =====
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => {
      const isActive = b === btn;
      b.classList.toggle("active", isActive);
      b.setAttribute("aria-selected", String(isActive));
    });
    document.querySelectorAll(".panel").forEach((p) => {
      p.classList.toggle("active", p.id === "panel-" + btn.dataset.tab);
    });
  });
});

// ===== アイテム =====
const RARITY_ORDER = [
  "Common", "Uncommon", "Legendary", "Boss", "Lunar", "Void",
  "Meal", "Hallowed", "Hex", "Ntormat",
  "Equipment", "Lunar Equipment", "Elite Equipment", "Untiered"
];
let activeRarity = "All";

const chipsBox = document.getElementById("rarity-chips");
function addChip(label, value) {
  const count = value === "All"
    ? ROR2_ITEMS.length
    : ROR2_ITEMS.filter((i) => i.rarity === value).length;
  const chip = el("button", "chip" + (value === "All" ? " active" : ""));
  chip.type = "button";
  if (value !== "All") {
    chip.appendChild(el("span", "chip-dot " + rarityClass(value)));
  }
  chip.appendChild(document.createTextNode(`${label} (${count})`));
  chip.addEventListener("click", () => {
    activeRarity = value;
    chipsBox.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === chip));
    renderItems();
  });
  chipsBox.appendChild(chip);
}
addChip("All", "All");
RARITY_ORDER.forEach((r) => addChip(r, r));

function renderItems() {
  const q = document.getElementById("item-search").value.trim().toLowerCase();
  const grid = document.getElementById("item-grid");
  grid.replaceChildren();
  let shown = 0;

  for (const item of ROR2_ITEMS) {
    if (activeRarity !== "All" && item.rarity !== activeRarity) continue;
    const hay = (item.name + " " + item.effect + " " + (item.dlc || "")).toLowerCase();
    if (q && !hay.includes(q)) continue;
    shown++;

    const rClass = rarityClass(item.rarity);
    const card = el("article", `card item-card ${rClass}`);

    const head = el("div", "item-head");
    head.appendChild(createIconBox(item.img, item.name, "item-icon-wrap", "item-icon"));

    const titleBlock = el("div", "item-title-block");
    titleBlock.appendChild(el("h3", "card-title", item.name));

    const badges = el("div", "item-badges");
    badges.appendChild(el("span", `badge ${rClass}`, item.rarity));
    if (item.dlc) badges.appendChild(el("span", "badge badge-dlc", item.dlc));
    titleBlock.appendChild(badges);

    head.appendChild(titleBlock);
    card.appendChild(head);

    card.appendChild(el("p", "effect", item.effect));

    const meta = el("div", "meta");
    if (item.stack) meta.appendChild(el("span", "meta-item", "スタック: " + item.stack));
    if (item.cooldown) meta.appendChild(el("span", "meta-item", "CD: " + item.cooldown));
    if (meta.childNodes.length) card.appendChild(meta);

    grid.appendChild(card);
  }
  document.getElementById("item-count").textContent = `${shown}件表示`;
}
document.getElementById("item-search").addEventListener("input", renderItems);
renderItems();

// ===== サバイバー =====
function addStatPill(parent, label, value) {
  const pill = el("span", "stat-pill");
  pill.appendChild(el("span", "stat-label", label));
  pill.appendChild(document.createTextNode(String(value)));
  parent.appendChild(pill);
}

function renderSurvivors() {
  const q = document.getElementById("survivor-search").value.trim().toLowerCase();
  const grid = document.getElementById("survivor-grid");
  grid.replaceChildren();
  let shown = 0;

  for (const s of ROR2_SURVIVORS) {
    const skillText = s.skills
      .map((sk) => sk.name + " " + sk.effect + " " + (sk.alts || []).map((a) => a.name + " " + a.effect).join(" "))
      .join(" ");
    const hay = (s.name + " " + s.dlc + " " + s.passive + " " + (s.build || "") + " " + skillText).toLowerCase();
    if (q && !hay.includes(q)) continue;
    shown++;

    const card = el("article", "card survivor-card");

    const head = el("div", "survivor-head");
    head.appendChild(createIconBox(s.img, s.name, "survivor-icon-wrap", "survivor-icon"));

    const titleWrap = el("div", "survivor-title-wrap");
    const title = el("h3", "card-title");
    if (s.url) {
      const a = el("a", "", s.name);
      a.href = s.url;
      a.target = "_blank";
      a.rel = "noopener";
      title.appendChild(a);
    } else {
      title.textContent = s.name;
    }
    titleWrap.appendChild(title);
    titleWrap.appendChild(el("span", "badge badge-dlc", s.dlc));
    head.appendChild(titleWrap);
    card.appendChild(head);

    const stats = el("div", "stat-grid");
    addStatPill(stats, "解放", s.unlock);
    addStatPill(stats, "HP", s.hp);
    addStatPill(stats, "再生", s.regen);
    addStatPill(stats, "ダメージ", s.dmg);
    addStatPill(stats, "防御", s.armor);
    card.appendChild(stats);

    if (s.passive) {
      const passiveBox = el("div", "passive-box");
      passiveBox.appendChild(el("span", "passive-label", "パッシブ"));
      passiveBox.appendChild(document.createTextNode(s.passive));
      card.appendChild(passiveBox);
    }

    if (s.build) {
      const buildBox = el("div", "build-box");
      buildBox.appendChild(el("span", "build-label", "おすすめビルド"));
      buildBox.appendChild(document.createTextNode(s.build));
      card.appendChild(buildBox);
    }

    const list = el("ul", "skill-list");
    for (const sk of s.skills) {
      const li = el("li", "skill");
      const skHead = el("div", "skill-header");
      skHead.appendChild(el("span", "slot", sk.slot));
      skHead.appendChild(el("span", "skill-name", sk.name));
      li.appendChild(skHead);
      li.appendChild(el("p", "skill-effect", sk.effect));

      if (sk.alts) {
        const altBox = el("div", "alts");
        for (const alt of sk.alts) {
          const ap = el("p", "alt");
          ap.appendChild(el("span", "alt-label", "代替"));
          ap.appendChild(el("span", "skill-name", alt.name));
          ap.appendChild(document.createTextNode(alt.effect));
          altBox.appendChild(ap);
        }
        li.appendChild(altBox);
      }
      list.appendChild(li);
    }
    card.appendChild(list);
    grid.appendChild(card);
  }
  document.getElementById("survivor-count").textContent = `${shown}名表示`;
}
document.getElementById("survivor-search").addEventListener("input", renderSurvivors);
renderSurvivors();

// ===== ステージ =====
const STAGE_ORDER = ["Stage 1", "Stage 2", "Stage 3", "Stage 4", "Stage 5", "Final", "Hidden", "Other"];
const STAGE_LABEL = {
  "Stage 1": "Stage 1",
  "Stage 2": "Stage 2",
  "Stage 3": "Stage 3",
  "Stage 4": "Stage 4",
  "Stage 5": "Stage 5",
  "Final": "最終ステージ",
  "Hidden": "隠しエリア",
  "Other": "その他"
};

const notesBox = document.getElementById("stage-notes");
for (const note of ROR2_NOTES) {
  const box = el("div", "note-card");
  box.appendChild(el("h4", "", note.title));
  box.appendChild(el("p", "", note.body));
  notesBox.appendChild(box);
}

function addStageMetaRow(parent, label, value) {
  const row = el("div", "stage-meta-row");
  row.appendChild(el("strong", "", label + ": "));
  row.appendChild(document.createTextNode(value));
  parent.appendChild(row);
}

function renderStages() {
  const q = document.getElementById("stage-search").value.trim().toLowerCase();
  const groups = document.getElementById("stage-groups");
  groups.replaceChildren();
  let shown = 0;

  for (const stageKey of STAGE_ORDER) {
    const stages = ROR2_STAGES
      .filter((s) => s.stage === stageKey)
      .filter((s) => {
        if (!q) return true;
        return (s.name + " " + s.gimmicks + " " + s.dlc).toLowerCase().includes(q);
      });
    if (!stages.length) continue;

    const section = el("section", "stage-group");
    section.appendChild(el("h3", "group-title", STAGE_LABEL[stageKey]));
    const grid = el("div", "grid");

    for (const s of stages) {
      shown++;
      const card = el("article", "card stage-card");
      const head = el("div", "card-head");
      const title = el("h4", "card-title");
      if (s.url) {
        const a = el("a", "", s.name);
        a.href = s.url;
        a.target = "_blank";
        a.rel = "noopener";
        title.appendChild(a);
      } else {
        title.textContent = s.name;
      }
      head.appendChild(title);
      head.appendChild(el("span", "badge badge-dlc", s.dlc));
      card.appendChild(head);

      card.appendChild(el("p", "effect", s.gimmicks));

      const hasVariants = s.variants && s.variants !== "-";
      const hasNewt = s.newt && s.newt !== "-";
      if (hasVariants || hasNewt) {
        const metaList = el("div", "stage-meta-list");
        if (hasVariants) addStageMetaRow(metaList, "バリアント", s.variants);
        if (hasNewt) addStageMetaRow(metaList, "ニュート祭壇", s.newt);
        card.appendChild(metaList);
      }
      grid.appendChild(card);
    }
    section.appendChild(grid);
    groups.appendChild(section);
  }
  document.getElementById("stage-count").textContent = `${shown}件表示`;
}
document.getElementById("stage-search").addEventListener("input", renderStages);
renderStages();
