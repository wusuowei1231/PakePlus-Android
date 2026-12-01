// ============ 视觉素材配置（要换图标 / 图片，只改这里，不用动业务代码）============
// 说明：
//   1) 图标：填任意 emoji 或符号，界面上的按钮、导航会自动用这里的值；
//   2) 产品缩略图：优先取记录里 imgs 列的第 1 张图；没有图时显示 placeholder；
//   3) placeholder 可以填 emoji（如 "📦"），也可以填图片地址（http 开头或 data: 开头会自动按图片显示）。
const THEME = {
	// —— 产品卡片缩略图 ——
	cardThumb: {
		enable: true, // false = 移动端卡片不显示缩略图
		thumbField: "imgs", // 从记录的哪一列取图片
		size: 56, // 缩略图尺寸（px）
		radius: 12, // 圆角（px）
		placeholder: "" // 无图时的占位：留空 = 线性图标；也可填 emoji 或图片地址
	},
	// —— 界面图标（换图标只改这里）——
	icon: {
		detail: "📋",
		out: "🚚",
		prod: "📦",
		quiz: "📝",
		mine: "👤",
		enterExam: "🔓",
		exitExam: "🔒",
		empty: "📭", // 空数据提示图标
		search: "🔍",
		note: "📝",
		mineTitle: "", // 我的页面标题前缀图标（留空则只显示「个人中心」）
		mineAvatar: "👤" // 我的页面头像：填 emoji，或填图片地址（http/data: 开头）
	}
};
// 判断占位值是 emoji 还是图片地址
function isImgSrc(v) {
	return /^(https?:|data:image\/|blob:)/i.test(String(v || "").trim());
}
// 生成移动端卡片头部（缩略图 + 标题 + 副标题）
function buildCardHead(row, titleKey) {
	const cfg = THEME.cardThumb;
	if (!cfg || !cfg.enable) return "";
	let thumbHtml = "";
	const imgs = Array.isArray(row[cfg.thumbField]) ? row[cfg.thumbField] : [];
	const first = imgs[0];
	const style = `width:${cfg.size}px;height:${cfg.size}px;border-radius:${cfg.radius}px;`;
	if (first) {
		thumbHtml = `<img class="m-thumb" src="${first}" style="${style}" alt="产品图">`;
	} else if (isImgSrc(cfg.placeholder)) {
		thumbHtml = `<img class="m-thumb-ph" src="${cfg.placeholder}" style="${style}" alt="产品图">`;
	} else {
		const ph = String(cfg.placeholder || "").trim();
		thumbHtml =
			`<div class="m-thumb-ph" style="${style}">${ph ? escapeHtml(ph) : `<span class="m-thumb-ico">${svgIcon("box", Math.round(cfg.size*0.5))}</span>`}</div>`;
	}
	const title = escapeHtml(String(row[titleKey] ?? "未命名")) || "未命名";
	const subKey = pickSubKey(row, titleKey);
	const sub = subKey ? `${escapeHtml(subKey)}：${escapeHtml(String(row[subKey]))}` : "";
	return `<div class="m-card-head">${thumbHtml}<div><div class="m-card-title">${title}</div>${sub?`<div class="m-card-sub">${sub}</div>`:""}</div></div>`;
}
// 卡片副标题字段：除标题列外，第一个有值的字段
function pickSubKey(row, titleKey) {
	return Object.keys(row).filter(k => k !== "imgs" && k !== titleKey).find(k => String(row[k] ?? "").trim()) || "";
}
// 取卡片主键列：优先「型号」，否则第一列
function pickTitleKey(row) {
	const keys = Object.keys(row).filter(k => k !== "imgs");
	if (keys.includes("型号")) return "型号";
	return keys[0] || "型号";
}

// ===== 表格通用：状态徽章 / 分页器 =====
const PAGE_SIZE = 15;
let detailPage = 1,
	libPage = 1;
// 值命中这些关键词就渲染成彩色徽章（不新增字段，只美化已有单元格）
const BADGE_OK = ["合格", "正常", "通过", "已入库", "在库", "有货", "启用"];
const BADGE_BAD = ["不合格", "异常", "失败", "缺货", "停用", "无货"];

function cellHtml(val) {
	const s = String(val ?? "").trim();
	if (!s) return "—";
	const esc = escapeHtml(s);
	if (BADGE_OK.includes(s)) return `<span class="badge badge-ok">${esc}</span>`;
	if (BADGE_BAD.includes(s)) return `<span class="badge badge-bad">${esc}</span>`;
	return esc;
}
// 生成底部工具条：共N条 / 每页SIZE / 页码 / 前往
function pagerHtml(total, page, size, fnName) {
	const pages = Math.max(1, Math.ceil(total / size));
	const cur = Math.min(Math.max(1, page), pages);
	let nums = "";
	const push = n => {
		nums += `<button class="pg-num${n===cur?' active':''}" onclick="${fnName}(${n})">${n}</button>`;
	};
	const span = 2;
	let start = Math.max(1, cur - span),
		end = Math.min(pages, cur + span);
	if (start > 1) {
		push(1);
		if (start > 2) nums += `<span class="pg-dot">…</span>`;
	}
	for (let i = start; i <= end; i++) push(i);
	if (end < pages) {
		if (end < pages - 1) nums += `<span class="pg-dot">…</span>`;
		push(pages);
	}
	return `<div class="tbl-foot">
        <span class="tf-info">共 <b>${total}</b> 条 · 每页 ${size} 条</span>
        <div class="tf-pager">
            <button class="pg-arrow" onclick="${fnName}(${cur-1})" ${cur<=1?'disabled':''}>‹</button>
            ${nums}
            <button class="pg-arrow" onclick="${fnName}(${cur+1})" ${cur>=pages?'disabled':''}>›</button>
        </div>
        <span class="tf-jump">前往 <input type="number" min="1" max="${pages}" value="${cur}" onchange="${fnName}(this.value)"> 页</span>
    </div>`;
}

function gotoDetailPage(n) {
	const pages = Math.max(1, Math.ceil(getDetailShowList().length / PAGE_SIZE));
	detailPage = Math.min(Math.max(1, parseInt(n) || 1), pages);
	renderDetailTable();
}

function gotoLibPage(n) {
	const pages = Math.max(1, Math.ceil(getLibShowList().length / PAGE_SIZE));
	libPage = Math.min(Math.max(1, parseInt(n) || 1), pages);
	renderLibTable();
}

function getDetailShowList() {
	const arr = getActiveSubTab().data;
	if (!detailSearchText) return [...arr];
	return arr.filter(row => Object.values(row).some(v => String(v).toLowerCase().includes(detailSearchText)));
}

function getLibShowList() {
	if (!libSearchText) return [...productLib];
	return productLib.filter(row => Object.values(row).some(v => String(v).toLowerCase().includes(libSearchText)));
}

// ===== 本地存储层：优先 localForage(IndexedDB，容量大)，库缺失/失败自动回退 localStorage =====
const STORE_KEYS = {
	detail: "detailSubTabsStorage",
	lib: "productLibStorage",
	syn: "synonymGroups",
	wrong: "wrongPool",
	out: "outboundSubTabsStorage"
};
const DEFAULT_SYN = [
	["1920*1080", "1080p", "1k", "fhd", "1920×1080"],
	["2560*1440", "1440p", "2k", "qhd", "2560×1440"],
	["3840*2160", "2160p", "4k", "uhd", "3840×2160"],
	["210hz", "210"],
	["144hz", "144"],
	["60hz", "60"],
	["0.5ms", "0.5"],
	["1ms", "1"]
];
let _db = null;
if (typeof localforage !== "undefined") {
	try {
		_db = localforage.createInstance({
			name: "ProductQuizDB",
			storeName: "main"
		});
	} catch (e) {
		_db = null;
	}
}
// 异步读取：先查 IndexedDB，取不到再回退旧 localStorage 缓存（一次性迁移来源）
async function kvGet(key, fallback) {
	if (_db) {
		try {
			const v = await _db.getItem(key);
			if (v !== null && v !== undefined) return v;
		} catch (e) {
			console.warn("读取本地存储失败，回退缓存", e);
		}
	}
	const raw = localStorage.getItem(key);
	if (raw === null) return fallback;
	try {
		return JSON.parse(raw);
	} catch (e) {
		return fallback;
	}
}
// 后台写入：IndexedDB 不可用时回退 localStorage
function kvSet(key, value) {
	if (_db) {
		_db.setItem(key, value).catch(e => console.warn("写入本地存储失败", e));
	} else {
		try {
			localStorage.setItem(key, JSON.stringify(value));
		} catch (e) {
			console.warn("localStorage 写入失败", e);
		}
	}
}

//全局变量
let fileInput = null;
let detailFileInput = null;
let importModal = null;
let detailImportModal = null;
let detailKeyColSelect = null;
let detailDoAppendCheck = null;
let detailPreviewBox = null;
let importConfirmModal = null;
let keyColSelect = null;
let dedupeCheck = null;
let previewBox = null;
let noteMask = null;
let noteTextarea = null;
let synMask = null;

let currentNoteRowIdx = null;
let noteTarget = "detail"; // 备注弹窗来源：detail=详情分组 / lib=产品库
let currentViewRowIdx = null;
let viewRowSource = "detail"; // 查看弹窗来源：detail / lib
let viewImgReadOnly = false; // 查看弹窗内图片只读（不显示添加/替换/删除）
let detailEditIdx = null; // 详情编辑弹窗当前记录下标
let tempImportDetailRows = [];
let tempDetailExcelRows = null;
let detailSubTabs = [];
let productLib = [];
let quizList = [];
let wrongPool = [];
let pendingRows = null;
let currentQ = 0;
let timer = null;
let sortLibTbody = null;
let sortDetailTbody = null;
let detailSearchText = "";
let libSearchText = "";

// ===== 产品出库模块（独立存储，不联动产品库/考核）=====
const OUT_FIXED = ["产品名称", "SN码", "出货时间", "出货平台", "售后仓", "备注"];
let outboundSubTabs = [];
let outSearchText = "";
let outSortDir = "desc"; // desc=最新在上，asc=最早在上
let outEditIdx = null; // 正在编辑的记录下标，null=新增
const OUT_PAGE_SIZE = 15; // 出库每页固定条数
let outPage = 1; // 当前出库页码
let outExpandedDates = {}; // 展开的日期组：{日期: true}，默认收拢
let outFocusRow = null; // 搜索高亮定位的记录引用
let outFileInput = null;

// ===== 移动端自适应工具（仅布局判断，不改任何业务逻辑/数据）=====
function isMobile() {
	return window.innerWidth <= 768;
}

// ===== 考核板块：PC 弹窗化；移动端底部导航 + 「我的」页面（纯界面控制，不删改考核数据）=====
function isExamMode() {
	return localStorage.getItem("examMode") === "1";
}

function applyExamMode() {
	// PC 顶部导航不再出现产品库/考核（改为弹窗进入），始终隐藏
	document.querySelectorAll('.tab-prod, .tab-quiz').forEach(el => {
		el.style.display = "none";
	});
	const on = isExamMode();
	// 移动端底部 Tab：考核态显示 产品库/考核/我的；退出态显示 详情/出库/我的
	const showWhenOn = ['prod', 'quiz'];
	const showWhenOff = ['detail', 'out'];
	document.querySelectorAll('.m-tab').forEach(el => {
		const t = el.dataset.tab;
		if (t === 'mine') {
			el.style.display = "";
			return;
		}
		if (showWhenOn.includes(t)) {
			el.style.display = on ? "" : "none";
		} else if (showWhenOff.includes(t)) {
			el.style.display = on ? "none" : "";
		}
	});
	// 「我的」页面按钮：已进入考核显示退出按钮，否则显示进入按钮
	const enterBtn = document.getElementById('mineEnterBtn');
	const exitBtn = document.getElementById('mineExitBtn');
	if (enterBtn) enterBtn.style.display = on ? "none" : "";
	if (exitBtn) exitBtn.style.display = on ? "" : "none";
}

function enterExam() {
	if (isExamMode()) {
		switchTab('prod');
		return;
	}
	if (!confirm("进入考核模式后，底部将切换为【产品库 / 考核 / 我的】，确定进入？")) return;
	localStorage.setItem("examMode", "1");
	applyExamMode();
	switchTab('prod');
}

function exitExam() {
	if (!isExamMode()) {
		switchTab('detail');
		return;
	}
	if (!confirm("退出考核模式后，底部将切回【详情 / 出库 / 我的】，考核数据保留，确定退出？")) return;
	localStorage.setItem("examMode", "0");
	applyExamMode();
	switchTab('detail');
}

// ===== 线性 SVG 图标库（换图标只改这里；配色随按钮文字色）=====
const ICONS = {
	upload: '<path d="M12 3v12M12 3l-4 4M12 3l4 4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
	download: '<path d="M12 3v12M12 15l-4-4M12 15l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
	refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6"/>',
	plus: '<path d="M12 5v14M5 12h14"/>',
	trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
	save: '<path d="M5 3h11l3 3v15H5Z"/><path d="M8 3v6h8M8 14h8v7H8Z"/>',
	edit: '<path d="M4 20h4l10-10-4-4-10 10v4ZM14 6l4 4"/>',
	view: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="3"/>',
	search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/>',
	note: '<path d="M5 4h9l5 5v15H5Z"/><path d="M14 4v6h6M8 14h8M8 18h5"/>',
	folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
	settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3L5.6 18.4"/>',
	clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v5h4"/>',
	book: '<path d="M4 5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 0-2 2Z"/><path d="M6 21a2 2 0 0 1-2-2V5"/>',
	timer: '<circle cx="12" cy="13" r="7"/><path d="M12 10v3h3M9 3h6"/>',
	redo: '<path d="M3 12a9 9 0 1 0 2.6-6.4M3 3v6h6"/>',
	warn: '<path d="M12 3 22 20H2Z"/><path d="M12 9v5M12 17v.5"/>',
	lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
	unlock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7-2"/>',
	close: '<path d="M6 6l12 12M18 6l-12 12"/>',
	menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
	check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',
	db: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
	list: '<path d="M8 6h13M8 12h13M8 18h13M4 6h.5M4 12h.5M4 18h.5"/>',
	box: '<path d="M3 7 12 2l9 5v10L12 22 3 17Z"/><path d="M3 7 12 12l9-5M12 12v10"/>',
	truck: '<rect x="1" y="6" width="14" height="11" rx="2"/><path d="M15 10h4l3 3v4h-7Z"/>',
	user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6"/>',
	file: '<path d="M6 3h8l4 4v14H6Z"/><path d="M14 3v5h5"/>',
	chart: '<path d="M4 20V10M10 20V5M16 20v-7M22 20h-20"/>'
};
// emoji → 图标名
const EMOJI_ICON = {
	"📤": "upload",
	"📥": "download",
	"🔄": "refresh",
	"➕": "plus",
	"🗑": "trash",
	"💾": "save",
	"✏": "edit",
	"👁": "view",
	"🔍": "search",
	"📝": "note",
	"📂": "folder",
	"⚙": "settings",
	"🕒": "clock",
	"📖": "book",
	"⏱": "timer",
	"🔁": "redo",
	"⚠": "warn",
	"🔒": "lock",
	"🔓": "unlock",
	"✕": "close",
	"☰": "menu",
	"✅": "check",
	"📆": "clock",
	"📊": "chart",
	"📋": "file",
	"📦": "box",
	"🚚": "truck",
	"👤": "user",
	"📁": "folder"
};

function svgIcon(name, size) {
	const p = ICONS[name];
	if (!p) return "";
	return `<svg class="ico-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="width:${size}px;height:${size}px">${p}</svg>`;
}
// 把界面里的 emoji 全部换成线性 SVG
function swapEmojiIcons() {
	const emojiRe =
		/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{23E9}-\u{23FA}\u{25A0}-\u{25FF}\u{FE0F}]/u;
	// 只处理按钮、导航图标、标题
	const targets = document.querySelectorAll(
		"button, .m-tab-icon, .ch-txt h3, .prod-left h3, .prod-left h4, .quiz-setting-panel h3, .nav-panel h4, .quiz-panel h3"
		);
	targets.forEach(el => {
		let txt = el.textContent;
		if (!emojiRe.test(txt)) return;
		// 去掉 emoji 与多余空格，前面插图标
		let iconName = null;
		txt.replace(emojiRe, m => {
			if (!iconName) iconName = EMOJI_ICON[m] || null;
			return "";
		});
		const clean = txt.replace(emojiRe, "").replace(/\uFE0F/g, "").replace(/^\s+|\s+$/g, "");
		if (el.classList.contains("m-tab-icon")) {
			const name = iconName || "file";
			el.innerHTML = svgIcon(name, 19);
			return;
		}
		if (!iconName) return;
		el.innerHTML = `<span class="ico-wrap">${svgIcon(iconName, 15)}</span>${escapeHtml(clean)}`;
	});
}
// 应用 THEME 图标后再做一次 emoji→SVG 替换
function refreshIcons() {
	applyThemeIcons();
	swapEmojiIcons();
}

// ===== 应用 THEME 里的图标（改 THEME.icon 即可全局换图标）=====
function applyThemeIcons() {
	document.querySelectorAll('.m-tab').forEach(t => {
		const ic = THEME.icon[t.dataset.tab];
		const span = t.querySelector('.m-tab-icon');
		if (ic && span) span.textContent = ic;
	});
	const h3 = document.querySelector('.mine-card h3');
	if (h3) h3.textContent = (THEME.icon.mineTitle ? THEME.icon.mineTitle + " " : "") + "个人中心";
	// 我的页面头像：支持 emoji 或图片地址
	const av = document.getElementById('mineAvatar');
	if (av) {
		const v = THEME.icon.mineAvatar;
		if (isImgSrc(v)) {
			av.innerHTML = `<img src="${v}" alt="头像">`;
			av.classList.add('is-img');
		} else if (v) {
			av.textContent = v;
			av.classList.remove('is-img');
		}
	}
	const eb = document.getElementById('mineEnterBtn');
	if (eb && THEME.icon.enterExam) eb.textContent = THEME.icon.enterExam + " 进入考核";
	const xb = document.getElementById('mineExitBtn');
	if (xb && THEME.icon.exitExam) xb.textContent = THEME.icon.exitExam + " 退出考核";
}

