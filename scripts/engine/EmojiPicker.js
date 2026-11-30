/**********************
EmojiPicker

A small popup for choosing an emoji by browsing categories or searching
by (Czech) name. Opens next to a text input; clicking an emoji writes it
into that input and fires the input's normal "input" handler.

Data: window.EMOJI_PICKER_DATA (scripts/data/emoji-data.js)
***********************/

(function(exports){

	var EmojiPicker = exports.EmojiPicker = {};

	var popup, searchInput, grid, currentInput, currentOnPick;
	var prepared = false;

	// Fold a string for diacritic-insensitive search ("liska" matches "liška").
	function fold(s){
		return (s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
	}

	// Prepare the data once: precompute a folded search blob per emoji.
	function prepareData(){
		if(prepared) return;
		var data = window.EMOJI_PICKER_DATA;
		if(!data) return;
		data.emojis.forEach(function(e){ e._f = fold(e.n + " " + e.k); });
		prepared = true;
	}

	// Build the popup DOM once.
	function build(){
		if(popup) return;

		popup = document.createElement("div");
		popup.className = "emoji_picker";

		searchInput = document.createElement("input");
		searchInput.type = "text";
		searchInput.className = "emoji_picker_search";
		searchInput.placeholder = "Hledat emoji…";
		searchInput.oninput = function(){ render(searchInput.value); };
		searchInput.onkeydown = function(ev){ if(ev.key=="Escape") EmojiPicker.close(); };
		popup.appendChild(searchInput);

		grid = document.createElement("div");
		grid.className = "emoji_picker_grid";
		popup.appendChild(grid);

		// Clicking an emoji (event delegation)
		grid.addEventListener("mousedown", function(ev){
			var item = ev.target.closest(".emoji_picker_item");
			if(!item) return;
			ev.preventDefault(); // keep focus; don't blur the icon input
			pick(item.getAttribute("data-e"));
		});

		document.body.appendChild(popup);
	}

	// Render the grid for a given query ("" = browse all, grouped).
	function render(query){
		var data = window.EMOJI_PICKER_DATA;
		grid.innerHTML = "";
		var q = fold(query.trim());

		if(q){
			var matches = data.emojis.filter(function(e){ return e._f.indexOf(q) !== -1; });
			if(matches.length === 0){
				var none = document.createElement("div");
				none.className = "emoji_picker_empty";
				none.textContent = "Nic nenalezeno";
				grid.appendChild(none);
				return;
			}
			appendItems(matches);
		}else{
			data.groups.forEach(function(g){
				var header = document.createElement("div");
				header.className = "emoji_picker_cat";
				header.textContent = g.n;
				grid.appendChild(header);
				appendItems(data.emojis.filter(function(e){ return e.g === g.i; }));
			});
		}
	}

	function appendItems(list){
		var row = document.createElement("div");
		row.className = "emoji_picker_row";
		var frag = document.createDocumentFragment();
		list.forEach(function(e){
			var span = document.createElement("span");
			span.className = "emoji_picker_item";
			span.setAttribute("data-e", e.e);
			span.setAttribute("title", e.n);
			span.textContent = e.e;
			frag.appendChild(span);
		});
		row.appendChild(frag);
		grid.appendChild(row);
	}

	function pick(emoji){
		if(currentInput){
			currentInput.value = emoji;
			// Fire the input's own handler so the model + headers update.
			if(currentInput.oninput) currentInput.oninput();
			else currentInput.dispatchEvent(new Event("input"));
		}
		if(currentOnPick) currentOnPick(emoji);
		EmojiPicker.close();
	}

	// Position the popup near the input, flipping above if there's no room below.
	function position(input){
		var r = input.getBoundingClientRect();
		var pw = popup.offsetWidth, ph = popup.offsetHeight;
		var margin = 6;

		var left = r.left;
		if(left + pw > window.innerWidth - margin) left = window.innerWidth - pw - margin;
		if(left < margin) left = margin;

		var top = r.bottom + margin;
		if(top + ph > window.innerHeight - margin && r.top - margin - ph > 0){
			top = r.top - margin - ph; // flip above
		}
		if(top < margin) top = margin;

		popup.style.left = Math.round(left) + "px";
		popup.style.top = Math.round(top) + "px";
	}

	// --- Public API ---

	EmojiPicker.open = function(input, onPick){
		if(!window.EMOJI_PICKER_DATA) return; // data missing: leave the input as a plain field
		prepareData();
		build();

		// Already open on this input? Keep it open (don't steal focus or reset).
		if(popup.classList.contains("open") && currentInput === input) return;

		currentInput = input;
		currentOnPick = onPick || null;
		searchInput.value = "";
		render("");
		popup.classList.add("open");
		position(input);
		grid.scrollTop = 0;
		// Note: focus is intentionally left on the caller's field so students can
		// keep typing their own symbol. Click the search box to search by name.
	};

	EmojiPicker.close = function(){
		if(!popup || !popup.classList.contains("open")) return;
		popup.classList.remove("open");
		currentInput = null;
		currentOnPick = null;
	};

	EmojiPicker.isOpen = function(){
		return !!(popup && popup.classList.contains("open"));
	};

	// Close on outside click, Esc, scroll, or resize.
	document.addEventListener("mousedown", function(ev){
		if(!EmojiPicker.isOpen()) return;
		if(popup.contains(ev.target)) return;
		if(currentInput && (ev.target === currentInput)) return; // the input's own handler toggles
		EmojiPicker.close();
	});
	document.addEventListener("keydown", function(ev){
		if(ev.key=="Escape") EmojiPicker.close();
	});
	window.addEventListener("resize", function(){ EmojiPicker.close(); });
	// Capture-phase scroll: close only when something OUTSIDE the picker scrolls
	// (e.g. the editor panel, which would detach the popup). Scrolling the
	// picker's own emoji grid must NOT close it.
	window.addEventListener("scroll", function(ev){
		if(!EmojiPicker.isOpen()) return;
		if(popup && popup.contains(ev.target)) return;
		EmojiPicker.close();
	}, true);

})(window);
