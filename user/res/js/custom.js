(() => {
	// Same key as youtubeApiKey in default-config.json. A search costs 100 of its 10000 daily quota units.
	const API_KEY = "AIzaSyDTk1OPRI9cDkAK_BKsBcv10DQCHse-QaA";
	const SEARCH_URL = "https://www.googleapis.com/youtube/v3/search";

	const panel = document.querySelector("#addfromurl .collapse-list");
	const urlInput = document.querySelector("#mediaurl");
	const queueLast = document.querySelector("#queue_end");
	if (!panel || !urlInput || !queueLast) return;

	const style = document.createElement("style");
	style.textContent = `
		#ytsearch-row { display: flex; gap: .5rem; }
		#ytsearch-input { flex: 1; }
		#ytsearch-results { display: flex; flex-direction: column; gap: .25rem; max-height: 22rem; overflow-y: auto; }
		#ytsearch-results:empty { display: none; }
		/* #id needed: the app's button:not(:first-child) margin outranks a single class */
		#ytsearch-results .ytsearch-item { display: flex; margin: 0; align-items: center; gap: .75rem; padding: .25rem; text-align: left; background: transparent; border: 1px solid var(--border); cursor: pointer; }
		.ytsearch-item:hover { border-color: var(--accent); }
		.ytsearch-item img { width: 6rem; height: 3.375rem; object-fit: cover; flex-shrink: 0; }
		.ytsearch-title { color: var(--foreground); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
		.ytsearch-channel { color: var(--midground); font-size: .85em; }
		.ytsearch-status { color: var(--midground); }
	`;
	document.head.appendChild(style);

	// A form, so the browser decides when Enter submits: IME keyboards (Telex) use Enter to finish a word first
	const row = document.createElement("form");
	row.id = "ytsearch-row";
	const input = document.createElement("input");
	input.id = "ytsearch-input";
	input.type = "text";
	input.placeholder = "Tìm trên YouTube";
	input.autocomplete = "off";
	input.autocapitalize = "off";
	input.enterKeyHint = "search";
	const button = document.createElement("button");
	button.id = "ytsearch-btn";
	button.textContent = "Tìm";
	row.append(input, button);

	const results = document.createElement("div");
	results.id = "ytsearch-results";
	panel.prepend(row, results);

	const panelBox = document.querySelector("#addfromurl");
	// The app gives #addfromurl a fixed pixel height with overflow hidden, so new content is cut off until the height is set again
	function showResults(...nodes) {
		results.replaceChildren(...nodes);
		if (panelBox.classList.contains("collapse")) return;
		const margins = parseFloat(getComputedStyle(panel).marginTop) + parseFloat(getComputedStyle(panel).marginBottom);
		panelBox.style.height = `${panel.offsetHeight + margins}px`;
	}

	function showStatus(text) {
		const el = document.createElement("div");
		el.className = "ytsearch-status";
		el.textContent = text;
		showResults(el);
	}

	function decodeEntities(text) {
		const el = document.createElement("textarea");
		el.innerHTML = text;
		return el.value;
	}

	function renderItem(item) {
		const el = document.createElement("button");
		el.className = "ytsearch-item";
		const thumb = document.createElement("img");
		thumb.src = item.snippet.thumbnails.medium.url;
		thumb.alt = "";
		const text = document.createElement("div");
		const title = document.createElement("div");
		title.className = "ytsearch-title";
		title.textContent = decodeEntities(item.snippet.title);
		const channel = document.createElement("div");
		channel.className = "ytsearch-channel";
		channel.textContent = decodeEntities(item.snippet.channelTitle);
		text.append(title, channel);
		el.append(thumb, text);
		el.onclick = () => {
			urlInput.value = `https://www.youtube.com/watch?v=${item.id.videoId}`;
			queueLast.click();
			showResults();
			input.value = "";
		};
		return el;
	}

	let lastRequest = 0;
	async function search() {
		const query = input.value.trim();
		if (!query) return;
		const request = ++lastRequest;
		showStatus("Đang tìm...");
		const params = new URLSearchParams({
			part: "snippet",
			type: "video",
			videoEmbeddable: "true",
			maxResults: "10",
			regionCode: "VN",
			relevanceLanguage: "vi",
			q: query,
			key: API_KEY
		});
		try {
			const response = await fetch(`${SEARCH_URL}?${params}`);
			const data = await response.json();
			if (request != lastRequest) return;
			if (data.error) {
				const outOfQuota = response.status == 429 || /quota/i.test(data.error.message);
				return showStatus(outOfQuota ? "Hết lượt tìm kiếm hôm nay, dán link YouTube vào ô bên dưới" : `Lỗi YouTube: ${data.error.message}`);
			}
			if (!data.items.length) return showStatus("Không có kết quả");
			showResults(...data.items.map(renderItem));
			if (matchMedia("(pointer: coarse)").matches) {
				// Close the on-screen keyboard, which covers the results; scroll only after the page has grown back
				input.blur();
				setTimeout(() => row.scrollIntoView({block: "start"}), 300);
			}
		} catch (e) {
			if (request == lastRequest) showStatus("Không kết nối được YouTube");
		}
	}

	const toggle = document.querySelector("#showmediaurl");
	// The app focuses #mediaurl when the panel opens; take focus after it so typing starts a search
	if (toggle) toggle.addEventListener("click", () => setTimeout(() => input.focus(), 100));

	row.onsubmit = e => {
		e.preventDefault();
		search();
	};
})();