// ===== PC 考核弹窗（单窗双标签）=====
let _examPrevTab = "detail";

function openExamModal(sub) {
	const active = document.querySelector('.panel.active');
	if (active) _examPrevTab = active.id.replace("panel-", "") || "detail";
	document.getElementById('examModal').classList.add('show');
	document.getElementById('examHead').classList.add('show');
	document.getElementById('panel-prod').classList.add('in-exam');
	document.getElementById('panel-quiz').classList.add('in-exam');
	switchExamSub(sub || 'prod');
}

function closeExamModal() {
	document.getElementById('examModal').classList.remove('show');
	document.getElementById('examHead').classList.remove('show');
	document.getElementById('panel-prod').classList.remove('in-exam');
	document.getElementById('panel-quiz').classList.remove('in-exam');
	switchTab(_examPrevTab || 'detail');
}

function switchExamSub(sub) {
	const onProd = sub === 'prod';
	document.getElementById('panel-prod').classList.toggle('active', onProd);
	document.getElementById('panel-quiz').classList.toggle('active', !onProd);
	document.getElementById('examTabProd').classList.toggle('active', onProd);
	document.getElementById('examTabQuiz').classList.toggle('active', !onProd);
	if (onProd) renderLibTable();
}

function onExamEntry() {
	if (isMobile()) {
		enterExam();
	} else {
		openExamModal('prod');
	}
}

// ===== PC端左侧抽屉工具栏 =====
function openDrawer(btn) {
	const panel = btn.closest('.panel');
	const left = panel ? panel.querySelector('.prod-left') : document.querySelector('.prod-left');
	if (left) left.classList.add('drawer-open');
	const mask = document.querySelector('.drawer-mask');
	if (mask) mask.classList.add('show');
}

function closeDrawer() {
	document.querySelectorAll('.prod-left').forEach(l => {
		if (!l.classList.contains('drawer-open')) return;
		l.classList.remove('drawer-open');
		l.classList.add('closing');
		setTimeout(() => l.classList.remove('closing'), 280);
	});
	const mask = document.querySelector('.drawer-mask');
	if (mask) mask.classList.remove('show');
}
window.openDrawer = openDrawer;
window.closeDrawer = closeDrawer;

function refreshLayout() {
	// 断点切换（F12 切设备/旋转屏幕）重渲染期间先隐藏内容，避免上一态结构套新样式造成错位闪现
	const boxes = [document.getElementById("detailTableBox"), document.getElementById("libTableBox"), document
		.getElementById("outTableBox")
	].filter(Boolean);
	boxes.forEach(b => {
		b.style.visibility = "hidden";
	});
	if (typeof renderDetailTable === "function") renderDetailTable();
	if (typeof renderLibTable === "function") renderLibTable();
	if (typeof renderOutTable === "function") renderOutTable();
	const restore = () => {
		boxes.forEach(b => {
			b.style.visibility = "";
		});
	};
	requestAnimationFrame(restore);
	setTimeout(restore, 80); // 兜底，防止 rAF 未触发导致内容被隐藏
}
let _resizeTimer = null;
window.addEventListener("resize", function() {
	clearTimeout(_resizeTimer);
	_resizeTimer = setTimeout(refreshLayout, 150);
});
// DevTools切换设备/旋转屏幕时，媒体查询变化稳定触发，补充resize可能不触发的情况
if (window.matchMedia) {
	window.matchMedia("(max-width:768px)").addEventListener("change", refreshLayout);
}

//挂载到window，供onclick调用
window.switchTab = switchTab;
window.gotoDetailPage = gotoDetailPage;
window.gotoLibPage = gotoLibPage;
window.enterExam = enterExam;
window.exitExam = exitExam;
window.onExamEntry = onExamEntry;
window.openExamModal = openExamModal;
window.closeExamModal = closeExamModal;
window.switchExamSub = switchExamSub;
window.closeNoteMask = closeNoteMask;
window.openNoteMask = openNoteMask;
window.openDetailView = openDetailView;
window.closeDetailView = closeDetailView;
window.openDetailEdit = openDetailEdit;
window.closeDetailFormModal = closeDetailFormModal;
window.saveDetailForm = saveDetailForm;
window.saveNote = saveNote;
window.closeImportConfirmModal = closeImportConfirmModal;
window.closeDetailImportModal = closeDetailImportModal;
window.renderSubSelect = renderSubSelect;
window.onSubSelectChange = onSubSelectChange;
window.addNewSubTab = addNewSubTab;
window.renameCurrentSubTab = renameCurrentSubTab;
window.deleteCurrentSubTab = deleteCurrentSubTab;
window.downloadDetailGroupTemplate = downloadDetailGroupTemplate;
window.openSynModal = openSynModal;
window.closeSynModal = closeSynModal;
window.renderSynList = renderSynList;
window.addSynLine = addSynLine;
window.delSyn = delSyn;
window.saveSynGroups = saveSynGroups;
window.onDetailSearch = onDetailSearch;
window.clearDetailSearch = clearDetailSearch;
window.onLibSearch = onLibSearch;
window.clearLibSearch = clearLibSearch;
window.readDetailExcel = readDetailExcel;
window.renderDetailImportPreview = renderDetailImportPreview;
window.confirmDetailImport = confirmDetailImport;
window.closeModal = closeModal;
window.readCustomExcel = readCustomExcel;
window.renderPreview = renderPreview;
window.confirmImport = confirmImport;
window.downloadTemplate = downloadTemplate;
window.exportAll = exportAll;
window.clearAllLib = clearAllLib;
window.addDetailEmptyRow = addDetailEmptyRow;
window.renderDetailTable = renderDetailTable;
window.detailCellChange = detailCellChange;
window.delDetailRow = delDetailRow;
window.renderLibTable = renderLibTable;
window.openLibNoteMask = openLibNoteMask;
window.libCellChange = libCellChange;
window.delLibRow = delLibRow;
window.singleImportToLib = singleImportToLib;
window.batchImportDetailToLib = batchImportDetailToLib;
window.doImportFromDetail = doImportFromDetail;
window.startQuiz = startQuiz;
window.markQuestion = markQuestion;
window.startWrongQuiz = startWrongQuiz;
window.resetQuiz = resetQuiz;
window.saveCurrentAns = saveCurrentAns;
window.prev = prev;
window.next = next;
window.submitAll = submitAll;
window.toggleWrong = toggleWrong;
window.backQuiz = backQuiz;
window.exportResult = exportResult;
window.exportWrong = exportWrong;
window.backupAllData = backupAllData;
window.restoreAllData = restoreAllData;
window.pickRestoreFile = pickRestoreFile;
// 产品出库模块
window.onOutSelectChange = onOutSelectChange;
window.toggleOutLock = toggleOutLock;
window.addNewOutGroup = addNewOutGroup;
window.renameOutGroup = renameOutGroup;
window.deleteOutGroup = deleteOutGroup;
window.readOutExcel = readOutExcel;
window.exportOutTemplate = exportOutTemplate;
window.exportOutGroupJson = exportOutGroupJson;
window.exportOutByDate = exportOutByDate;
window.openOutForm = openOutForm;
window.addOutField = addOutField;
window.renderOutTable = renderOutTable;
window.onOutSearch = onOutSearch;
window.clearOutSearch = clearOutSearch;
window.toggleOutSort = toggleOutSort;
window.closeOutFormModal = closeOutFormModal;
window.saveOutForm = saveOutForm;
window.delOutRow = delOutRow;
window.openOutFieldManager = openOutFieldManager;
window.closeOutFieldManager = closeOutFieldManager;
window.renderOutFieldList = renderOutFieldList;
window.moveOutField = moveOutField;
window.removeOutField = removeOutField;
window.openOutView = openOutView;
window.closeOutView = closeOutView;
window.changeOutPage = changeOutPage;
window.toggleOutDateGroup = toggleOutDateGroup;

//DOM全部加载完毕再执行
document.addEventListener('DOMContentLoaded', async function() {
	fileInput = document.getElementById('fileInput');
	detailFileInput = document.getElementById('detailFileInput');
	importModal = document.getElementById('importModal');
	detailImportModal = document.getElementById('detailImportModal');
	detailKeyColSelect = document.getElementById('detailKeyCol');
	detailDoAppendCheck = document.getElementById('detailDoAppend');
	detailPreviewBox = document.getElementById('detailPreviewBox');
	importConfirmModal = document.getElementById('importConfirmModal');
	keyColSelect = document.getElementById('keyCol');
	dedupeCheck = document.getElementById('doDedupe');
	previewBox = document.getElementById('previewBox');
	noteMask = document.getElementById('noteMask');
	noteTextarea = document.getElementById('noteTextarea');
	synMask = document.getElementById('synMask');
	outFileInput = document.getElementById('outFileInput');

	if (noteMask) {
		noteMask.addEventListener('click', function() {
			closeNoteMask();
		});
	}
	const detailViewMask = document.getElementById('detailViewMask');
	if (detailViewMask) {
		detailViewMask.addEventListener('click', function(e) {
			if (e.target !== detailViewMask) return;
			if (!isMobile()) return; // PC 端点空白不关闭，仅移动端生效
			closeDetailView();
		});
	}

	// ===== 本地存储读取（异步：优先 IndexedDB，旧 localStorage 自动迁移）=====
	await bootstrapData();

	renderSubSelect();
	renderDetailTable();
	renderOutSelect();
	renderOutTable();
	applyThemeIcons();
	swapEmojiIcons();
	applyExamMode();
	initImgZoom();
	initMaskTapClose();
	// 初始化渲染完成，解除手机端首帧隐藏，一次性显示（PC不受影响）
	document.body.classList.add('app-ready');
});

/* 移动端：仅「查看」类弹窗支持点击遮罩空白处关闭（编辑/表单仍用取消按钮，避免误触丢数据） */
function initMaskTapClose() {
	const pairs = [
		["outViewMask", "closeOutView"]
	];
	pairs.forEach(function(pair) {
		const mask = document.getElementById(pair[0]);
		if (!mask) return;
		mask.addEventListener("click", function(e) {
			if (e.target !== mask) return;
			if (!isMobile()) return;
			const fn = window[pair[1]];
			if (typeof fn === "function") fn();
		});
	});
}

function switchTab(type) {
	if ((type === "prod" || type === "quiz") && !isExamMode()) {
		alert("考核板块未开启，请先在「我的」页面进入考核。");
		return;
	}
	document.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
	document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
	if (type === 'detail') {
		document.querySelector('.tab-detail').classList.add('active');
		document.getElementById('panel-detail').classList.add('active');
		renderSubSelect();
		renderDetailTable();
	} else if (type === 'prod') {
		document.querySelector('.tab-prod').classList.add('active');
		document.getElementById('panel-prod').classList.add('active');
		renderLibTable();
	} else if (type === 'out') {
		document.querySelector('.tab-out').classList.add('active');
		document.getElementById('panel-out').classList.add('active');
		renderOutSelect();
		renderOutTable();
	} else if (type === 'quiz') {
		document.querySelector('.tab-quiz').classList.add('active');
		document.getElementById('panel-quiz').classList.add('active');
	} else if (type === 'mine') {
		document.getElementById('panel-mine').classList.add('active');
	}
	// 同步移动端底部Tab高亮
	document.querySelectorAll('.m-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === type));
	closeDrawer();
}

function closeNoteMask() {
	if (!noteMask) return;
	noteMask.style.display = "none";
	currentNoteRowIdx = null;
}

function escapeHtml(s) {
	return String(s ?? "").replace(/[&<>"']/g, c => ({
		"&": "&amp;",
		"<": "&lt;",
		">": "&gt;",
		'"': "&quot;",
		"'": "&#39;"
	} [c]));
}

function openDetailEdit(idx) {
	const tab = getActiveSubTab();
	const row = tab.data[idx];
	if (!row) return;
	detailEditIdx = idx;
	currentViewRowIdx = idx;
	viewRowSource = "detail";
	viewImgReadOnly = false;
	const box = document.getElementById("dfFields");
	const keys = Object.keys(row).filter(k => k !== "imgs");
	box.innerHTML = keys.map(k => {
		const val = escapeHtml(row[k] ?? "");
		const isNote = (k === "备注");
		const ctrl = isNote ?
			`<textarea data-key="${escapeHtml(k)}" rows="2">${val}</textarea>` :
			`<input type="text" data-key="${escapeHtml(k)}" value="${val}">`;
		return `<div class="out-form-grid"><label>${escapeHtml(k)}</label>${ctrl}</div>`;
	}).join("");
	renderViewImgs();
	document.getElementById("detailFormModal").style.display = "flex";
}

function closeDetailFormModal() {
	document.getElementById("detailFormModal").style.display = "none";
	detailEditIdx = null;
}

function saveDetailForm() {
	const tab = getActiveSubTab();
	if (detailEditIdx === null || !tab.data[detailEditIdx]) {
		closeDetailFormModal();
		return;
	}
	const row = tab.data[detailEditIdx];
	document.querySelectorAll("#dfFields [data-key]").forEach(el => {
		row[el.dataset.key] = el.value.trim();
	});
	saveSubTabsStorage();
	closeDetailFormModal();
	renderDetailTable();
}

function openDetailView(idx) {
	const tab = getActiveSubTab();
	const row = tab.data[idx];
	if (!row) return;
	currentViewRowIdx = idx;
	viewRowSource = "detail";
	const box = document.getElementById("detailViewBox");
	const rows = Object.keys(row).filter(k => k !== "imgs").map(k => {
		const v = String(row[k] ?? "").trim();
		return `<div class="dv-row${k==="备注"?" dv-row-note":""}"><span class="dv-key">${escapeHtml(k)}</span><span class="dv-val">${escapeHtml(v)||"(空)"}</span></div>`;
	}).join("");
	box.innerHTML = rows;
	viewImgReadOnly = true;
	renderViewImgs();
	document.getElementById("detailViewMask").style.display = "flex";
}
let currentPreviewIdx = null;
let imgReplaceIdx = null;
let imgMode = 'add';

function renderViewImgs() {
	const tab = getActiveSubTab();
	const row = tab.data[currentViewRowIdx];
	if (!row) return;
	if (!Array.isArray(row.imgs)) row.imgs = [];
	const locked = tab.locked === true;
	const title = '<div class="imgs-title">图片附件（' + row.imgs.length + '）</div>';
	let list = '<div class="imgs-list">';
	row.imgs.forEach((src, i) => {
		list += `<div class="img-thumb"><img src="${src}" onclick="previewImg(${i})" alt="附件图"></div>`;
	});
	if (!row.imgs.length) list += '<div class="imgs-empty">暂无图片</div>';
	list += '</div>';

	// 编辑弹窗：完整管理（缩略图 + 添加按钮）
	const editBox = document.getElementById("dfImgsBox");
	if (editBox) {
		const btn = locked ?
			`<button class="btn-primary btn-disabled" disabled>📷 添加图片</button>` :
			`<button class="btn-primary" onclick="triggerAddImg()">📷 添加图片</button>`;
		editBox.innerHTML = title + list + btn;
	}
	// 查看弹窗：只读展示，无添加/替换/删除入口
	const viewBox = document.getElementById("viewImgsBox");
	if (viewBox) {
		viewBox.innerHTML = title + list;
	}
}

function compressImage(file) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = ev => {
			const img = new Image();
			img.onload = () => {
				const MAX = 1200;
				let w = img.width,
					h = img.height;
				if (Math.max(w, h) > MAX) {
					const r = MAX / Math.max(w, h);
					w = Math.round(w * r);
					h = Math.round(h * r);
				}
				const cv = document.createElement("canvas");
				cv.width = w;
				cv.height = h;
				cv.getContext("2d").drawImage(img, 0, 0, w, h);
				resolve(cv.toDataURL("image/jpeg", 0.82));
			};
			img.onerror = reject;
			img.src = ev.target.result;
		};
		reader.onerror = reject;
		reader.readAsDataURL(file);
	});
}

function triggerAddImg() {
	if (isActiveLocked()) {
		alert("🔒 当前分组已锁定，禁止上传图片。");
		return;
	}
	imgMode = 'add';
	imgReplaceIdx = null;
	const inp = document.getElementById('viewImgInput');
	inp.value = "";
	inp.click();
}

function onViewImgChange(e) {
	if (isActiveLocked()) {
		alert("🔒 当前分组已锁定，禁止修改图片。");
		e.target.value = "";
		return;
	}
	const files = [...(e.target.files || [])];
	if (!files.length) return;
	const tab = getActiveSubTab();
	const row = tab.data[currentViewRowIdx];
	if (!row) return;
	if (!Array.isArray(row.imgs)) row.imgs = [];
	(async () => {
		const compressed = [];
		for (const f of files) {
			try {
				compressed.push(await compressImage(f));
			} catch (err) {
				alert("图片读取失败：" + f.name);
			}
		}
		if (!compressed.length) {
			e.target.value = "";
			return;
		}
		if (imgMode === 'replace' && imgReplaceIdx !== null && row.imgs[imgReplaceIdx] !== undefined) {
			row.imgs.splice(imgReplaceIdx, 1, ...compressed);
		} else {
			row.imgs.push(...compressed);
		}
		saveSubTabsStorage();
		renderViewImgs();
		// 替换后若大图预览开着，刷新预览
		if (currentPreviewIdx !== null && document.getElementById('imgPreviewMask').style.display === 'flex') {
			const ni = imgMode === 'replace' ? imgReplaceIdx : row.imgs.length - 1;
			if (row.imgs[ni]) {
				document.getElementById('imgPreviewImg').src = row.imgs[ni];
				currentPreviewIdx = ni;
			}
		}
		e.target.value = "";
	})();
}

function removeViewImg(i) {
	if (isActiveLocked()) {
		alert("🔒 当前分组已锁定，禁止删除图片。");
		return;
	}
	const tab = getActiveSubTab();
	const row = tab.data[currentViewRowIdx];
	if (!row || !row.imgs) return;
	row.imgs.splice(i, 1);
	saveSubTabsStorage();
	renderViewImgs();
}

function previewImg(i) {
	const tab = getActiveSubTab();
	const row = tab.data[currentViewRowIdx];
	if (!row || !row.imgs || !row.imgs[i]) return;
	currentPreviewIdx = i;
	document.getElementById("imgPreviewImg").src = row.imgs[i];
	const locked = tab.locked === true || viewImgReadOnly;
	const rep = document.getElementById('replaceImgBtn'),
		del = document.getElementById('delPreviewImgBtn');
	if (rep) {
		rep.disabled = locked;
		rep.classList.toggle('btn-disabled', locked);
	}
	if (del) {
		del.disabled = locked;
		del.classList.toggle('btn-disabled', locked);
	}
	resetImgZoom();
	document.getElementById("imgPreviewMask").style.display = "flex";
}

function replacePreviewImg() {
	if (isActiveLocked()) {
		alert("🔒 当前分组已锁定，禁止替换图片。");
		return;
	}
	if (currentPreviewIdx === null) return;
	imgMode = 'replace';
	imgReplaceIdx = currentPreviewIdx;
	const inp = document.getElementById('viewImgInput');
	inp.value = "";
	inp.click();
}

function removePreviewImg() {
	if (isActiveLocked()) {
		alert("🔒 当前分组已锁定，禁止删除图片。");
		return;
	}
	if (currentPreviewIdx === null) return;
	removeViewImg(currentPreviewIdx);
	closeImgPreview();
}

function closeImgPreview() {
	document.getElementById("imgPreviewMask").style.display = "none";
	currentPreviewIdx = null;
	resetImgZoom();
}

function closeDetailView() {
	const m = document.getElementById("detailViewMask");
	if (m) m.style.display = "none";
}

/* ===== 产品参数分享卡（Canvas 生成 PNG，可保存/分享） ===== */
const CARD_W = 1080,
	CARD_H = 1440;
const CARD_FONT = "'PingFang SC','Microsoft YaHei',system-ui,-apple-system,sans-serif";
let cardCanvas = null;

function cardWrap(ctx, text, maxWidth, maxLines) {
	const out = [];
	let line = "";
	for (const ch of String(text || "")) {
		if (ch === "\n") {
			out.push(line);
			line = "";
			if (out.length >= maxLines) return out;
			continue;
		}
		if (ctx.measureText(line + ch).width > maxWidth && line) {
			out.push(line);
			line = ch;
			if (out.length >= maxLines) return out;
		} else {
			line += ch;
		}
	}
	if (line) out.push(line);
	return out.slice(0, maxLines);
}

function makeShareCard() {
	const tab = getActiveSubTab();
	const row = (tab && tab.data) ? tab.data[currentViewRowIdx] : null;
	if (!row) return alert("没有可用的记录");

	const titleKey = pickTitleKey(row);
	const priceKey = Object.keys(row).find(k => /价格|售价|报价/.test(k) && k !== "imgs");
	const title = String(row[titleKey] || "未命名型号").trim();

	const sellKeys = ["屏幕类型", "屏幕尺寸", "刷新率"].filter(k => row[k] !== undefined && String(row[k]).trim());
	const sell = sellKeys.map(k => String(row[k]).trim()).join("  ·  ");

	const skip = [titleKey, priceKey, "备注", "imgs"].filter(Boolean);
	const paramKeys = Object.keys(row)
		.filter(k => !skip.includes(k) && String(row[k] == null ? "" : row[k]).trim())
		.slice(0, 6);

	const price = priceKey ? String(row[priceKey]).trim() : "";
	const note = String(row["备注"] || "").trim();

	const c = document.createElement("canvas");
	c.width = CARD_W;
	c.height = CARD_H;
	const ctx = c.getContext("2d");

	// 背景
	ctx.fillStyle = "#ffffff";
	ctx.fillRect(0, 0, CARD_W, CARD_H);

	// 顶部渐变区
	const g = ctx.createLinearGradient(0, 0, CARD_W, 320);
	g.addColorStop(0, "#1d4ed8");
	g.addColorStop(1, "#3b82f6");
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, CARD_W, 320);

	// 品牌小字
	ctx.fillStyle = "rgba(255,255,255,0.78)";
	ctx.font = "500 26px " + CARD_FONT;
	ctx.fillText("产品参数", 72, 96);

	// 型号（自动缩字号）
	let size = 62;
	ctx.font = "700 " + size + "px " + CARD_FONT;
	while (ctx.measureText(title).width > 920 && size > 34) {
		size -= 2;
		ctx.font = "700 " + size + "px " + CARD_FONT;
	}
	ctx.fillStyle = "#ffffff";
	ctx.fillText(title, 72, 182 + (size > 50 ? 4 : 0));

	// 卖点行
	if (sell) {
		ctx.fillStyle = "rgba(255,255,255,0.9)";
		ctx.font = "400 30px " + CARD_FONT;
		ctx.fillText(sell, 72, 258);
	}

	// 参数区标题
	ctx.fillStyle = "#94a3b8";
	ctx.font = "500 26px " + CARD_FONT;
	ctx.fillText("核心参数", 72, 396);

	let y = 452;
	const rowH = 92;
	paramKeys.forEach((k, i) => {
		ctx.fillStyle = "#64748b";
		ctx.font = "400 32px " + CARD_FONT;
		ctx.fillText(String(k), 72, y + 34);

		let vSize = 32;
		const valText = String(row[k] == null ? "" : row[k]).trim();
		ctx.font = "600 " + vSize + "px " + CARD_FONT;
		const valMax = 560;
		while (ctx.measureText(valText).width > valMax && vSize > 22) {
			vSize -= 2;
			ctx.font = "600 " + vSize + "px " + CARD_FONT;
		}
		ctx.fillStyle = "#1e293b";
		ctx.fillText(cardWrap(ctx, valText, valMax, 1)[0] || "", 396, y + 34);

		if (i < paramKeys.length - 1) {
			ctx.strokeStyle = "#eef2f7";
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(72, y + rowH - 18);
			ctx.lineTo(CARD_W - 72, y + rowH - 18);
			ctx.stroke();
		}
		y += rowH;
	});

	// 价格块
	if (price) {
		const py = Math.min(y + 24, 1040);
		ctx.fillStyle = "#eff6ff";
		roundRect(ctx, 72, py, CARD_W - 144, 140, 18);
		ctx.fill();
		ctx.fillStyle = "#64748b";
		ctx.font = "400 28px " + CARD_FONT;
		ctx.fillText("参考价", 112, py + 88);
		ctx.fillStyle = "#1d4ed8";
		ctx.font = "700 54px " + CARD_FONT;
		const money = "¥ " + price;
		ctx.textAlign = "right";
		ctx.fillText(money, CARD_W - 112, py + 92);
		ctx.textAlign = "left";
		y = py + 140 + 40;
	} else {
		y += 20;
	}

	// 备注
	if (note) {
		ctx.fillStyle = "#94a3b8";
		ctx.font = "500 24px " + CARD_FONT;
		ctx.fillText("备注", 72, y + 22);
		ctx.fillStyle = "#475569";
		ctx.font = "400 26px " + CARD_FONT;
		let ny = y + 66;
		cardWrap(ctx, note, CARD_W - 144, 3).forEach(line => {
			if (ny > CARD_H - 120) return;
			ctx.fillText(line, 72, ny);
			ny += 42;
		});
	}

	// 底部
	ctx.strokeStyle = "#eef2f7";
	ctx.beginPath();
	ctx.moveTo(72, CARD_H - 96);
	ctx.lineTo(CARD_W - 72, CARD_H - 96);
	ctx.stroke();

	const d = new Date();
	const ds = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2,
		"0");
	ctx.fillStyle = "#94a3b8";
	ctx.font = "400 24px " + CARD_FONT;
	ctx.fillText(ds, 72, CARD_H - 52);
	ctx.textAlign = "right";
	ctx.fillText("产品参数卡", CARD_W - 72, CARD_H - 52);
	ctx.textAlign = "left";

	cardCanvas = c;
	const url = c.toDataURL("image/png");
	const img = document.getElementById("shareCardImg");
	img.src = url;
	img.dataset.fileName = (title.replace(/[\\/:*?"<>|]/g, "_") || "产品参数") + "_参数卡";
	document.getElementById("shareCardMask").style.display = "flex";
}

function roundRect(ctx, x, y, w, h, r) {
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.arcTo(x + w, y, x + w, y + h, r);
	ctx.arcTo(x + w, y + h, x, y + h, r);
	ctx.arcTo(x, y + h, x, y, r);
	ctx.arcTo(x, y, x + w, y, r);
	ctx.closePath();
}

function closeShareCard() {
	const m = document.getElementById("shareCardMask");
	if (m) m.style.display = "none";
	const img = document.getElementById("shareCardImg");
	if (img) img.removeAttribute("src");
	cardCanvas = null;
}

async function shareCardAction() {
	if (!cardCanvas) return alert("请先生成卡片");
	const img = document.getElementById("shareCardImg");
	const name = (img && img.dataset.fileName) || "产品参数卡";
	const blob = await new Promise(res => cardCanvas.toBlob(res, "image/png"));
	if (!blob) return alert("生成图片失败");
	try {
		const file = new File([blob], name + ".png", {
			type: "image/png"
		});
		if (navigator.canShare && navigator.canShare({
				files: [file]
			})) {
			await navigator.share({
				files: [file],
				title: name,
				text: name
			});
			return;
		}
	} catch (err) {
		// 用户取消分享也走下载兜底
	}
	const a = document.createElement("a");
	a.href = URL.createObjectURL(blob);
	a.download = name + ".png";
	document.body.appendChild(a);
	a.click();
	setTimeout(() => {
		URL.revokeObjectURL(a.href);
		a.remove();
	}, 2000);
}

function openNoteMask(idx) {
	const tab = getActiveSubTab();
	if (!tab.data[idx]) return;
	noteTarget = "detail";
	currentNoteRowIdx = idx;
	noteTextarea.value = tab.data[idx]["备注"] ?? "";
	noteTextarea.readOnly = tab.locked === true;
	noteMask.style.display = "flex";
}

function saveNote() {
	if (currentNoteRowIdx === null) return;
	if (noteTarget === "lib") {
		if (!productLib[currentNoteRowIdx]) return;
		productLib[currentNoteRowIdx]["备注"] = noteTextarea.value;
		saveLibData();
		renderLibTable();
		closeNoteMask();
		return;
	}
	if (isActiveLocked()) {
		alert("🔒 当前分组已锁定，禁止修改备注。");
		return;
	}
	const tab = getActiveSubTab();
	if (!tab.data[currentNoteRowIdx]) return;
	tab.data[currentNoteRowIdx]["备注"] = noteTextarea.value;
	saveSubTabsStorage();
	renderDetailTable();
	closeNoteMask();
}

function closeImportConfirmModal() {
	if (importConfirmModal) importConfirmModal.style.display = "none";
	tempImportDetailRows = [];
}

function closeDetailImportModal() {
	if (detailImportModal) detailImportModal.style.display = "none";
	tempDetailExcelRows = null;
}

// 初始化：从本地存储异步载入全部数据，旧 localStorage 数据自动迁入 IndexedDB
async function bootstrapData() {
	// 详情分组（兼容旧键 productDetailStorage 一次性迁移）
	const oldDetail = localStorage.getItem("productDetailStorage");
	let detail = await kvGet(STORE_KEYS.detail, null);
	if (!Array.isArray(detail) || !detail.length) {
		let migrated = null;
		if (oldDetail) {
			try {
				migrated = JSON.parse(oldDetail);
			} catch (e) {}
		}
		detail = (Array.isArray(migrated) && migrated.length) ?
			[{
				id: "sub_1",
				name: "旧数据迁移",
				data: migrated
			}] :
			[{
				id: "sub_1",
				name: "分组1",
				data: []
			}];
	}
	detailSubTabs = detail;
	detailSubTabs.forEach(tab => {
		if (!Array.isArray(tab.data)) tab.data = [];
		if (tab.locked === undefined) tab.locked = false;
		tab.data.forEach(row => {
			if (row["备注"] === undefined) row["备注"] = "";
			if (!Array.isArray(row.imgs)) row.imgs = [];
		});
	});
	kvSet(STORE_KEYS.detail, detailSubTabs);
	localStorage.removeItem("productDetailStorage");
	document.getElementById("activeSubTabId").value = detailSubTabs[0].id;

	// 出库分组
	let out = await kvGet(STORE_KEYS.out, null);
	if (!Array.isArray(out) || !out.length) {
		out = [{
			id: "out_1",
			name: "出库分组1",
			locked: false,
			fields: [],
			data: []
		}];
	}
	outboundSubTabs = out;
	outboundSubTabs.forEach(tab => {
		if (!Array.isArray(tab.data)) tab.data = [];
		if (!Array.isArray(tab.fields)) tab.fields = [];
		if (tab.locked === undefined) tab.locked = false;
		tab.data.forEach(row => {
			OUT_FIXED.forEach(k => {
				if (row[k] === undefined) row[k] = "";
			});
			if (row["出货时间"]) row["出货时间"] = outNormalizeDate(row["出货时间"]) || row["出货时间"];
		});
	});
	kvSet(STORE_KEYS.out, outboundSubTabs);
	document.getElementById("activeOutTabId").value = outboundSubTabs[0].id;

	// 产品库 / 错题库
	productLib = await kvGet(STORE_KEYS.lib, []);
	if (!Array.isArray(productLib)) productLib = [];
	productLib.forEach(item => {
		if (item && item["备注"] === undefined) item["备注"] = "";
	});
	kvSet(STORE_KEYS.lib, productLib);

	wrongPool = await kvGet(STORE_KEYS.wrong, []);
	if (!Array.isArray(wrongPool)) wrongPool = [];
	kvSet(STORE_KEYS.wrong, wrongPool);

	// 同义别名组
	synonymGroups = await kvGet(STORE_KEYS.syn, null);
	if (!Array.isArray(synonymGroups) || !synonymGroups.length) {
		synonymGroups = DEFAULT_SYN.map(g => [...g]);
	}
	kvSet(STORE_KEYS.syn, synonymGroups);
}

function getActiveSubTab() {
	const aid = document.getElementById("activeSubTabId").value;
	for (let i = 0; i < detailSubTabs.length; i++) {
		if (detailSubTabs[i].id === aid) return detailSubTabs[i];
	}
	return detailSubTabs[0];
}

function saveSubTabsStorage() {
	kvSet(STORE_KEYS.detail, detailSubTabs);
}

function renderSubSelect() {
	const sel = document.getElementById("subTabSelect");
	const activeId = document.getElementById("activeSubTabId").value;
	sel.innerHTML = "";
	detailSubTabs.forEach(tab => {
		const opt = document.createElement("option");
		opt.value = tab.id;
		opt.textContent = (tab.locked ? "🔒 " : "") + tab.name;
		if (tab.id === activeId) opt.selected = true;
		sel.appendChild(opt);
	});
	refreshLockBtn();
}

function isActiveLocked() {
	const tab = getActiveSubTab();
	return !!(tab && tab.locked);
}

function refreshLockBtn() {
	const btn = document.getElementById("lockGroupBtn");
	if (!btn) return;
	const locked = isActiveLocked();
	btn.innerHTML = locked ? "🔒 已锁定" : "🔓 未锁定";
	btn.classList.toggle("is-locked", locked);
	refreshLockButtons(locked);
}

function refreshLockButtons(locked) {
	locked = !!locked;
	document.querySelectorAll('#panel-detail button').forEach(b => {
		const oc = b.getAttribute('onclick') || "";
		const editOn = /renameCurrentSubTab|deleteCurrentSubTab|addDetailEmptyRow|readDetailExcel/.test(oc);
		if (editOn) {
			b.disabled = locked;
			b.classList.toggle('btn-disabled', locked);
		}
	});
}

function toggleLockSubTab() {
	const tab = getActiveSubTab();
	if (!tab) return;
	if (!tab.locked) {
		if (!confirm("确定锁定分组【" + tab.name + "】？锁定后禁止新增/修改/删除/导入，仅可查看、搜索与导出。")) return;
		tab.locked = true;
	} else {
		if (!confirm("确定解锁分组【" + tab.name + "】？解锁后可编辑。")) return;
		tab.locked = false;
	}
	saveSubTabsStorage();
	renderSubSelect();
	renderDetailTable();
}

function onSubSelectChange() {
	const sel = document.getElementById("subTabSelect");
	document.getElementById("activeSubTabId").value = sel.value;
	clearDetailSearch();
	renderDetailTable();
}
/* ===== 分组表头（方案B）：每个分组各自保存一份 columns ===== */
const HEAD_FIXED_COLS = ["产品型号"];

function getTabColumns(tab) {
	if (!tab) return HEAD_FIXED_COLS.concat(["备注"]);
	if (Array.isArray(tab.columns) && tab.columns.length) {
		const c = tab.columns.filter(x => x && x !== "imgs");
		if (!c.includes("备注")) c.push("备注");
		return c;
	}
	const seen = [];
	(tab.data || []).forEach(r => {
		Object.keys(r || {}).forEach(k => {
			if (k === "imgs") return;
			if (!seen.includes(k)) seen.push(k);
		});
	});
	if (!seen.length) return HEAD_FIXED_COLS.concat(["备注"]);
	if (!seen.includes("备注")) seen.push("备注");
	return seen;
}

function buildTabColumns(list) {
	const out = [];
	[...HEAD_FIXED_COLS, ...(list || [])].forEach(c => {
		const t = String(c == null ? "" : c).trim();
		if (!t || t === "imgs" || t === "序号") return;
		if (!out.includes(t)) out.push(t);
	});
	if (!out.includes("备注")) out.push("备注");
	return out;
}
// 旧数据若主键列叫「型号/SKU/物料」，首次进表头设置时统一改名为「产品型号」（不丢数据）
function normalizePrimaryKey(tab) {
	if (!tab || !tab.data || !tab.data.length) return;
	if (Array.isArray(tab.columns) && tab.columns.includes("产品型号") && (tab.data[0] || {})["产品型号"] !== undefined) return;
	const sample = tab.data[0] || {};
	if (sample["产品型号"] !== undefined) return;
	const alias = ["型号", "SKU", "sku", "物料编码", "物料"].find(a => sample[a] !== undefined);
	if (!alias) return;
	tab.data.forEach(r => {
		if (r[alias] !== undefined) {
			r["产品型号"] = r[alias];
			delete r[alias];
		}
	});
	if (Array.isArray(tab.columns)) tab.columns = tab.columns.map(c => c === alias ? "产品型号" : c);
}

let headDraftCols = [];
let headModalTabId = null;

function openHeadModal(tabId) {
	const tabs = (typeof detailSubTabs !== 'undefined' && detailSubTabs) ? detailSubTabs : [];
	let tab = tabs.find(t => t.id === tabId);
	if (!tab) tab = getActiveSubTab();
	if (!tab) return;
	if (tab.locked === true) {
		alert("🔒 当前分组已锁定，请先解锁再改表头。");
		return;
	}
	normalizePrimaryKey(tab);
	headModalTabId = tab.id;
	headDraftCols = getTabColumns(tab).filter(c => !HEAD_FIXED_COLS.includes(c) && c !== "备注");
	const g = document.getElementById("headModalGroup");
	if (g) g.innerText = "· " + tab.name;
	const sel = document.getElementById("headCopySel");
	if (sel) {
		sel.innerHTML = '<option value="">从现有分组复制…</option>';
		tabs.forEach(t => {
			if (t.id === tab.id) return;
			const o = document.createElement("option");
			o.value = t.id;
			o.innerText = t.name;
			sel.appendChild(o);
		});
	}
	const inp = document.getElementById("headNewInput");
	if (inp) inp.value = "";
	renderHeadDraft();
	const mask = document.getElementById("headModal");
	if (mask) mask.style.display = "flex";
}

function closeHeadModal() {
	const mask = document.getElementById("headModal");
	if (mask) mask.style.display = "none";
	headModalTabId = null;
	headDraftCols = [];
}

function renderHeadDraft() {
	const box = document.getElementById("headChips");
	if (!box) return;
	let html = '<span class="head-chip head-chip-fixed">序号<i>自动编号</i></span>';
	HEAD_FIXED_COLS.forEach(c => {
		html += '<span class="head-chip head-chip-fixed">' + escapeHtml(c) + '<i>固定</i></span>';
	});
	headDraftCols.forEach((c, i) => {
		html += '<span class="head-chip">' + escapeHtml(c) + '<button type="button" onclick="removeHeadDraft(' +
			i + ')" title="删除该列">×</button></span>';
	});
	if (!headDraftCols.length) {
		html += '<span class="head-empty">还没有其它列，可直接保存</span>';
	}
	box.innerHTML = html;
}

function addHeadDraftFromInput() {
	const inp = document.getElementById("headNewInput");
	if (!inp) return;
	const v = (inp.value || "").trim();
	if (!v) return;
	if (HEAD_FIXED_COLS.includes(v) || v === "备注" || v === "序号") {
		alert("「" + v + "」是固定列，无需添加");
		return;
	}
	if (headDraftCols.includes(v)) {
		alert("列名重复：" + v);
		return;
	}
	headDraftCols.push(v);
	inp.value = "";
	renderHeadDraft();
}

function removeHeadDraft(i) {
	headDraftCols.splice(i, 1);
	renderHeadDraft();
}

function copyHeadFromGroup() {
	const sel = document.getElementById("headCopySel");
	if (!sel || !sel.value) return alert("请选择要复制的分组");
	const t = (detailSubTabs || []).find(x => x.id === sel.value);
	if (!t) return alert("分组不存在");
	normalizePrimaryKey(t);
	headDraftCols = getTabColumns(t).filter(c => !HEAD_FIXED_COLS.includes(c) && c !== "备注");
	sel.value = "";
	renderHeadDraft();
}

function readHeadFromExcel() {
	if (typeof XLSX === 'undefined') return alert("缺少Excel解析库(xlsx.full.min.js)");
	const inp = document.getElementById("headExcelInput");
	const f = inp && inp.files[0];
	if (!f) return;
	const r = new FileReader();
	r.onload = function(e) {
		try {
			const wb = XLSX.read(e.target.result, {
				type: 'binary'
			});
			const sheet = wb.Sheets[wb.SheetNames[0]];
			const aoa = XLSX.utils.sheet_to_json(sheet, {
				header: 1,
				defval: ""
			});
			const first = (aoa[0] || []).map(x => String(x == null ? "" : x).trim()).filter(Boolean);
			if (!first.length) return alert("首行没有读到列名");
			let added = 0;
			first.forEach(c => {
				if (HEAD_FIXED_COLS.includes(c) || c === "备注" || c === "序号") return;
				if (headDraftCols.includes(c)) return;
				headDraftCols.push(c);
				added++;
			});
			renderHeadDraft();
			if (!added) alert("Excel 表头与当前列重复，未新增");
		} catch (err) {
			alert("读取失败：" + err.message);
		}
	};
	r.readAsBinaryString(f);
}

function saveHeadModal() {
	const tab = (detailSubTabs || []).find(t => t.id === headModalTabId) || getActiveSubTab();
	if (!tab) return;
	const newCols = buildTabColumns(headDraftCols);
	const oldCols = getTabColumns(tab);
	const removed = oldCols.filter(c => !newCols.includes(c));
	if (removed.length) {
		const ok = confirm("将移除列：" + removed.join("、") + "\n\n这些列下的数据会被彻底删除，且无法恢复。确定继续？");
		if (!ok) return;
		(tab.data || []).forEach(row => removed.forEach(k => {
			delete row[k];
		}));
	}
	tab.columns = newCols;
	saveSubTabsStorage();
	closeHeadModal();
	renderDetailTable();
}

function addNewSubTab() {
	const newId = "sub_" + Date.now();
	const name = prompt("请输入新分组名称：", "新分组");
	if (!name || !name.trim()) return;
	detailSubTabs.push({
		id: newId,
		name: name.trim(),
		data: [],
		columns: HEAD_FIXED_COLS.concat(["备注"])
	});
	saveSubTabsStorage();
	document.getElementById("activeSubTabId").value = newId;
	renderSubSelect();
	renderDetailTable();
	openHeadModal(newId);
}

function renameCurrentSubTab() {
	if (isActiveLocked()) {
		alert("🔒 当前分组已锁定，禁止重命名，请先解锁。");
		return;
	}
	const tab = getActiveSubTab();
	const newName = prompt("重命名分组", tab.name);
	if (!newName || !newName.trim()) return;
	tab.name = newName.trim();
	saveSubTabsStorage();
	renderSubSelect();
}

function deleteCurrentSubTab() {
	if (isActiveLocked()) {
		alert("🔒 当前分组已锁定，禁止删除，请先解锁。");
		return;
	}
	if (detailSubTabs.length <= 1) {
		alert("⚠️至少保留一个分组，不允许全部删除");
		return;
	}
	const tab = getActiveSubTab();
	if (!confirm("确定删除分组【" + tab.name + "】？分组内全部数据将丢失！")) return;
	const idx = detailSubTabs.findIndex(t => t.id === tab.id);
	if (idx > -1) detailSubTabs.splice(idx, 1);
	saveSubTabsStorage();
	document.getElementById("activeSubTabId").value = detailSubTabs[0].id;
	renderSubSelect();
	renderDetailTable();
}

function downloadDetailGroupTemplate() {
	if (typeof XLSX === 'undefined') return alert("缺少Excel库(xlsx.full.min.js)，请把库文件放到js目录");
	const tab = getActiveSubTab();
	let headers;
	if (tab.data.length > 0) headers = Object.keys(tab.data[0]).filter(k => k !== "imgs");
	else if (productLib.length > 0) headers = Object.keys(productLib[0]).filter(k => k !== "imgs");
	else headers = ["型号", "备注"];
	const ws = XLSX.utils.aoa_to_sheet([headers]);
	const wb = XLSX.utils.book_new();
	XLSX.utils.book_append_sheet(wb, ws, tab.name + "模板");
	XLSX.writeFile(wb, tab.name + "_导入模板.xlsx");
}

//同义组
let synonymGroups = [];

function saveSyn() {
	kvSet(STORE_KEYS.syn, synonymGroups);
}

function openSynModal() {
	renderSynList();
	if (synMask) synMask.style.display = "flex";
}

function closeSynModal() {
	if (synMask) synMask.style.display = "none";
}

function renderSynList() {
	const box = document.getElementById("synListBox");
	let html = "";
	synonymGroups.forEach((g, i) => {
		html +=
			`<div class="syn-item"><input value="${g.join(',')}" data-idx="${i}"><button class="btn-danger" style="width:auto;padding:4px 6px" onclick="delSyn(${i})">删除</button></div>`;
	});
	box.innerHTML = html;
}

function addSynLine() {
	synonymGroups.push([""]);
	renderSynList();
}

function delSyn(i) {
	synonymGroups.splice(i, 1);
	renderSynList();
}

function saveSynGroups() {
	const inputs = document.querySelectorAll("#synListBox .syn-item input");
	const newArr = [];
	inputs.forEach(inp => {
		const arr = inp.value.split(",").map(x => x.trim().toLowerCase()).filter(x => x);
		if (arr.length) newArr.push(arr);
	});
	synonymGroups = newArr;
	saveSyn();
	alert("同义组保存成功");
	closeSynModal();
}

function parseToken(text) {
	if (text === null || text === undefined || text === "") return [];
	let str = String(text).toLowerCase().replace(/×/g, "*").replace(/[^\w\*.\+\-\d%]/g, " ").replace(/\s+/g, " ")
.trim();
	const reg = /\d+\.?\d*(?:hz|k|p|nits|ms|bit|s|inch|w|v|a|%)?/g;
	const rawTokens = str.match(reg) || [];
	const tokens = [];
	rawTokens.forEach(t => {
		if (!(/^\d+$/.test(t) && t.length === 1)) tokens.push(t);
	});
	return [...new Set(tokens)];
}

function findSynGroup(token) {
	for (let g of synonymGroups) {
		if (g.includes(token)) return g;
	}
	return null;
}

function checkAnsSynonym(stdText, userText) {
	const stdTokens = parseToken(stdText);
	const userTokens = parseToken(userText);
	if (stdTokens.length === 0 || userTokens.length === 0) return false;
	for (let st of stdTokens) {
		const group = findSynGroup(st);
		let ok = false;
		if (group) {
			for (let ut of userTokens) {
				if (group.includes(ut)) {
					ok = true;
					break;
				}
			}
		} else {
			if (userTokens.includes(st)) ok = true;
		}
		if (!ok) return false;
	}
	return true;
}

function checkAnsBorder(stdText, userText) {
	const us = userText.trim().toLowerCase();
	const ss = stdText.trim().toLowerCase();
	if (us.length < 2) return false;
	const r1 = new RegExp("\\b" + us.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b");
	const r2 = new RegExp("\\b" + ss.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b");
	return r1.test(ss) || r2.test(us);
}

function checkAns(u, s) {
	const mode = document.querySelector('input[name="matchMode"]:checked').value;
	const us = String(u).trim().toLowerCase();
	const ss = String(s).trim().toLowerCase();
	if (mode === "exact") return us === ss;
	if (mode === "syn") return checkAnsSynonym(s, u);
	if (mode === "border") return checkAnsBorder(s, u);
	return false;
}

function saveLibData() {
	kvSet(STORE_KEYS.lib, productLib);
}

function saveWrong() {
	kvSet(STORE_KEYS.wrong, wrongPool);
}

//搜索
function onDetailSearch() {
	detailSearchText = document.getElementById("detailSearchInput").value.trim().toLowerCase();
	renderDetailTable();
}

function clearDetailSearch() {
	document.getElementById("detailSearchInput").value = "";
	detailSearchText = "";
}

function onLibSearch() {
	libSearchText = document.getElementById("libSearchInput").value.trim().toLowerCase();
	renderLibTable();
}

function clearLibSearch() {
	document.getElementById("libSearchInput").value = "";
	libSearchText = "";
	renderLibTable();
}

//产品详情导入
function readDetailExcel() {
	if (typeof XLSX === 'undefined') return alert("缺少Excel解析库(xlsx.full.min.js)，请把库文件放到js目录");
	if (isActiveLocked()) {
		alert("🔒 当前分组已锁定，禁止导入覆盖，请先解锁。");
		return;
	}
	if (!detailFileInput) {
		alert("文件控件未初始化，请刷新页面");
		return;
	}
	const f = detailFileInput.files[0];
	if (!f) return alert("请选择Excel文件");
	const r = new FileReader();
	r.onload = function(e) {
		const wb = XLSX.read(e.target.result, {
			type: 'binary'
		});
		const sheet = wb.Sheets[wb.SheetNames[0]];
		const rows = XLSX.utils.sheet_to_json(sheet);
		if (!rows.length) return alert("表格为空");
		tempDetailExcelRows = rows;
		const headers = Object.keys(rows[0]);
		detailKeyColSelect.innerHTML = "";
		headers.forEach(h => {
			const opt = document.createElement("option");
			opt.value = h;
			opt.innerText = h;
			if (h.includes("型号") || h.includes("SKU") || h.includes("物料")) opt.selected = true;
			detailKeyColSelect.appendChild(opt);
		});
		renderDetailImportPreview(rows.slice(0, 8));
		detailImportModal.style.display = "flex";
	};
	r.readAsBinaryString(f);
}

function renderDetailImportPreview(rows) {
	if (!rows.length) {
		detailPreviewBox.innerHTML = "无数据";
		return;
	}
	const h = Object.keys(rows[0]);
	let html = "<table><tr>" + h.map(x => `<th>${escapeHtml(x)}</th>`).join("") + "</tr>";
	rows.forEach(r => {
		html += "<tr>" + h.map(k => `<td>${escapeHtml(r[k]??"")}</td>`).join("") + "</tr>";
	});
	html += "</table>";
	detailPreviewBox.innerHTML = html;
}

function confirmDetailImport() {
	const tab = getActiveSubTab();
	const keyName = detailKeyColSelect.value.trim();
	if (!tempDetailExcelRows || !tempDetailExcelRows.length) {
		alert("没有待导入数据");
		return;
	}
	if (!keyName) {
		alert("请选择型号/SKU主键");
		return;
	}
	const targetMap = new Map();
	tempDetailExcelRows.forEach(r => {
		const sku = String(r[keyName] ?? "").trim();
		if (!sku) return;
		const obj = {};
		Object.keys(r).forEach(k => obj[k] = String(r[k] ?? "").trim());
		if (obj["备注"] === undefined) obj["备注"] = "";
		targetMap.set(sku, obj);
	});
	const newArr = Array.from(targetMap.values());
	// 主键列名统一为固定字段「产品型号」
	if (keyName !== "产品型号") {
		newArr.forEach(o => {
			if (o["产品型号"] === undefined && o[keyName] !== undefined) {
				o["产品型号"] = o[keyName];
				delete o[keyName];
			}
		});
	}
	const appendMode = detailDoAppendCheck.checked;
	if (appendMode) {
		tab.data = tab.data.concat(newArr);
	} else {
		tab.data = newArr;
	}
	// 表头：覆盖导入=以Excel列名为准；追加导入=与原表头取并集
	const excelCols = Object.keys(newArr[0] || {}).filter(k => k !== "imgs");
	tab.columns = buildTabColumns(appendMode ? getTabColumns(tab).concat(excelCols) : excelCols);
	saveSubTabsStorage();
	renderDetailTable();
	closeDetailImportModal();
	alert("✅导入完成，有效：" + newArr.length + "条");
}

function closeModal() {
	if (importModal) importModal.style.display = "none";
	pendingRows = null;
}

function readCustomExcel() {
	if (typeof XLSX === 'undefined') return alert("缺少Excel解析库(xlsx.full.min.js)，请把库文件放到js目录");
	if (!fileInput) {
		alert("文件控件未初始化，请刷新页面");
		return;
	}
	const f = fileInput.files[0];
	if (!f) return alert("请选择Excel文件");
	const r = new FileReader();
	r.onload = function(e) {
		const wb = XLSX.read(e.target.result, {
			type: 'binary'
		});
		const sheet = wb.Sheets[wb.SheetNames[0]];
		const rows = XLSX.utils.sheet_to_json(sheet);
		if (!rows.length) return alert("表格为空");
		// 自动去除每个单元格首尾空格，避免参数带空格导致判分不一致
		const cleaned = rows.map(r => {
			const o = {};
			Object.keys(r).forEach(k => {
				o[k] = String(r[k] ?? "").trim();
			});
			return o;
		});
		pendingRows = cleaned;
		const headers = Object.keys(cleaned[0]);
		keyColSelect.innerHTML = "";
		headers.forEach(h => {
			const opt = document.createElement("option");
			opt.value = h;
			opt.innerText = h;
			if (h.includes("型号") || h.includes("SKU") || h.includes("物料")) opt.selected = true;
			keyColSelect.appendChild(opt);
		});
		renderPreview(cleaned.slice(0, 8));
		importModal.style.display = "flex";
	};
	r.readAsBinaryString(f);
}

function renderPreview(rows) {
	if (!rows.length) {
		previewBox.innerHTML = "无数据";
		return;
	}
	const h = Object.keys(rows[0]);
	let html = "<table><tr>" + h.map(x => `<th>${escapeHtml(x)}</th>`).join("") + "</tr>";
	rows.forEach(r => {
		html += "<tr>" + h.map(k => `<td>${escapeHtml(r[k]??"")}</td>`).join("") + "</tr>";
	});
	html += "</table>";
	previewBox.innerHTML = html;
}

function confirmImport() {
	const keyName = keyColSelect.value.trim();
	if (!pendingRows || !pendingRows.length) {
		alert("没有待导入数据");
		return;
	}
	if (!keyName) {
		alert("请选择型号/SKU主键");
		return;
	}
	const targetMap = new Map();
	pendingRows.forEach(r => {
		const sku = String(r[keyName] ?? "").trim();
		if (!sku) return;
		const obj = {};
		Object.keys(r).forEach(k => obj[k] = String(r[k] ?? "").trim());
		if (obj["备注"] === undefined) obj["备注"] = "";
		targetMap.set(sku, obj);
	});
	const newArr = Array.from(targetMap.values());
	if (dedupeCheck.checked) {
		const keep = new Map();
		productLib.forEach(p => keep.set(p[keyName], p));
		newArr.forEach(p => keep.set(p[keyName], p));
		productLib = Array.from(keep.values());
	} else {
		productLib = productLib.concat(newArr);
	}
	saveLibData();
	renderLibTable();
	closeModal();
	alert("✅产品库导入完成，有效：" + newArr.length + "条");
}

function downloadTemplate() {
	if (typeof XLSX === 'undefined') return alert("缺少Excel库(xlsx.full.min.js)，请把库文件放到js目录");
	let headers;
	if (productLib.length > 0) headers = Object.keys(productLib[0]);
	else headers = ["型号", "备注"];
	const ws = XLSX.utils.aoa_to_sheet([headers]);
	const wb = XLSX.utils.book_new();
	XLSX.utils.book_append_sheet(wb, ws, "模板");
	XLSX.writeFile(wb, "产品导入模板.xlsx");
}

function exportAll() {
	if (typeof XLSX === 'undefined') return alert("缺少Excel库(xlsx.full.min.js)，请把库文件放到js目录");
	if (!productLib.length) return alert("暂无产品库数据");
	const ws = XLSX.utils.json_to_sheet(productLib);
	const wb = XLSX.utils.book_new();
	XLSX.utils.book_append_sheet(wb, ws, "全部产品库");
	XLSX.writeFile(wb, "全部产品库.xlsx");
}

function clearAllLib() {
	if (!confirm("确定清空产品库？不可恢复！")) return;
	productLib = [];
	saveLibData();
	renderLibTable();
}

function addDetailEmptyRow() {
	if (isActiveLocked()) {
		alert("🔒 当前分组已锁定，禁止新增行，请先解锁。");
		return;
	}
	const tab = getActiveSubTab();
	let headers = getTabColumns(tab);
	if ((!Array.isArray(tab.columns) || !tab.columns.length) && !tab.data.length && productLib.length > 0) {
		headers = Object.keys(productLib[0]).filter(k => k !== "imgs");
		if (!headers.includes("备注")) headers.push("备注");
	}
	const obj = {};
	headers.forEach(k => obj[k] = "");
	tab.data.push(obj);
	saveSubTabsStorage();
	renderDetailTable();
}
// 559行 修复：安全销毁拖拽实例
function destroySortable(sortableIns) {
	// 校验实例存在 + DOM节点还挂载在页面上
	if (sortableIns && sortableIns.el && document.body.contains(sortableIns.el)) {
		sortableIns.destroy();
	}
}

function renderDetailTable() {
	const tab = getActiveSubTab();
	const box = document.getElementById("detailTableBox");
	const locked = tab.locked === true;
	refreshLockButtons(locked);

	// ===== 移动端：卡片只读列表（PC走下方原表格代码，完全不动）=====
	if (isMobile()) {
		const arr = tab.data;
		const mCols = getTabColumns(tab);
		if (!arr.length) {
			box.innerHTML = "<div class='tip'>本组暂无数据</div>" +
				"<div class='tip' style='margin-top:6px;line-height:1.6;'>表头：" + mCols.map(c => escapeHtml(c)).join(
					" / ") + "</div>";
			return;
		}
		let showList = [...arr];
		if (detailSearchText) {
			showList = showList.filter(row => Object.values(row).some(v => String(v).toLowerCase().includes(
				detailSearchText)));
		}
		if (!showList.length) {
			box.innerHTML = "<div class='tip'>🔍无匹配数据</div>";
			return;
		}
		let html = '<div class="mobile-cards">';
		const titleKey = pickTitleKey(showList[0] || {});
		const subKey = pickSubKey(showList[0] || {}, titleKey);
		showList.forEach(row => {
			const realIdx = arr.indexOf(row);
			html += '<div class="m-card">';
			html += buildCardHead(row, titleKey);
			mCols.filter(k => k !== "imgs" && k !== titleKey && k !== subKey).forEach(key => {
				if (key === "备注") {
					const txt = row[key] || "";
					html +=
						`<div class="m-note" onclick="openNoteMask(${realIdx})"><span class="m-note-ico">${svgIcon("edit",13)}</span> ${escapeHtml(txt)||"(点击查看备注)"}</div>`;
				} else {
					html +=
						`<div class="m-field"><b>${escapeHtml(key)}：</b>${escapeHtml(row[key]??"")}</div>`;
				}
			});
			const delBtn = locked ? "" :
				`<button class="btn-danger" onclick="delDetailRow(${realIdx})">删除</button>`;
			const editBtn = locked ? "" :
				`<button class="btn-gray" onclick="openDetailEdit(${realIdx})">编辑</button>`;
			html += `<div class="m-btn-group">
                ${editBtn}
                <button class="btn-gray" onclick="openDetailView(${realIdx})">查看</button>
                <button class="btn-import" onclick="singleImportToLib(${realIdx})">导入库</button>
                ${delBtn}
            </div>`;
			html += '</div>';
		});
		html += '</div>';
		box.innerHTML = html;
		return;
	}

	if (sortDetailTbody) {
		destroySortable(sortDetailTbody);
		sortDetailTbody = null;
	}
	const arr = tab.data;
	const headers = getTabColumns(tab);
	if (!arr.length) {
		const emptyHtml = '<table class="prod-table"><thead><tr><th class="th-idx">序号</th>' +
			headers.map(h => '<th>' + escapeHtml(h) + '</th>').join("") +
			'<th>操作</th></tr></thead><tbody><tr><td class="td-idx">—</td><td colspan="' + headers.length +
			'"><div class="tip" style="margin:0">本组暂无数据，点「新增一行」或「导入 Excel」</div></td><td></td></tr></tbody></table>';
		box.innerHTML = emptyHtml;
		return;
	}
	let showList = getDetailShowList();
	if (!showList.length) {
		box.innerHTML = "<div class='tip'>无匹配数据</div>";
		return;
	}
	// 分页：超过一页才切片
	const total = showList.length;
	const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
	if (detailPage > pages) detailPage = pages;
	const pageStart = (detailPage - 1) * PAGE_SIZE;
	const pageList = showList.slice(pageStart, pageStart + PAGE_SIZE);
	let html =
		`<table class="prod-table"><thead><tr><th class="th-idx">序号</th>${headers.map(h=>`<th>${escapeHtml(h)}</th>`).join("")}<th>操作</th></tr></thead><tbody id="detailTbody">`;
	pageList.forEach((row, i) => {
		const realIdx = arr.indexOf(row);
		html += `<tr data-real-idx="${realIdx}">`;
		html += `<td class="td-idx">${pageStart+i+1}</td>`;
		headers.forEach(key => {
			if (key === "备注") {
				const txt = row[key] || "";
				html +=
					`<td class="note-cell" onclick="openNoteMask(${realIdx})"><div class="note-preview">${escapeHtml(txt)||"(点击查看备注)"}</div></td>`;
			} else {
				html += `<td>${cellHtml(row[key])}</td>`;
			}
		});
		const delBtn = locked ? "" :
			`<button class="btn-act btn-act-del" onclick="delDetailRow(${realIdx})">删除</button>`;
		const editBtn = locked ? "" :
		`<button class="btn-act" onclick="openDetailEdit(${realIdx})">编辑</button>`;
		html +=
			`<td style="white-space:nowrap;">${editBtn} <button class="btn-act" onclick="openDetailView(${realIdx})">查看</button> <button class="btn-act btn-act-primary" onclick="singleImportToLib(${realIdx})">导入库</button> ${delBtn}</td></tr>`;
	});
	html += "</tbody></table>";
	html += pagerHtml(total, detailPage, PAGE_SIZE, "gotoDetailPage");
	box.innerHTML = html;
	const tbody = document.getElementById("detailTbody");
	// 分页或搜索状态下禁用拖拽（避免跨页顺序错乱）
	if (!locked && !detailSearchText && total <= PAGE_SIZE && typeof Sortable !== 'undefined') {
		sortDetailTbody = new Sortable(tbody, {
			animation: 150,
			ghostClass: "sortable-ghost",
			chosenClass: "sortable-chosen",
			filter: "input,button",
			preventOnFilter: false,
			delayOnTouchOnly: 100,
			onEnd: function(evt) {
				const oldIndex = evt.oldIndex;
				const newIndex = evt.newIndex;
				if (oldIndex === newIndex) return;
				const item = arr.splice(oldIndex, 1)[0];
				arr.splice(newIndex, 0, item);
				saveSubTabsStorage();
				renderDetailTable();
			}
		});
	}
}

function detailCellChange(idx, key, val) {
	if (isActiveLocked()) {
		alert("🔒 当前分组已锁定，禁止修改。");
		return;
	}
	const tab = getActiveSubTab();
	if (!tab.data[idx]) return;
	tab.data[idx][key] = val;
	saveSubTabsStorage();
}

function delDetailRow(idx) {
	if (isActiveLocked()) {
		alert("🔒 当前分组已锁定，禁止删除行。");
		return;
	}
	if (!confirm("删除这条记录？")) return;
	const tab = getActiveSubTab();
	if (!tab.data[idx]) return;
	tab.data.splice(idx, 1);
	saveSubTabsStorage();
	renderDetailTable();
}

function renderLibTable() {
	const box = document.getElementById("libTableBox");

	// ===== 移动端：卡片只读列表（PC走下方原表格代码，完全不动）=====
	if (isMobile()) {
		if (!productLib.length) {
			box.innerHTML = "<div class='tip'>产品库暂无数据</div>";
			return;
		}
		let showList = [...productLib];
		if (libSearchText) {
			showList = showList.filter(row => Object.values(row).some(v => String(v).toLowerCase().includes(
				libSearchText)));
		}
		if (!showList.length) {
			box.innerHTML = "<div class='tip'>🔍无匹配数据</div>";
			return;
		}
		let html = '<div class="mobile-cards">';
		const libTitleKey = pickTitleKey(showList[0] || {});
		const libSubKey = pickSubKey(showList[0] || {}, libTitleKey);
		showList.forEach(row => {
			const realIdx = productLib.indexOf(row);
			html += '<div class="m-card">';
			html += buildCardHead(row, libTitleKey);
			Object.keys(row).filter(k => k !== "imgs" && k !== libTitleKey && k !== libSubKey).forEach(key => {
				if (key === "备注") {
					const txt = row[key] || "";
					html +=
						`<div class="m-note" onclick="openLibNoteMask(${realIdx})"><span class="m-note-ico">${svgIcon("edit",13)}</span> ${escapeHtml(txt)||"(点击填写备注)"}</div>`;
				} else {
					html +=
						`<div class="m-field"><b>${escapeHtml(key)}：</b>${escapeHtml(row[key]??"")}</div>`;
				}
			});
			html += `<div class="m-btn-group">
                <button class="btn-danger" onclick="delLibRow(${realIdx})">删除</button>
            </div>`;
			html += '</div>';
		});
		html += '</div>';
		box.innerHTML = html;
		return;
	}

	if (sortLibTbody) {
		destroySortable(sortLibTbody);
		sortLibTbody = null;
	}
	if (!productLib.length) {
		box.innerHTML = "<div class='tip'>产品库暂无数据</div>";
		return;
	}
	let showList = getLibShowList();
	if (!showList.length) {
		box.innerHTML = "<div class='tip'>无匹配数据</div>";
		return;
	}
	const headers = Object.keys(showList[0]).filter(k => k !== "imgs");
	// 分页
	const libTotal = showList.length;
	const libPages = Math.max(1, Math.ceil(libTotal / PAGE_SIZE));
	if (libPage > libPages) libPage = libPages;
	const libStart = (libPage - 1) * PAGE_SIZE;
	const libPageList = showList.slice(libStart, libStart + PAGE_SIZE);
	let html =
		`<table class="prod-table"><thead><tr><th class="th-idx">序号</th>${headers.map(h=>`<th>${escapeHtml(h)}</th>`).join("")}<th>操作</th></tr></thead><tbody id="libTbody">`;
	libPageList.forEach((row, i) => {
		const realIdx = productLib.indexOf(row);
		html += `<tr data-real-idx="${realIdx}">`;
		html += `<td class="td-idx">${libStart+i+1}</td>`;
		headers.forEach(key => {
			if (key === "备注") {
				const txt = row[key] || "";
				html +=
					`<td class="note-cell" onclick="openLibNoteMask(${realIdx})"><div class="note-preview">${escapeHtml(txt)||"(点击填写备注)"}</div></td>`;
			} else {
				html +=
					`<td><input class="cell-input" value="${escapeHtml(row[key]??"")}" onchange="libCellChange(${realIdx},'${key}',this.value.trim())" onkeydown="if(event.key==='Enter')libCellChange(${realIdx},'${key}',this.value.trim())"></td>`;
			}
		});
		html += `<td><button class="btn-act btn-act-del" onclick="delLibRow(${realIdx})">删除</button></td></tr>`;
	});
	html += "</tbody></table>";
	html += pagerHtml(libTotal, libPage, PAGE_SIZE, "gotoLibPage");
	box.innerHTML = html;
	const tbody = document.getElementById("libTbody");
	if (!libSearchText && libTotal <= PAGE_SIZE && typeof Sortable !== 'undefined') {
		sortLibTbody = new Sortable(tbody, {
			animation: 150,
			ghostClass: "sortable-ghost",
			chosenClass: "sortable-chosen",
			filter: "input,button",
			preventOnFilter: false,
			delayOnTouchOnly: 100,
			onEnd: function(evt) {
				const oldIndex = evt.oldIndex;
				const newIndex = evt.newIndex;
				if (oldIndex === newIndex) return;
				const item = productLib.splice(oldIndex, 1)[0];
				productLib.splice(newIndex, 0, item);
				saveLibData();
				renderLibTable();
			}
		});
	}
}

function openLibNoteMask(idx) {
	if (!productLib[idx]) return;
	noteTarget = "lib";
	currentNoteRowIdx = idx;
	noteTextarea.value = productLib[idx]["备注"] ?? "";
	noteMask.style.display = "flex";
}

function libCellChange(idx, key, val) {
	if (!productLib[idx]) return;
	productLib[idx][key] = val;
	saveLibData();
}

function delLibRow(idx) {
	if (!confirm("确定删除？")) return;
	if (!productLib[idx]) return;
	productLib.splice(idx, 1);
	saveLibData();
	renderLibTable();
}

function singleImportToLib(detailIdx) {
	const tab = getActiveSubTab();
	tempImportDetailRows = [JSON.parse(JSON.stringify(tab.data[detailIdx]))];
	importConfirmModal.style.display = "flex";
}

function batchImportDetailToLib() {
	const tab = getActiveSubTab();
	if (!tab.data.length) return alert("当前分组无数据");
	tempImportDetailRows = JSON.parse(JSON.stringify(tab.data));
	importConfirmModal.style.display = "flex";
}

function doImportFromDetail() {
	const mode = document.querySelector('input[name="importMode"]:checked').value;
	let keyName = null;
	if (tempImportDetailRows.length > 0) {
		const keys = Object.keys(tempImportDetailRows[0]);
		keyName = keys.find(k => k.toLowerCase().includes("型号") || k.toLowerCase().includes("sku"));
	}
	if (!keyName) {
		alert("找不到型号/SKU字段");
		closeImportConfirmModal();
		return;
	}
	const existMap = new Map();
	productLib.forEach(p => existMap.set(String(p[keyName]).trim(), p));
	let addCnt = 0,
		overCnt = 0,
		skipCnt = 0;
	tempImportDetailRows.forEach(item => {
		delete item.imgs; // 产品库不携带图片
		const sku = String(item[keyName] ?? "").trim();
		if (!sku) return;
		if (existMap.has(sku)) {
			if (mode === "over") {
				existMap.set(sku, item);
				overCnt++;
			} else skipCnt++;
		} else {
			existMap.set(sku, item);
			addCnt++;
		}
	});
	productLib = Array.from(existMap.values());
	saveLibData();
	renderLibTable();
	closeImportConfirmModal();
	alert(`导入完成：新增${addCnt}，覆盖${overCnt}，跳过${skipCnt}`);
}

// ====================== 产品出库模块（独立存储） ======================
function saveOutStorage() {
	kvSet(STORE_KEYS.out, outboundSubTabs);
}

function getActiveOutTab() {
	const aid = document.getElementById("activeOutTabId").value;
	for (const t of outboundSubTabs) {
		if (t.id === aid) return t;
	}
	return outboundSubTabs[0];
}

function getOutColumns(tab) {
	return [...OUT_FIXED, ...(tab.fields || [])];
}

function outNowTime() {
	const d = new Date();
	const p = n => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
}
// 兼容旧数据的 datetime 值 → 只保留年月日
function outNormalizeDate(v) {
	const s = String(v == null ? "" : v).trim();
	if (!s) return "";
	const m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
	if (m) {
		const p = n => String(n).padStart(2, "0");
		return `${m[1]}-${p(+m[2])}-${p(+m[3])}`;
	}
	return "";
}
// 导入用：任意常见格式 → YYYY-MM-DD，无法识别返回 ""
function parseOutDateAny(raw) {
	if (raw == null || raw === "") return "";
	// Excel 日期序列号（数字，1900 起算）
	if (typeof raw === "number" && isFinite(raw) && raw > 1 && raw < 2958466) {
		const d = new Date(Date.UTC(1899, 11, 30) + Math.round(raw) * 86400000);
		const p = n => String(n).padStart(2, "0");
		return `${d.getUTCFullYear()}-${p(d.getUTCMonth()+1)}-${p(d.getUTCDate())}`;
	}
	const s = String(raw).trim();
	if (!s) return "";
	// 2026-11-30 / 2026/11/30 / 2026.11.30（可带时间）
	let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:\s+\d{1,2}:\d{1,2}(?::\d{1,2})?)?\s*(?:AM|PM)?$/i);
	if (m) {
		const y = +m[1],
			mo = +m[2],
			da = +m[3];
		if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31) {
			const p = n => String(n).padStart(2, "0");
			return `${y}-${p(mo)}-${p(da)}`;
		}
	}
	// 2026年11月30日
	m = s.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日?$/);
	if (m) {
		const p = n => String(n).padStart(2, "0");
		return `${m[1]}-${p(+m[2])}-${p(+m[3])}`;
	}
	// 11/30/2026（美式，月在前）
	m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:\s+\d{1,2}:\d{1,2})?$/);
	if (m) {
		const mo = +m[1],
			da = +m[2];
		if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31) {
			const p = n => String(n).padStart(2, "0");
			return `${m[3]}-${p(mo)}-${p(da)}`;
		}
	}
	// 兜底让浏览器解析（如 "Nov 30 2026"）
	const d = new Date(s);
	if (!isNaN(d.getTime()) && d.getFullYear() > 1900) {
		const p = n => String(n).padStart(2, "0");
		return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
	}
	return "";
}

function renderOutSelect() {
	const sel = document.getElementById("outSubSelect");
	if (!sel) return;
	const activeId = document.getElementById("activeOutTabId").value;
	sel.innerHTML = "";
	outboundSubTabs.forEach(t => {
		const o = document.createElement("option");
		o.value = t.id;
		o.textContent = (t.locked ? "🔒 " : "") + t.name;
		if (t.id === activeId) o.selected = true;
		sel.appendChild(o);
	});
	refreshOutLockBtn();
}

function isOutLocked() {
	const t = getActiveOutTab();
	return !!(t && t.locked);
}

function refreshOutLockBtn() {
	const btn = document.getElementById("outLockGroupBtn");
	if (!btn) return;
	const locked = isOutLocked();
	btn.innerHTML = locked ? "🔒 已锁定" : "🔓 未锁定";
	btn.classList.toggle("is-locked", locked);
	const panel = document.getElementById("panel-out");
	if (panel) {
		panel.querySelectorAll("button").forEach(b => {
			const oc = b.getAttribute("onclick") || "";
			const editOn =
				/renameOutGroup|deleteOutGroup|openOutForm|readOutExcel|addOutField|openOutFieldManager/.test(
					oc);
			if (editOn) {
				b.disabled = locked;
				b.classList.toggle("btn-disabled", locked);
			}
		});
	}
}

function onOutSelectChange() {
	const sel = document.getElementById("outSubSelect");
	document.getElementById("activeOutTabId").value = sel.value;
	outSearchText = "";
	const si = document.getElementById("outSearchInput");
	if (si) si.value = "";
	outPage = 1;
	outFocusRow = null;
	outExpandedDates = {};
	renderOutTable();
}

function toggleOutLock() {
	const t = getActiveOutTab();
	if (!t) return;
	const next = !t.locked;
	if (next && !confirm(`锁定分组「${t.name}」后，将禁止新增/编辑/删除/导入/加字段，确定锁定？`)) return;
	t.locked = next;
	saveOutStorage();
	renderOutSelect();
	renderOutTable();
}

function addNewOutGroup() {
	const name = prompt("请输入新分组名称：");
	if (name === null) return;
	const nm = name.trim();
	if (!nm) return alert("分组名称不能为空");
	const id = "out_" + Date.now();
	outboundSubTabs.push({
		id,
		name: nm,
		locked: false,
		fields: [],
		data: []
	});
	saveOutStorage();
	document.getElementById("activeOutTabId").value = id;
	renderOutSelect();
	renderOutTable();
}

function renameOutGroup() {
	if (isOutLocked()) return alert("🔒 当前分组已锁定，禁止重命名，请先解锁。");
	const t = getActiveOutTab();
	if (!t) return;
	const name = prompt("请输入新分组名称：", t.name);
	if (name === null) return;
	const nm = name.trim();
	if (!nm) return alert("分组名称不能为空");
	t.name = nm;
	saveOutStorage();
	renderOutSelect();
}

function deleteOutGroup() {
	if (isOutLocked()) return alert("🔒 当前分组已锁定，禁止删除，请先解锁。");
	if (outboundSubTabs.length <= 1) return alert("至少保留一个分组");
	const t = getActiveOutTab();
	if (!t) return;
	if (t.data.length && !confirm(`分组「${t.name}」内有 ${t.data.length} 条记录，删除分组将一并清空，确定删除？`)) return;
	outboundSubTabs = outboundSubTabs.filter(x => x.id !== t.id);
	document.getElementById("activeOutTabId").value = outboundSubTabs[0].id;
	saveOutStorage();
	renderOutSelect();
	renderOutTable();
}

function addOutField() {
	if (isOutLocked()) return alert("🔒 当前分组已锁定，禁止添加字段，请先解锁。");
	const t = getActiveOutTab();
	if (!t) return;
	const name = prompt("请输入要追加的自定义字段名称（文本类型）：");
	if (name === null) return;
	const nm = name.trim();
	if (!nm) return alert("字段名不能为空");
	if (OUT_FIXED.includes(nm)) return alert("该名称为系统固定字段，不可重复添加");
	if ((t.fields || []).includes(nm)) return alert("该字段已存在");
	t.fields.push(nm);
	t.data.forEach(row => {
		if (row[nm] === undefined) row[nm] = "";
	});
	saveOutStorage();
	renderOutTable();
}

function openOutFieldManager() {
	if (isOutLocked()) return alert("🔒 当前分组已锁定，禁止管理字段，请先解锁。");
	renderOutFieldList();
	document.getElementById("outFieldModal").style.display = "flex";
}

function closeOutFieldManager() {
	document.getElementById("outFieldModal").style.display = "none";
}

function renderOutFieldList() {
	const t = getActiveOutTab();
	if (!t) return;
	const box = document.getElementById("outFieldList");
	const fields = t.fields || [];
	if (!fields.length) {
		box.innerHTML = '<div class="out-field-fixed">暂无自定义字段，可先点「添加自定义字段」</div>';
		return;
	}
	box.innerHTML = fields.map((f, i) => `
        <div class="out-field-row">
            <span class="ofr-name">${escapeHtml(f)}</span>
            <button class="btn-gray" ${i===0?"disabled":""} onclick="moveOutField(${i},-1)" title="上移">↑</button>
            <button class="btn-gray" ${i===fields.length-1?"disabled":""} onclick="moveOutField(${i},1)" title="下移">↓</button>
            <button class="btn-danger" onclick="removeOutField(${i})">🗑️ 删除</button>
        </div>`).join("");
}

function moveOutField(idx, dir) {
	const t = getActiveOutTab();
	if (!t) return;
	const fields = t.fields;
	const to = idx + dir;
	if (to < 0 || to >= fields.length) return;
	[fields[idx], fields[to]] = [fields[to], fields[idx]];
	saveOutStorage();
	renderOutFieldList();
	renderOutTable();
}

function removeOutField(idx) {
	const t = getActiveOutTab();
	if (!t) return;
	const f = t.fields[idx];
	if (!confirm(`确定删除字段「${f}」？\n该字段下所有记录已填的内容将一并清除，不可恢复。`)) return;
	t.fields.splice(idx, 1);
	t.data.forEach(row => {
		delete row[f];
	});
	saveOutStorage();
	renderOutFieldList();
	renderOutTable();
}

function onOutSearch() {
	const si = document.getElementById("outSearchInput");
	outSearchText = si ? si.value.trim().toLowerCase() : "";
	locateOutFocus();
	renderOutTable();
}

function clearOutSearch() {
	document.getElementById("outSearchInput").value = "";
	outSearchText = "";
	outPage = 1;
	outFocusRow = null;
	outExpandedDates = {};
	renderOutTable();
}

function locateOutFocus() {
	outFocusRow = null;
	if (!outSearchText) return;
	const tab = getActiveOutTab();
	if (!tab) return;
	const all = filterOutRows(tab);
	const cols = getOutColumns(tab);
	const hit = all.find(row => cols.some(k => String(row[k] || "").toLowerCase().includes(outSearchText)));
	if (!hit) return;
	outFocusRow = hit;
	const pos = all.indexOf(hit);
	outPage = Math.floor(pos / OUT_PAGE_SIZE) + 1;
	const d = String(hit["出货时间"] || "未填日期").trim() || "未填日期";
	outExpandedDates[d] = true;
}

function toggleOutSort() {
	outSortDir = outSortDir === "desc" ? "asc" : "desc";
	const btn = document.getElementById("outSortBtn");
	if (btn) btn.textContent = outSortDir === "desc" ? "🕒 日期↓" : "🕒 日期↑";
	renderOutTable();
}

function snExists(sn, excludeTabId, excludeIdx) {
	const key = String(sn || "").trim().toLowerCase();
	if (!key) return false;
	for (const t of outboundSubTabs) {
		for (let i = 0; i < t.data.length; i++) {
			if (excludeTabId === t.id && i === excludeIdx) continue;
			if (String(t.data[i]["SN码"] || "").trim().toLowerCase() === key) return true;
		}
	}
	return false;
}

function filterOutRows(tab) {
	let rows = tab.data.slice();
	const cols = getOutColumns(tab);
	if (outSearchText) {
		rows = rows.filter(row => {
			return cols.some(k => String(row[k] || "").toLowerCase().includes(outSearchText));
		});
	}
	const cmp = (a, b) => {
		const ta = String(a["出货时间"] || ""),
			tb = String(b["出货时间"] || "");
		if (!ta && !tb) return 0;
		if (!ta) return 1;
		if (!tb) return -1;
		return ta < tb ? -1 : ta > tb ? 1 : 0;
	};
	rows.sort(outSortDir === "desc" ? (a, b) => cmp(b, a) : cmp);
	return rows;
}

function groupOutByDate(rows) {
	const groups = [];
	const map = {};
	rows.forEach(row => {
		const d = String(row["出货时间"] || "未填日期").trim() || "未填日期";
		if (!map[d]) {
			map[d] = {
				date: d,
				rows: []
			};
			groups.push(map[d]);
		}
		map[d].rows.push(row);
	});
	return groups;
}

function changeOutPage(p) {
	outPage = p;
	renderOutTable();
}

function toggleOutDateGroup(date) {
	outExpandedDates[date] = !outExpandedDates[date];
	renderOutTable();
}

function renderOutTable() {
	const box = document.getElementById("outTableBox");
	if (!box) return;
	const tab = getActiveOutTab();
	if (!tab) {
		box.innerHTML = "<div class='empty'>暂无分组</div>";
		return;
	}
	const cols = getOutColumns(tab);
	const all = filterOutRows(tab);
	const locked = !!tab.locked;
	const esc = s => escapeHtml(String(s == null ? "" : s));

	const total = all.length;
	const totalPages = Math.max(1, Math.ceil(total / OUT_PAGE_SIZE));
	if (outPage > totalPages) outPage = totalPages;
	if (outPage < 1) outPage = 1;
	const start = (outPage - 1) * OUT_PAGE_SIZE;
	const pageRows = all.slice(start, start + OUT_PAGE_SIZE);
	const groups = groupOutByDate(pageRows);

	let html = isMobile() ?
		renderOutMobile(groups, cols, tab, locked, esc) :
		renderOutPc(groups, cols, tab, locked, esc);
	html += renderOutPager(total, totalPages);
	box.innerHTML = html;
}

function renderOutPc(groups, cols, tab, locked, esc) {
	if (!groups.length) return "<div class='empty'>暂无出库记录</div>";
	const thead = cols.map(k => `<th>${esc(k)}</th>`).join("") + "<th>操作</th>";
	let body = "";
	groups.forEach(g => {
		const expanded = !!outExpandedDates[g.date];
		const arrow = expanded ? "▾" : "▸";
		body +=
			`<tr class="out-date-group" onclick="toggleOutDateGroup('${esc(g.date)}')"><td colspan="${cols.length+1}">📅 ${esc(g.date)}（${g.rows.length}条）<span class="og-arrow">${arrow}</span></td></tr>`;
		if (expanded) {
			g.rows.forEach(row => {
				const idx = tab.data.indexOf(row);
				const tds = cols.map(k => {
					const v = String(row[k] ?? "").trim();
					const txt = v ? esc(v) : "N";
					if (k === "备注") {
						return `<td class="note-cell" onclick="openOutView(${idx})"><div class="note-preview" title="${v?esc(v):""}">${txt}</div></td>`;
					}
					return `<td>${txt}</td>`;
				}).join("");
				const viewBtn =
					`<button class="btn-gray" style="width:auto;padding:3px 8px;font-size:12px;margin:0" onclick="openOutView(${idx})">查看</button>`;
				const ops = locked ?
					`<td style="white-space:nowrap;">${viewBtn} <span class="m-lock-tag">🔒 已锁定</span></td>` :
					`<td style="white-space:nowrap;">${viewBtn} <button class="btn-gray" style="width:auto;padding:3px 8px;font-size:12px;margin:0" onclick="openOutForm(${idx})">编辑</button> <button class="btn-danger" style="width:auto;padding:3px 8px;font-size:12px;margin:0" onclick="delOutRow(${idx})">删除</button></td>`;
				const hl = (row === outFocusRow) ? " highlight-row" : "";
				body += `<tr class="out-detail-row${hl}">${tds}${ops}</tr>`;
			});
		}
	});
	return `<table class="prod-table"><thead><tr>${thead}</tr></thead><tbody>${body}</tbody></table>`;
}

function renderOutMobile(groups, cols, tab, locked, esc) {
	if (!groups.length) return "<div class='empty'>暂无出库记录</div>";
	let html = "";
	groups.forEach(g => {
		const expanded = !!outExpandedDates[g.date];
		const arrow = expanded ? "▾" : "▸";
		html +=
			`<div class="out-m-date-group">
            <div class="out-m-date-title" onclick="toggleOutDateGroup('${esc(g.date)}')">📅 ${esc(g.date)}（${g.rows.length}条）<span class="og-arrow">${arrow}</span></div>`;
		if (expanded) {
			g.rows.forEach(row => {
				const idx = tab.data.indexOf(row);
				const fields = cols.map(k => {
					const v = String(row[k] ?? "").trim();
					const txt = v ? esc(v) : "N";
					if (k === "备注") {
						return `<div class="m-field"><span class="m-k">${esc(k)}</span><span class="m-v m-note" onclick="openOutView(${idx})" title="${v?esc(v):""}">${txt}</span></div>`;
					}
					return `<div class="m-field"><span class="m-k">${esc(k)}</span><span class="m-v">${txt}</span></div>`;
				}).join("");
				const viewBtn = `<button class="m-btn" onclick="openOutView(${idx})">查看</button>`;
				const btns = locked ?
					`${viewBtn}<span class="m-lock-tag">🔒 已锁定</span>` :
					`${viewBtn}<button class="m-btn" onclick="openOutForm(${idx})">✏️ 编辑</button><button class="m-btn m-btn-danger" onclick="delOutRow(${idx})">🗑️ 删除</button>`;
				const hl = (row === outFocusRow) ? " highlight-card" : "";
				html +=
				`<div class="m-card${hl}">${fields}<div class="m-btn-group">${btns}</div></div>`;
			});
		}
		html += "</div>";
	});
	return html;
}

function renderOutPager(total, totalPages) {
	if (total === 0) return "";
	const prevDis = outPage <= 1 ? "disabled" : "";
	const nextDis = outPage >= totalPages ? "disabled" : "";
	return `<div class="out-pager">
        <button class="btn-gray" ${prevDis} onclick="changeOutPage(${Math.max(1,outPage-1)})">‹ 上一页</button>
        <span class="out-pager-info">第 ${outPage} / ${totalPages} 页 · 共 ${total} 条</span>
        <button class="btn-gray" ${nextDis} onclick="changeOutPage(${Math.min(totalPages,outPage+1)})">下一页 ›</button>
    </div>`;
}

function openOutForm(idx) {
	if (isOutLocked()) return alert("🔒 当前分组已锁定，禁止新增/编辑，请先解锁。");
	const tab = getActiveOutTab();
	if (!tab) return;
	outEditIdx = (idx === null || idx === undefined) ? null : idx;
	const row = outEditIdx === null ? {} : tab.data[outEditIdx];
	document.getElementById("outFormTitle").textContent = outEditIdx === null ? "新增出库记录" : "编辑出库记录";
	document.getElementById("ofName").value = row["产品名称"] || "";
	document.getElementById("ofSn").value = row["SN码"] || "";
	document.getElementById("ofTime").value = row["出货时间"] ? outNormalizeDate(row["出货时间"]) : outNowTime();
	document.getElementById("ofPlatform").value = row["出货平台"] || "";
	document.getElementById("ofFactory").value = row["售后仓"] || "";
	document.getElementById("ofNote").value = row["备注"] || "";
	// 自定义字段输入
	const cf = document.getElementById("outCustomFields");
	cf.innerHTML = "";
	const esc = s => escapeHtml(String(s == null ? "" : s));
	(tab.fields || []).forEach(k => {
		const wrap = document.createElement("div");
		wrap.className = "out-form-grid";
		wrap.innerHTML =
		`<label>${esc(k)}</label><input type="text" id="ofC_${esc(k)}" value="${esc(row[k])}">`;
		cf.appendChild(wrap);
	});
	document.getElementById("outFormModal").style.display = "flex";
}

function closeOutFormModal() {
	document.getElementById("outFormModal").style.display = "none";
	outEditIdx = null;
}

function openOutView(idx) {
	const tab = getActiveOutTab();
	const row = tab.data[idx];
	if (!row) return;
	const cols = getOutColumns(tab);
	const box = document.getElementById("outViewBox");
	box.innerHTML = cols.map(k => {
		const v = String(row[k] ?? "").trim();
		return `<div class="dv-row"><span class="dv-key">${escapeHtml(k)}</span><span class="dv-val">${v?escapeHtml(v):"N"}</span></div>`;
	}).join("");
	document.getElementById("outViewMask").style.display = "flex";
}

function closeOutView() {
	document.getElementById("outViewMask").style.display = "none";
}
/* ===== 扫码出库：拍条码 → 识别 → 自动弹新增框并填 SN ===== */
function startScanSn() {
	if (typeof ZXing === "undefined") {
		alert("条码识别库未加载（js/zxing.min.js 缺失），请检查文件是否齐全");
		return;
	}
	if (isOutLocked()) return alert("🔒 当前分组已锁定，禁止新增，请先解锁");
	const inp = document.getElementById("scanSnInput");
	if (!inp) return alert("扫码控件未初始化，请刷新页面");
	inp.click();
}

function scanHints() {
	const hints = new Map();
	hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [
		ZXing.BarcodeFormat.CODE_128, ZXing.BarcodeFormat.CODE_39,
		ZXing.BarcodeFormat.EAN_13, ZXing.BarcodeFormat.EAN_8,
		ZXing.BarcodeFormat.UPC_A, ZXing.BarcodeFormat.UPC_E,
		ZXing.BarcodeFormat.ITF, ZXing.BarcodeFormat.CODABAR,
		ZXing.BarcodeFormat.QR_CODE
	]);
	hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
	return hints;
}

function scanLoadImg(src) {
	return new Promise(function(res, rej) {
		const img = new Image();
		img.onload = function() {
			res(img);
		};
		img.onerror = rej;
		img.src = src;
	});
}

function onScanSnChange(ev) {
	const f = ev.target.files && ev.target.files[0];
	ev.target.value = "";
	if (!f) return;
	if (typeof ZXing === "undefined") return alert("条码识别库未加载");
	const url = URL.createObjectURL(f);
	scanLoadImg(url).then(async function(img) {
			let sn = "";
			try {
				const reader = new ZXing.BrowserMultiFormatReader(scanHints(), 800);
				try {
					sn = String((await reader.decodeFromImageElement(img)).getText() || "").trim();
				} catch (e1) {
					// 原图没解出来：缩到 1600 宽再来一次，手机大图更稳
					const maxW = 1600;
					const scale = Math.min(1, maxW / (img.naturalWidth || maxW));
					const cv = document.createElement("canvas");
					cv.width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
					cv.height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
					cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
					const img2 = await scanLoadImg(cv.toDataURL("image/png"));
					sn = String((await reader.decodeFromImageElement(img2)).getText() || "").trim();
				}
			} catch (err) {
				URL.revokeObjectURL(url);
				return alert("没识别到条码。\n请让条码占满画面、正对、别反光，重拍一张试试。");
			}
			URL.revokeObjectURL(url);
			handleScannedSn(sn);
		},
		function() {
			URL.revokeObjectURL(url);
			alert("图片读取失败，请重试");
		});
}

function handleScannedSn(sn) {
	if (!sn) return alert("条码内容为空，请重拍");
	if (snExists(sn)) return alert("⛔ 该 SN 已出库：\n" + sn + "\n同一台机器不能重复出库");
	openOutForm(null);
	const mask = document.getElementById("outFormModal");
	if (!mask || mask.style.display !== "flex") return;
	const snInput = document.getElementById("ofSn");
	if (snInput) snInput.value = sn;
	const nameInput = document.getElementById("ofName");
	if (nameInput) nameInput.focus();
}

function saveOutForm() {
	const tab = getActiveOutTab();
	if (!tab) return;
	const name = document.getElementById("ofName").value.trim();
	const sn = document.getElementById("ofSn").value.trim();
	const time = document.getElementById("ofTime").value;
	const platform = document.getElementById("ofPlatform").value.trim();
	const factory = document.getElementById("ofFactory").value.trim();
	const note = document.getElementById("ofNote").value.trim();
	if (!name) return alert("请填写产品名称");
	if (!sn) return alert("请填写SN码");
	if (!time) return alert("请选择出货日期");
	if (snExists(sn, tab.id, outEditIdx)) return alert(`SN码「${sn}」已存在，SN码全局唯一，不可重复录入`);

	const rec = {};
	rec["产品名称"] = name;
	rec["SN码"] = sn;
	rec["出货时间"] = outNormalizeDate(time) || outNowTime();
	rec["出货平台"] = platform;
	rec["售后仓"] = factory;
	rec["备注"] = note;
	(tab.fields || []).forEach(k => {
		const el = document.getElementById("ofC_" + k);
		rec[k] = el ? el.value.trim() : "";
	});

	if (outEditIdx === null) {
		tab.data.push(rec);
	} else {
		tab.data[outEditIdx] = rec;
	}
	saveOutStorage();
	closeOutFormModal();
	outFocusRow = null;
	renderOutTable();
}

function delOutRow(idx) {
	if (isOutLocked()) return alert("🔒 当前分组已锁定，禁止删除，请先解锁。");
	const tab = getActiveOutTab();
	if (!tab) return;
	const row = tab.data[idx];
	if (!confirm(`确定删除 SN「${row["SN码"]||""}」这条出库记录？`)) return;
	tab.data.splice(idx, 1);
	saveOutStorage();
	outFocusRow = null;
	renderOutTable();
}

function exportOutTemplate() {
	const tab = getActiveOutTab();
	if (!tab) return;
	const cols = getOutColumns(tab);
	const ws = XLSX.utils.aoa_to_sheet([cols]);
	const wb = XLSX.utils.book_new();
	XLSX.utils.book_append_sheet(wb, ws, "出库模板");
	XLSX.writeFile(wb, `出库模板_${tab.name}.xlsx`);
}

function exportOutByDate() {
	if (typeof XLSX === 'undefined') return alert("缺少Excel解析库(xlsx.full.min.js)，请把库文件放到js目录");
	const tab = getActiveOutTab();
	if (!tab) return;
	const from = document.getElementById("outDateFrom").value;
	const to = document.getElementById("outDateTo").value;
	if (!from && !to) return alert("请至少选择一个开始日期或结束日期");
	if (from && to && from > to) return alert("开始日期不能晚于结束日期");
	const cols = getOutColumns(tab);
	const rows = tab.data.filter(row => {
		const d = outNormalizeDate(row["出货时间"]);
		if (!d) return false;
		if (from && d < from) return false;
		if (to && d > to) return false;
		return true;
	}).slice().sort((a, b) => {
		const ta = String(a["出货时间"] || ""),
			tb = String(b["出货时间"] || "");
		return ta < tb ? -1 : ta > tb ? 1 : 0;
	});
	if (!rows.length) return alert(`所选日期范围（${from||"不限"} ~ ${to||"不限"}）内没有出库记录`);
	const aoa = [cols].concat(rows.map(row => cols.map(k => {
		const v = String(row[k] ?? "").trim();
		return v || "N";
	})));
	const ws = XLSX.utils.aoa_to_sheet(aoa);
	const wb = XLSX.utils.book_new();
	XLSX.utils.book_append_sheet(wb, ws, "出库明细");
	const tag = (from || "最早") + "_至_" + (to || "最新");
	XLSX.writeFile(wb, `出库明细_${tab.name}_${tag}.xlsx`);
}

function exportOutGroupJson() {
	const tab = getActiveOutTab();
	if (!tab) return;
	const payload = {
		group: tab.name,
		exportTime: new Date().toLocaleString(),
		outboundSubTabs: [tab]
	};
	const blob = new Blob([JSON.stringify(payload, null, 2)], {
		type: "application/json"
	});
	const a = document.createElement("a");
	a.href = URL.createObjectURL(blob);
	a.download = `出库分组_${tab.name}_${Date.now()}.json`;
	a.click();
	URL.revokeObjectURL(a.href);
}

function readOutExcel() {
	if (typeof XLSX === 'undefined') return alert("缺少Excel解析库(xlsx.full.min.js)，请把库文件放到js目录");
	if (isOutLocked()) return alert("🔒 当前分组已锁定，禁止导入，请先解锁。");
	if (!outFileInput) {
		alert("文件控件未初始化，请刷新页面");
		return;
	}
	const f = outFileInput.files[0];
	if (!f) return alert("请选择Excel文件");
	const tab = getActiveOutTab();
	if (!tab) return;
	const r = new FileReader();
	r.onload = function(e) {
		const wb = XLSX.read(e.target.result, {
			type: 'binary'
		});
		const sheet = wb.Sheets[wb.SheetNames[0]];
		const rows = XLSX.utils.sheet_to_json(sheet);
		if (!rows.length) return alert("表格为空");
		let addCnt = 0,
			skipCnt = 0,
			fixCnt = 0;
		const today = outNowTime();
		rows.forEach(r0 => {
			const rec = {};
			OUT_FIXED.forEach(k => {
				rec[k] = String(r0[k] ?? "").trim();
			});
			(tab.fields || []).forEach(k => {
				rec[k] = String(r0[k] ?? "").trim();
			});
			// 出货时间自动校准：任意常见格式 → YYYY-MM-DD，无法识别则用导入当天
			const rawTime = r0["出货时间"];
			let std = parseOutDateAny(rawTime);
			if (!std) {
				std = today;
				fixCnt++;
			} else if (String(rawTime).trim() !== std) {
				fixCnt++;
			}
			rec["出货时间"] = std;
			const sn = rec["SN码"];
			if (!sn) {
				skipCnt++;
				return;
			}
			if (snExists(sn, tab.id, null)) {
				skipCnt++;
				return;
			}
			tab.data.push(rec);
			addCnt++;
		});
		saveOutStorage();
		outPage = 1;
		outFocusRow = null;
		outExpandedDates = {};
		renderOutTable();
		alert(`导入完成：新增${addCnt}，跳过${skipCnt}（空SN或重复SN），时间已校准${fixCnt}条（无法识别的日期已按导入当天处理）`);
	};
	r.readAsBinaryString(f);
}

function shuffle(arr) {
	const a = [...arr];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

function startQuiz() {
	const mode = document.querySelector('input[name="quizMode"]:checked').value;
	if (!productLib.length) return alert("产品库为空，请导入数据");
	const firstProd = productLib[0];
	const modelKey = Object.keys(firstProd).find(k => k.toLowerCase().includes("型号") || k.toLowerCase().includes(
	"sku"));
	if (!modelKey) return alert("未识别型号列");
	const need = Number(document.getElementById("qty").value);
	if (!need || need <= 0) {
		alert("题目数量必须大于0");
		return;
	}

	// 指定型号过滤：留空=全部；逗号/换行/分号分隔，忽略多余空格与空行
	const filterText = (document.getElementById('modelFilter')?.value || "").trim();
	let wanted = null;
	if (filterText) {
		wanted = new Set(filterText.split(/[,，\n;；]/).map(s => s.replace(/\s+/g, "").trim()).filter(Boolean));
	}
	const libPool = productLib.filter(p => {
		if (!wanted) return true;
		return wanted.has(String(p[modelKey] ?? "").replace(/\s+/g, "").trim());
	});
	if (!libPool.length) return alert("指定型号在产品库中未找到，或留空以使用全部产品");

	if (mode === "param") {
		const pool = [];
		libPool.forEach(p => {
			const keys = Object.keys(p).filter(k => k !== modelKey && k !== '备注');
			keys.forEach(f => {
				const ans = String(p[f] ?? "").trim();
				if (ans) {
					pool.push({
						type: "param",
						prod: p,
						modelKey,
						field: f,
						stdAns: ans,
						qText: `【${p[modelKey]}】的${f}是多少？`,
						marked: false,
						userAns: ""
					});
				}
			});
		});
		if (!pool.length) return alert("无出题数据");
		if (need > pool.length) {
			alert(`可出题量不足：当前可用 ${pool.length} 题，已按 ${pool.length} 出题`);
		}
		quizList = shuffle(pool).slice(0, Math.min(need, pool.length));
	} else {
		const pool = [];
		libPool.forEach(p => {
			const fields = Object.keys(p).filter(k => k !== modelKey && k !== '备注' && String(p[k]).trim());
			if (fields.length < 2) return;
			const pickCnt = Math.min(fields.length, Math.floor(Math.random() * 2) + 2);
			const picked = shuffle(fields).slice(0, pickCnt);
			const desc = picked.map(f => `${f}：${p[f]}`).join("，");
			pool.push({
				type: "model",
				prod: p,
				modelKey,
				pickedFields: picked,
				stdAns: p[modelKey],
				qText: `已知：${desc}，请问对应的型号是？`,
				marked: false,
				userAns: ""
			});
		});
		if (!pool.length) return alert("满足条件产品不足");
		if (need > pool.length) {
			alert(`可出题量不足：当前可用 ${pool.length} 题，已按 ${pool.length} 出题`);
		}
		quizList = shuffle(pool).slice(0, Math.min(need, pool.length));
	}
	currentQ = 0;
	renderQuiz();
	if (document.getElementById('useCountdown').checked) {
		startTimer();
	} else {
		document.getElementById("timerBox").style.display = "none";
	}
}

function markQuestion() {
	if (!quizList.length) return;
	quizList[currentQ].marked = !quizList[currentQ].marked;
	renderQuiz();
}

function startWrongQuiz() {
	if (!wrongPool.length) return alert("错题库为空");
	const need = Number(document.getElementById("qty").value);
	if (!need || need <= 0) {
		alert("题目数量必须大于0");
		return;
	}
	const map = new Map();
	wrongPool.forEach(item => {
		if (!map.has(item.qText)) map.set(item.qText, item);
	});
	const unique = Array.from(map.values());
	if (need > unique.length) {
		alert(`错题库去重后仅 ${unique.length} 题，已按 ${unique.length} 出题`);
	}
	quizList = shuffle(unique).slice(0, Math.min(need, unique.length));
	currentQ = 0;
	renderQuiz();
	if (document.getElementById('useCountdown').checked) {
		startTimer();
	} else {
		document.getElementById("timerBox").style.display = "none";
	}
}

function resetQuiz() {
	clearInterval(timer);
	timer = null;
	quizList = [];
	currentQ = 0;
	document.getElementById("quizBox").innerHTML = "<div class='tip'>先导入【产品库管理】再来答题</div>";
	document.getElementById("qIndexBox").innerHTML = "";
	document.getElementById("resultBox").classList.add("hide");
	document.getElementById("inlineResult").classList.add("hide");
	document.getElementById("quizBox").classList.remove("hide");
	document.querySelectorAll("#quizPanel .m-submit-btn").forEach(b => b.classList.remove("hide"));
	document.getElementById("quizPanel").classList.remove("hide");
	document.getElementById("quizPanel").classList.remove("ready");
	document.getElementById("timerBox").style.display = "none";
	document.getElementById("timerBox").classList.remove("warn");
}

function renderQuiz() {
	// ready=已生成题目；PC始终显示空白框，仅手机端未出题时隐藏
	const hasQ = quizList && quizList.length > 0;
	document.getElementById('quizPanel').classList.toggle('ready', hasQ);
	// 每次渲染题目都回到答题视图：隐藏结果区，恢复题目框与提交按钮（修复交卷后重抽题不显示）
	document.getElementById("inlineResult").classList.add("hide");
	document.getElementById("resultBox").classList.add("hide");
	document.getElementById("quizBox").classList.remove("hide");
	document.querySelectorAll("#quizPanel .m-submit-btn").forEach(b => b.classList.remove("hide"));
	document.getElementById("quizPanel").classList.remove("hide");
	const idxBox = document.getElementById("qIndexBox");
	idxBox.innerHTML = "";
	quizList.forEach(it => {
		if (it.userAns === undefined) it.userAns = "";
	});
	quizList.forEach((it, i) => {
		const b = document.createElement("button");
		b.className = "index-btn";
		if (i === currentQ) b.classList.add("active");
		if (it.userAns.trim()) b.classList.add("answered");
		if (it.marked) b.classList.add("mark");
		b.innerText = String(i + 1);
		b.onclick = () => {
			saveCurrentAns();
			currentQ = i;
			renderQuiz();
		};
		idxBox.appendChild(b);
	});
	const q = quizList[currentQ];
	document.getElementById("quizBox").innerHTML = `
<div class="q-card">
<div class="q-text">第${currentQ+1}/${quizList.length} ${q.marked?" ⚠️【已标记存疑】":""}<br>${q.qText}</div>
<input class="ans-input" id="ansInput" value="${q.userAns}" placeholder="填写答案">
<div class="ctrl-row">
<button class="btn-primary" onclick="saveCurrentAns();prev()">上一题</button>
<button class="btn-success" onclick="saveCurrentAns();next()">下一题</button>
</div>
</div>`;
	document.getElementById("ansInput").focus();
}

function saveCurrentAns() {
	const inp = document.getElementById("ansInput");
	if (!inp) return;
	quizList[currentQ].userAns = inp.value;
}

function prev() {
	if (currentQ > 0) {
		currentQ--;
		renderQuiz();
	}
}

function next() {
	if (currentQ < quizList.length - 1) {
		currentQ++;
		renderQuiz();
	}
}

function startTimer() {
	clearInterval(timer);
	const min = Number(document.getElementById("timeLimit").value);
	if (!min || min <= 0) {
		alert("答题时长必须大于0，已取消倒计时");
		document.getElementById("timerBox").style.display = "none";
		return;
	}
	const limit = min * 60;
	let left = limit;
	const txt = document.getElementById("timerText");
	const timerDom = document.getElementById("timerBox");
	timerDom.style.display = "block";
	timerDom.classList.remove("warn");
	timer = setInterval(() => {
		left--;
		if (left <= 30) timerDom.classList.add("warn");
		if (left <= 0) {
			clearInterval(timer);
			alert("时间到！自动交卷");
			submitAll(true);
			return;
		}
		const m = String(Math.floor(left / 60)).padStart(2, "0");
		const s = String(left % 60).padStart(2, "0");
		txt.innerText = `${m}:${s}`;
	}, 1000);
}

function findFirstUnAnswered() {
	return quizList.findIndex(it => (it.userAns || "").trim() === "");
}

function submitAll(force) {
	clearInterval(timer);
	timer = null;
	saveCurrentAns();
	quizList.forEach(it => {
		if (it.userAns === undefined) it.userAns = "";
	});
	const firstUn = findFirstUnAnswered();
	if (!force && firstUn !== -1) {
		alert(`还有未作答，跳转到${firstUn+1}题`);
		currentQ = firstUn;
		renderQuiz();
		return;
	}
	let ok = 0,
		no = 0,
		un = 0;
	let detailHtml = "";
	quizList.forEach(it => {
		const u = it.userAns.trim();
		if (u === "") {
			un++;
			detailHtml +=
				`<div class="detail-item unanswered"><div><strong>${it.qText}</strong>${it.marked?" ⚠️标记":""}</div><div>你的答案：(未作答)</div><div>标准答案：${it.stdAns}</div><div>🟡未作答</div></div>`;
		} else {
			const isOk = checkAns(u, it.stdAns);
			if (isOk) ok++;
			else no++;
			detailHtml += `<div class="detail-item ${isOk?'right':'wrong'}">
<div><strong>${it.qText}</strong>${it.marked?" ⚠️标记":""}</div>
<div>你的答案：${it.userAns}</div>
<div>标准答案：${it.stdAns}</div>
<div>${isOk?"✅正确":"❌错误"}</div>
${!isOk?`<button class="btn-gray" style="width:auto;margin-top:4px;padding:4px 8px" onclick="toggleWrong('${it.qText}')">从错题本移除</button>`:""}
</div>`;
			if (!isOk) {
				const has = wrongPool.some(x => x.qText === it.qText);
				if (!has) wrongPool.push(it);
			}
		}
	});
	saveWrong();
	document.getElementById("rTotal").innerText = quizList.length;
	document.getElementById("rOk").innerText = ok;
	document.getElementById("rNo").innerText = no;
	document.getElementById("rUn").innerText = un;
	document.getElementById("rRate").innerText = quizList.length ? ((ok / quizList.length) * 100).toFixed(1) + "%" :
		"0%";
	document.getElementById("resultDetail").innerHTML = detailHtml;
	// PC端：结果直接显示在答题区位置；手机端：隐藏答题区，用独立结果面板
	const isM = window.innerWidth <= 768;
	document.getElementById("rTotal2").innerText = quizList.length;
	document.getElementById("rOk2").innerText = ok;
	document.getElementById("rNo2").innerText = no;
	document.getElementById("rUn2").innerText = un;
	document.getElementById("rRate2").innerText = quizList.length ? ((ok / quizList.length) * 100).toFixed(1) + "%" :
		"0%";
	document.getElementById("resultDetail2").innerHTML = detailHtml;
	const panel = document.getElementById("quizPanel");
	if (isM) {
		panel.classList.add("hide");
		document.getElementById("inlineResult").classList.add("hide");
		document.getElementById("resultBox").classList.remove("hide");
	} else {
		document.getElementById("resultBox").classList.add("hide");
		document.getElementById("quizBox").classList.add("hide");
		document.querySelectorAll("#quizPanel .m-submit-btn").forEach(b => b.classList.add("hide"));
		document.getElementById("inlineResult").classList.remove("hide");
	}
}

function toggleWrong(qText) {
	wrongPool = wrongPool.filter(x => x.qText !== qText);
	saveWrong();
	submitAll();
}

function backQuiz() {
	document.getElementById("resultBox").classList.add("hide");
	document.getElementById("inlineResult").classList.add("hide");
	document.getElementById("quizBox").classList.remove("hide");
	document.querySelectorAll("#quizPanel .m-submit-btn").forEach(b => b.classList.remove("hide"));
	document.getElementById("quizPanel").classList.remove("hide");
}

function exportResult() {
	if (typeof XLSX === 'undefined') return alert("缺少Excel库(xlsx.full.min.js)，请把库文件放到js目录");
	const exp = quizList.map((it, i) => {
		const u = (it.userAns || "").trim();
		let stat;
		if (u === "") stat = "未作答";
		else stat = checkAns(u, it.stdAns) ? "正确" : "错误";
		return {
			题号: i + 1,
			题目: it.qText,
			你的答案: it.userAns || "",
			标准答案: it.stdAns,
			是否正确: stat,
			标记存疑: it.marked ? "是" : "否"
		};
	});
	const ws = XLSX.utils.json_to_sheet(exp);
	const wb = XLSX.utils.book_new();
	XLSX.utils.book_append_sheet(wb, ws, "答题结果");
	XLSX.writeFile(wb, "答题结果.xlsx");
}

function exportWrong() {
	if (typeof XLSX === 'undefined') return alert("缺少Excel库(xlsx.full.min.js)，请把库文件放到js目录");
	if (!wrongPool.length) return alert("暂无错题");
	const exp = wrongPool.map(it => ({
		题目: it.qText,
		标准答案: it.stdAns
	}));
	const ws = XLSX.utils.json_to_sheet(exp);
	const wb = XLSX.utils.book_new();
	XLSX.utils.book_append_sheet(wb, ws, "错题本");
	XLSX.writeFile(wb, "错题本.xlsx");
}

// ====================== 全量JSON备份 / 恢复（新增） ======================
function backupAllData() {
	const all = {
		detailSubTabs,
		productLib,
		synonymGroups,
		wrongPool,
		outboundSubTabs,
		exportTime: new Date().toLocaleString()
	};
	const blob = new Blob([JSON.stringify(all, null, 2)], {
		type: "application/json"
	});
	const a = document.createElement('a');
	a.href = URL.createObjectURL(blob);
	a.download = "产品考核全量备份_" + stampNow() + ".json";
	a.click();
	URL.revokeObjectURL(a.href);
}

function stampNow() {
	const d = new Date();
	const p = n => String(n).padStart(2, "0");
	return `${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
}

function exportCurrentSubTabJson() {
	const tab = getActiveSubTab();
	if (!tab) return alert("没有可导出的分组");
	if (!tab.data || !tab.data.length) return alert("当前分组无数据");
	const payload = {
		type: "singleSubTab",
		subTab: {
			id: tab.id,
			name: tab.name,
			data: tab.data
		},
		exportTime: new Date().toLocaleString()
	};
	const blob = new Blob([JSON.stringify(payload, null, 2)], {
		type: "application/json"
	});
	const a = document.createElement('a');
	a.href = URL.createObjectURL(blob);
	a.download = (tab.name || "分组") + "_" + stampNow() + ".json";
	a.click();
	URL.revokeObjectURL(a.href);
}

function findModelKey(list) {
	if (!Array.isArray(list) || !list.length) return null;
	return Object.keys(list[0]).find(k => k.toLowerCase().includes("型号") || k.toLowerCase().includes("sku")) || null;
}

function restoreAllData(file, mode) {
	const reader = new FileReader();
	reader.onload = function(e) {
		try {
			const d = JSON.parse(e.target.result);
			if (!d || typeof d !== 'object') throw new Error("格式");
			const incomingTabs = Array.isArray(d.detailSubTabs) ? d.detailSubTabs : [];
			const incomingLib = Array.isArray(d.productLib) ? d.productLib : [];
			const incomingSyn = Array.isArray(d.synonymGroups) ? d.synonymGroups : [];
			const incomingWrong = Array.isArray(d.wrongPool) ? d.wrongPool : [];
			const incomingOut = Array.isArray(d.outboundSubTabs) ? d.outboundSubTabs : [];

			if (mode === 'merge') {
				// 追加合并：产品库按型号主键覆盖/新增，现有保留
				const mKey = findModelKey(incomingLib) || findModelKey(productLib);
				if (mKey) {
					const existMap = new Map();
					productLib.forEach(p => existMap.set(String(p[mKey] ?? "").trim(), p));
					incomingLib.forEach(item => {
						const sku = String(item[mKey] ?? "").trim();
						if (!sku) return;
						existMap.set(sku, item);
					});
					productLib = Array.from(existMap.values());
				} else {
					productLib = productLib.concat(incomingLib);
				}
				// 详情分组：同名分组追加数据（组内按型号去重，本地优先），不同名整体新增
				incomingTabs.forEach(itab => {
					const same = detailSubTabs.find(t => t.name === itab.name);
					const inRows = Array.isArray(itab.data) ? itab.data : [];
					if (same) {
						const mk = findModelKey(same.data) || findModelKey(inRows);
						if (mk) {
							const exist = new Set(same.data.map(r => String(r[mk] ?? "").trim()));
							inRows.forEach(r => {
								const sku = String(r[mk] ?? "").trim();
								if (!sku) return;
								if (exist.has(sku)) return; // 本地已有该型号 → 跳过，本地优先
								exist.add(sku);
								same.data.push(r);
							});
						} else {
							same.data = same.data.concat(inRows);
						}
					} else {
						detailSubTabs.push({
							id: itab.id || ("sub_" + Date.now() + Math.random()),
							name: itab.name || "导入分组",
							data: inRows
						});
					}
				});
				// 同义组、错题追加去重
				const synSet = new Set(synonymGroups.map(g => JSON.stringify(g)));
				incomingSyn.forEach(g => {
					const s = JSON.stringify(g);
					if (!synSet.has(s)) {
						synSet.add(s);
						synonymGroups.push(g);
					}
				});
				const wrongSet = new Set(wrongPool.map(w => w.qText + "|" + w.stdAns));
				incomingWrong.forEach(w => {
					const k = w.qText + "|" + w.stdAns;
					if (!wrongSet.has(k)) {
						wrongSet.add(k);
						wrongPool.push(w);
					}
				});
				// 出库分组：同名分组按SN去重追加，不同名整体新增
				incomingOut.forEach(itab => {
					const inRows = Array.isArray(itab.data) ? itab.data : [];
					const same = outboundSubTabs.find(t => t.name === itab.name);
					if (same) {
						const exist = new Set(same.data.map(r => String(r["SN码"] ?? "").trim()
						.toLowerCase()));
						inRows.forEach(r => {
							const sn = String(r["SN码"] ?? "").trim().toLowerCase();
							if (!sn || exist.has(sn)) return;
							exist.add(sn);
							same.data.push(r);
						});
					} else {
						outboundSubTabs.push({
							id: itab.id || ("out_" + Date.now() + Math.random()),
							name: itab.name || "导入出库分组",
							locked: !!itab.locked,
							fields: Array.isArray(itab.fields) ? itab.fields : [],
							data: inRows
						});
					}
				});
			} else {
				detailSubTabs = incomingTabs.length ? incomingTabs : [{
					id: "sub_" + Date.now(),
					name: "分组1",
					data: []
				}];
				productLib = incomingLib;
				synonymGroups = incomingSyn;
				wrongPool = incomingWrong;
				outboundSubTabs = incomingOut.length ? incomingOut : [{
					id: "out_1",
					name: "出库分组1",
					locked: false,
					fields: [],
					data: []
				}];
			}

			detailSubTabs.forEach(tab => {
				if (!Array.isArray(tab.data)) tab.data = [];
				tab.data.forEach(row => {
					if (row["备注"] === undefined) row["备注"] = "";
					if (!Array.isArray(row.imgs)) row.imgs = [];
				});
			});
			productLib.forEach(item => {
				if (item && item["备注"] === undefined) item["备注"] = "";
			});
			outboundSubTabs.forEach(tab => {
				if (!Array.isArray(tab.data)) tab.data = [];
				if (!Array.isArray(tab.fields)) tab.fields = [];
				if (tab.locked === undefined) tab.locked = false;
				tab.data.forEach(row => {
					OUT_FIXED.forEach(k => {
						if (row[k] === undefined) row[k] = "";
					});
					if (row["出货时间"]) row["出货时间"] = outNormalizeDate(row["出货时间"]) || row["出货时间"];
				});
			});
			saveSubTabsStorage();
			saveLibData();
			saveSyn();
			saveWrong();
			saveOutStorage();
			document.getElementById("activeSubTabId").value = detailSubTabs[0].id;
			document.getElementById("activeOutTabId").value = outboundSubTabs[0].id;
			renderSubSelect();
			renderDetailTable();
			renderLibTable();
			renderSynList();
			renderOutSelect();
			renderOutTable();
			alert(mode === 'merge' ? "追加合并完成" : "恢复成功");
		} catch (err) {
			alert("备份文件格式错误，无法恢复");
		}
	};
	reader.readAsText(file);
}

function pickRestoreFile() {
	const input = document.createElement('input');
	input.type = 'file';
	input.accept = '.json';
	input.onchange = e => {
		if (!e.target.files[0]) return;
		const mode = confirm("恢复方式：\n【确定】= 完全覆盖当前所有数据\n【取消】= 追加合并到现有数据（不删除已有内容）");
		const ok = confirm(mode ? "确定完全覆盖？当前数据将被替换" : "确定追加合并？备份内容将并入现有数据");
		if (!ok) {
			e.target.value = "";
			return;
		}
		restoreAllData(e.target.files[0], mode ? 'over' : 'merge');
		e.target.value = "";
	};
	input.click();
}

/* ===== 图片预览：滚轮 / 双指捏合 / 拖拽平移 / 双击缩放 ===== */
const ZOOM_MIN = 0.6,
	ZOOM_MAX = 8;
let zoomState = {
	s: 1,
	tx: 0,
	ty: 0
};
let zoomBound = false;
let pinchStartDist = 0,
	pinchStartScale = 1,
	pinchStartMid = {
		x: 0,
		y: 0
	};
let dragStart = null,
	dragging = false;

function applyZoom() {
	const img = document.getElementById("imgPreviewImg");
	if (!img) return;
	img.style.transform = `translate(${zoomState.tx}px, ${zoomState.ty}px) scale(${zoomState.s})`;
}

function resetImgZoom() {
	zoomState = {
		s: 1,
		tx: 0,
		ty: 0
	};
	const img = document.getElementById("imgPreviewImg");
	if (img) {
		img.style.transition = "transform .18s ease";
		applyZoom();
		setTimeout(() => {
			img.style.transition = "";
		}, 200);
	}
}
// 以某个屏幕点为中心缩放（cx/cy 为相对视口中心的偏移）
function zoomAtPoint(cx, cy, factor) {
	const next = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoomState.s * factor));
	const ratio = next / zoomState.s;
	zoomState.tx = cx * (1 - ratio) + zoomState.tx * ratio;
	zoomState.ty = cy * (1 - ratio) + zoomState.ty * ratio;
	zoomState.s = next;
	clampZoomOffset();
	applyZoom();
}
// 平移钳制：放大后不让图被拖出视野
function clampZoomOffset() {
	const img = document.getElementById("imgPreviewImg");
	if (!img) return;
	const w = img.offsetWidth,
		h = img.offsetHeight;
	const maxX = Math.max(0, (w * zoomState.s - w) / 2 + 16);
	const maxY = Math.max(0, (h * zoomState.s - h) / 2 + 16);
	zoomState.tx = Math.min(maxX, Math.max(-maxX, zoomState.tx));
	zoomState.ty = Math.min(maxY, Math.max(-maxY, zoomState.ty));
}

function isPreviewOpen() {
	const m = document.getElementById("imgPreviewMask");
	return !!m && m.style.display === "flex";
}

function initImgZoom() {
	const img = document.getElementById("imgPreviewImg");
	const mask = document.getElementById("imgPreviewMask");
	if (!img || !mask || zoomBound) return;
	zoomBound = true;
	img.style.transformOrigin = "50% 50%";
	img.style.willChange = "transform";
	img.style.touchAction = "none";
	img.style.cursor = "grab";
	img.style.userSelect = "none";

	// —— PC 滚轮：以光标位置为中心 ——
	mask.addEventListener("wheel", function(e) {
		if (!isPreviewOpen()) return;
		e.preventDefault();
		const cx = e.clientX - window.innerWidth / 2;
		const cy = e.clientY - window.innerHeight / 2;
		zoomAtPoint(cx, cy, e.deltaY < 0 ? 1.18 : 1 / 1.18);
	}, {
		passive: false
	});

	// —— 双击：放大到 2.6 倍 / 还原 ——
	img.addEventListener("dblclick", function(e) {
		e.preventDefault();
		if (zoomState.s > 1.8) {
			resetImgZoom();
		} else {
			zoomState = {
				s: 1,
				tx: 0,
				ty: 0
			};
			const cx = e.clientX - window.innerWidth / 2;
			const cy = e.clientY - window.innerHeight / 2;
			img.style.transition = "transform .2s ease";
			zoomAtPoint(cx, cy, 2.6);
			setTimeout(() => {
				img.style.transition = "";
			}, 220);
		}
	});

	// —— PC 拖拽平移 ——
	img.addEventListener("mousedown", function(e) {
		if (zoomState.s <= 1.02) return;
		e.preventDefault();
		dragging = true;
		dragStart = {
			x: e.clientX - zoomState.tx,
			y: e.clientY - zoomState.ty
		};
		img.style.cursor = "grabbing";
	});
	window.addEventListener("mousemove", function(e) {
		if (!dragging || !dragStart) return;
		zoomState.tx = e.clientX - dragStart.x;
		zoomState.ty = e.clientY - dragStart.y;
		clampZoomOffset();
		applyZoom();
	});
	window.addEventListener("mouseup", function() {
		dragging = false;
		dragStart = null;
		if (img) img.style.cursor = "grab";
	});

	// —— 手机双指捏合 / 单指平移 ——
	img.addEventListener("touchstart", function(e) {
		if (e.touches.length === 2) {
			const [a, b] = e.touches;
			pinchStartDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
			pinchStartScale = zoomState.s;
			pinchStartMid = {
				x: (a.clientX + b.clientX) / 2,
				y: (a.clientY + b.clientY) / 2
			};
			e.preventDefault();
		} else if (e.touches.length === 1 && zoomState.s > 1.02) {
			dragStart = {
				x: e.touches[0].clientX - zoomState.tx,
				y: e.touches[0].clientY - zoomState.ty
			};
			e.preventDefault();
		}
	}, {
		passive: false
	});

	img.addEventListener("touchmove", function(e) {
		if (e.touches.length === 2 && pinchStartDist > 0) {
			const [a, b] = e.touches;
			const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
			const mid = {
				x: (a.clientX + b.clientX) / 2,
				y: (a.clientY + b.clientY) / 2
			};
			const target = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, pinchStartScale * (dist / pinchStartDist)));
			const ratio = target / zoomState.s;
			const cx = pinchStartMid.x - window.innerWidth / 2;
			const cy = pinchStartMid.y - window.innerHeight / 2;
			zoomState.tx = cx * (1 - ratio) + zoomState.tx * ratio + (mid.x - pinchStartMid.x);
			zoomState.ty = cy * (1 - ratio) + zoomState.ty * ratio + (mid.y - pinchStartMid.y);
			zoomState.s = target;
			clampZoomOffset();
			applyZoom();
			e.preventDefault();
		} else if (e.touches.length === 1 && dragStart) {
			zoomState.tx = e.touches[0].clientX - dragStart.x;
			zoomState.ty = e.touches[0].clientY - dragStart.y;
			clampZoomOffset();
			applyZoom();
			e.preventDefault();
		}
	}, {
		passive: false
	});

	img.addEventListener("touchend", function(e) {
		if (e.touches.length === 0) {
			dragStart = null;
			pinchStartDist = 0;
		}
	});
}
window.resetImgZoom = resetImgZoom;
window.initImgZoom = initImgZoom;