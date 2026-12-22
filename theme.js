/* =====================================================================
   CONTENTS of theme.js
   (Ctrl+F the text in quotes to jump to a section)

    0. Navigation (current page, phone menu), e-mail links ... "Navigation: mark the current page"
    1. Dark mode: pick auto/light/dark before drawing ...... "Dark mode: decide before"
         change the default mode here ....................... "DEFAULT_MODE ="
    2. Counts in toggles, hover names for profile icons .... "details > summary .count"
    3. Auto / Light / Dark switch in the footer ............ "Auto / Light / Dark switch"
    4. Back-to-top button .................................. "Back-to-top button"
    5. Publications page: search box and filters ........... "Publications page: search box"
         tag each paper by type and year .................... "Tag every paper"
         search box and Journals/Conferences/Books chips .... "Search box and filter chips"
         magnifier next to the page title ................... "The search bar sits under"
         filtering and hiding empty headings ................ "function apply()"
         show / hide the search bar ......................... "Show / hide the search bar"
         Selected / Full List switch ........................ "Selected / Full list switch"
    6. Site-wide search (tcd.ie style) ..................... "Site search, in the style"
         magnifier button ................................... "----- The button -----"
         drop-down search bar ............................... "The search bar (drops down"
         which pages are searched (menu links) .............. "Pages to search"
         reading the pages .................................. "function load()"
         finding and ranking results ........................ "function search()"
         20 results per page, Prev / Next ................... "function render()"
         keyboard: arrows, Page Up/Down, Esc, "/" ........... "anywhere to open the search"
   ===================================================================== */

/* theme.js version 2026-12-22 (new site design with the COINLab identity) */
/* Classic look only (no Trinity style, no switch button).
   Helpers used by the pages:
   - live counts in toggles, e.g. "Show <span class="count"></span> publications"
   - hover names for icon-only profile links
   - a back-to-top button
   - on the publications page: a search box, Journals/Conferences/Books & Chapters filters,
     and a Selected / Full List switch
   - a site-wide search: a magnifier beside the menu opens a search bar (tcd.ie style)
   - colour mode: an Auto / Light / Dark switch in the footer (Auto follows the computer's setting) */

// ---------- Dark mode: decide before the page is drawn (no white flash) ----------
// Three modes: 'auto' (follow the computer's light/dark setting), 'light' and 'dark'.
// The visitor's choice is remembered in this browser. <html> gets two attributes:
//   data-mode  = the chosen mode (auto, light or dark)
//   data-theme = what is shown right now (light or dark); main.css uses this one.
(function () {
	var KEY = 'site-mode';
	var DEFAULT_MODE = 'light';   // for visitors who never chose: 'auto', 'light' or 'dark'
	var root = document.documentElement;
	var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
	function valid(m) { return m === 'auto' || m === 'light' || m === 'dark'; }
	var mode = null;
	try { mode = localStorage.getItem(KEY); } catch (e) {}
	if (!valid(mode)) mode = DEFAULT_MODE;

	function show() {
		var theme = mode === 'auto' ? (media && media.matches ? 'dark' : 'light') : mode;
		root.setAttribute('data-mode', mode);
		root.setAttribute('data-theme', theme);
		// Colour of the phone browser's address bar: matches the page, also after the switch is used.
		var meta = document.getElementById('theme-color');
		if (!meta && document.head) {
			meta = document.createElement('meta');
			meta.name = 'theme-color';
			meta.id = 'theme-color';
			document.head.insertBefore(meta, document.head.firstChild);   // first, so it wins over any others
		}
		if (meta) meta.content = theme === 'dark' ? '#0d1117' : '#ffffff';
	}
	show();
	// In Auto, follow the computer when it switches (e.g. at sunset).
	if (media) {
		if (media.addEventListener) media.addEventListener('change', show);
		else if (media.addListener) media.addListener(show);   // older Safari
	}
	// A choice made in another tab applies here too.
	window.addEventListener('storage', function (e) {
		if (e.key === KEY && valid(e.newValue)) { mode = e.newValue; show(); }
	});
	// Used by the switch in the footer.
	window.siteMode = {
		get: function () { return mode; },
		set: function (m) {
			if (!valid(m)) return;
			mode = m;
			try { localStorage.setItem(KEY, m); } catch (e) {}
			show();
		}
	};
})();
document.addEventListener('DOMContentLoaded', function () {
	// ---------- Navigation: mark the current page, open/close the menu on small screens ----------
	(function () {
		var nav = document.getElementById('layout-menu');
		if (!nav) return;
		var here = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
		var links = nav.querySelectorAll('.nav-links a');
		for (var i = 0; i < links.length; i++) {
			if ((links[i].getAttribute('href') || '').toLowerCase() === here) links[i].setAttribute('aria-current', 'page');
		}
		var tog = nav.querySelector('.nav-toggle');
		if (!tog) return;
		tog.addEventListener('click', function () {
			var open = !nav.classList.contains('open');
			nav.classList.toggle('open', open);
			tog.setAttribute('aria-expanded', open ? 'true' : 'false');
		});
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); tog.setAttribute('aria-expanded', 'false'); tog.focus(); }
		});
	})();

	// ---------- E-mail links: written as <a class="email" data-u="viet.pham" data-d="tcd.ie"></a>, built here to keep spam bots out ----------
	(function () {
		var mails = document.querySelectorAll('a.email[data-u][data-d]');
		for (var i = 0; i < mails.length; i++) {
			var addr = mails[i].getAttribute('data-u') + '@' + mails[i].getAttribute('data-d');
			mails[i].href = 'mailto:' + addr;
			if (!mails[i].textContent.trim()) mails[i].textContent = addr;
		}
	})();

	var counters = document.querySelectorAll('details > summary .count');
	for (var i = 0; i < counters.length; i++) {
		var details = counters[i].parentNode.parentNode;
		while (details && details.tagName !== 'DETAILS') details = details.parentNode;
		if (details) counters[i].textContent = details.querySelectorAll('li').length;
	}

	var icons = document.querySelectorAll('.profiles.icons-only a');
	for (var j = 0; j < icons.length; j++) {
		if (!icons[j].title) icons[j].title = icons[j].textContent.trim();
	}

	// ---------- Auto / Light / Dark switch at the end of the footer ----------
	(function () {
		if (!window.siteMode) return;
		var root = document.documentElement;
		var place = document.getElementById('footer-text') || document.getElementById('footer') ||
			document.getElementById('layout-content') || document.body;
		var group = document.createElement('span');
		group.id = 'mode-toggle';
		group.setAttribute('role', 'group');
		group.setAttribute('aria-label', 'Colour mode');
		var MODES = [
			['auto',  '<svg viewBox="0 0 16 16" width="12" height="12"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
			          '<path d="M8 1.5a6.5 6.5 0 0 1 0 13z" fill="currentColor"/></svg>', 'Auto', 'Follow your computer\u2019s light/dark setting'],
			['light', '\u2600\uFE0E', 'Light', 'Always light'],
			['dark',  '\u263E',        'Dark',  'Always dark']
		];
		var buttons = MODES.map(function (m) {
			var b = document.createElement('button');
			b.type = 'button';
			b.setAttribute('data-mode', m[0]);
			b.title = m[3];
			b.innerHTML = '<span class="mt-icon" aria-hidden="true">' + m[1] + '</span> ' + m[2];
			b.addEventListener('click', function () { window.siteMode.set(m[0]); });
			group.appendChild(b);
			return b;
		});
		function sync() {
			var cur = window.siteMode.get();
			var now = root.getAttribute('data-theme');
			buttons.forEach(function (b) {
				var on = b.getAttribute('data-mode') === cur;
				b.className = on ? 'on' : '';
				b.setAttribute('aria-pressed', on ? 'true' : 'false');
			});
			// The Auto button's tooltip says what the computer is set to right now.
			buttons[0].title = MODES[0][3] + ' (now ' + now + ')';
		}
		sync();
		// keep the buttons right, also when the computer switches by itself or another tab changes it
		new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-mode', 'data-theme'] });
		place.appendChild(group);
	})();

	// ---------- Back-to-top button (all pages) ----------
	(function () {
		var top = document.createElement('button');
		top.id = 'to-top';
		top.type = 'button';
		top.title = 'Back to top';
		top.setAttribute('aria-label', 'Back to top');
		// A drawn arrow (sharp at any size, unlike the ↑ character) inside a ring
		// that fills up as you scroll down, so it also shows how far down the page you are.
		var R = 20, C = 2 * Math.PI * R;
		top.innerHTML =
			'<svg class="tt-ring" viewBox="0 0 44 44" aria-hidden="true">' +
			'<circle class="tt-track" cx="22" cy="22" r="' + R + '"/>' +
			'<circle class="tt-bar" cx="22" cy="22" r="' + R + '" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '"/></svg>' +
			'<svg class="tt-arrow" viewBox="0 0 24 24" aria-hidden="true">' +
			'<path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/></svg>';
		document.body.appendChild(top);
		var bar = top.querySelector('.tt-bar'), ticking = false;
		function update() {
			ticking = false;
			var y = window.pageYOffset;
			var max = document.documentElement.scrollHeight - window.innerHeight;
			top.className = y > 600 ? 'show' : '';
			bar.setAttribute('stroke-dashoffset', C * (1 - (max > 0 ? Math.min(1, y / max) : 0)));
		}
		function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		update();
		top.addEventListener('click', function () {
			var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
		});
	})();

	// ---------- Publications page: search box and filters ----------
	// Runs only on pages that have Journals/Conferences sections inside <div class="pubs">.
	(function () {
		var sections = document.querySelectorAll('div.pubs');
		if (!sections.length) return;

		// Tag every paper with its type (from the nearest === Journals / === Conferences
		// heading above it, or 'book' for the == Books and == Book Chapters sections) and its year (from the == 2025 heading, or read from the
		// reference text in sections such as "2023 and Before").
		var items = [];
		var thisYear = new Date().getFullYear();
		for (var s = 0; s < sections.length; s++) {
			var nodes = sections[s].querySelectorAll('h2, h3, li');
			var secYear = null, type = 'other', h2 = '';
			for (var n = 0; n < nodes.length; n++) {
				var el = nodes[n];
				if (el.tagName === 'H2') {
					h2 = el.textContent.trim();
					var m = el.textContent.match(/^\s*(\d{4})/);
					var multi = /before|earlier/i.test(el.textContent);
					secYear = m && !multi ? +m[1] : null;
					type = /\bbook/i.test(el.textContent) ? 'book' : 'other';   // Books, Book Chapters
				} else if (el.tagName === 'H3') {
					type = /journal/i.test(el.textContent) ? 'journal'
					     : /conference/i.test(el.textContent) ? 'conf' : 'other';
				} else if (el.parentNode && el.parentNode.tagName === 'OL') {
					var year = secYear;
					if (!year) {
						var ys = el.textContent.match(/\b(19[89]\d|20\d\d)\b/g) || [];
						for (var k = ys.length - 1; k >= 0; k--) {
							if (+ys[k] <= thisYear + 1) { year = +ys[k]; break; }
						}
					}
					var selTag = el.querySelector('.sel');
					items.push({ li: el, type: type, year: year, h2: h2, sel: !!selTag, text: el.textContent.toLowerCase(),
						// one or more topics, separated by ";" e.g. data-topic="Federated Learning; Machine Unlearning"
						topics: selTag ? (selTag.getAttribute('data-topic') || '').split(';').map(function (x) { return x.trim(); }).filter(Boolean) : [],
						group: type === 'book' ? (/chapter/i.test(h2) ? 'chapter' : 'book') : type });
				}
			}
		}
		var papers = items.filter(function (it) { return it.type !== 'other'; });
		if (!papers.length) return;
		// Papers marked {{<span class="sel"></span>}} make up the "Selected" view.
		var hasSel = items.some(function (it) { return it.sel; });

		var box = document.createElement('div');
		box.className = 'pubtools';

		// ----- Search box and filter chips -----
		var html = '<div class="pubfilter">' +
			'<input type="search" class="pubsearch" placeholder="Search" aria-label="Search publications">' +
			'<span class="pubchips" role="group" aria-label="Filter by type">' +
			'<button type="button" class="chip on" data-type="all">All</button>' +
			'<button type="button" class="chip" data-type="journal">Journals</button>' +
			'<button type="button" class="chip" data-type="conf">Conferences</button>' +
			'<button type="button" class="chip" data-type="book">Books &amp; Chapters</button></span>' +
			'<span class="pubcount" aria-live="polite"></span></div>';
		box.innerHTML = html;

		// The search bar sits under the page title, hidden until the magnifier
		// next to the title is clicked.
		var title = document.querySelector('#toptitle h1');
		var toggle = null;
		if (title) {
			var host = document.querySelector('#layout-content .wrap') || sections[0].parentNode;
			host.insertBefore(box, host.firstChild);
			box.hidden = true;
			box.id = 'pubsearch-box';
			toggle = document.createElement('button');
			toggle.type = 'button';
			toggle.className = 'pub-toggle';
			toggle.title = 'Search publications';
			toggle.setAttribute('aria-label', 'Search publications');
			toggle.setAttribute('aria-expanded', 'false');
			toggle.setAttribute('aria-controls', 'pubsearch-box');
			toggle.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">' +
				'<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/>' +
				'<line x1="15.5" y1="15.5" x2="21" y2="21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
			title.appendChild(toggle);
		} else {
			sections[0].parentNode.insertBefore(box, sections[0]);
		}

		// ----- Selected / Full list switch (only if some papers are marked .sel) -----
		// Opens on Selected. publication.html#all, or a "Jump to" link such as #y2025,
		// opens the full list.
		function wantAll() {
			var h = window.location.hash.slice(1);
			if (/^all\b/i.test(h)) return true;
			var el = null;
			try { el = h && document.getElementById(decodeURIComponent(h)); } catch (err) {}
			return !!(el && el.closest && el.closest('div.pubs'));
		}
		var view = null;
		if (hasSel) {
			view = document.createElement('div');
			view.className = 'pubview';
			view.setAttribute('role', 'group');
			view.setAttribute('aria-label', 'Which publications to show');
			view.innerHTML =
				'<button type="button" data-view="sel">Selected Publications</button>' +
				'<button type="button" data-view="all">Full Publications</button>';
			box.parentNode.insertBefore(view, box);
		}
		var jump = document.querySelector('.jump');   // the "Jump to:" line: shown with the Full List only

		// Build the "Jump to:" line from the == headings, so a new section (e.g. == 2027) is added by itself.
		// A section without an id gets one: == 2027 -> #y2027, == Book Chapters -> #book-chapters.
		if (jump) {
			var links = [];
			for (var js = 0; js < sections.length; js++) {
				var heads = sections[js].querySelectorAll('h2');
				for (var jh = 0; jh < heads.length; jh++) {
					var label = heads[jh].textContent.replace(/\s+/g, ' ').trim();
					if (!label) continue;
					var target = jh === 0 ? sections[js] : heads[jh];   // first heading: link to its section
					if (!target.id) {
						var yr = label.match(/^(\d{4})/);
						var slug = yr ? 'y' + yr[1] : label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
						if (slug && !document.getElementById(slug)) target.id = slug;
					}
					if (target.id) links.push({ id: target.id, label: label });
				}
			}
			if (links.length) {
				jump.textContent = 'Jump to: ';
				links.forEach(function (l, i) {
					if (i) jump.appendChild(document.createTextNode(' '));
					var a = document.createElement('a');
					a.href = '#' + l.id;
					a.textContent = l.label;
					jump.appendChild(a);
				});
			}
		}

		// The Selected view is its own list, grouped by topic instead of by year
		// (newest first in each group, as in the full list).
		// Topic of a paper: {{<span class="sel" data-topic="Machine Unlearning"></span>}} in publication.jemdoc;
		// for two topics: data-topic="Federated Learning; Machine Unlearning" (the paper is listed under both).
		// Order of the topic headings (a topic not listed here comes after these, in page order):
		var SEL_TOPICS = ['Federated Learning & Multi-Agent Systems', 'Machine Unlearning', 'Edge Computing', 'Network AI & Security'];
		var selBox = null, selGroups = [];
		if (hasSel) {
			var chosen = items.filter(function (it) { return it.sel; });
			var order = [];   // [heading, papers]
			function addGroup(name, its) { if (its.length) order.push([name, its]); }
			// Books first (books without a topic)
			function has(it, tp) { return it.topics.some(function (x) { return x.toLowerCase() === tp.toLowerCase(); }); }
			addGroup('Books', chosen.filter(function (it) { return !it.topics.length && it.group === 'book'; }));
			// then the topics, in the order above, then any other topic used
			var topics = SEL_TOPICS.slice();
			chosen.forEach(function (it) {
				it.topics.forEach(function (tp) {
					if (topics.map(function (x) { return x.toLowerCase(); }).indexOf(tp.toLowerCase()) < 0) topics.push(tp);
				});
			});
			topics.forEach(function (tp) {
				addGroup(tp, chosen.filter(function (it) { return has(it, tp); }));
			});
			// selected papers without a topic
			addGroup('Book Chapters', chosen.filter(function (it) { return !it.topics.length && it.group === 'chapter'; }));
			addGroup('Other', chosen.filter(function (it) { return !it.topics.length && it.group !== 'book' && it.group !== 'chapter'; }));

			selBox = document.createElement('div');
			selBox.className = 'pubs pubsel';
			order.forEach(function (g) {
				var wrap = document.createElement('div');
				var head = document.createElement('h2');
				head.textContent = g[0];
				var list = document.createElement('ol');
				var copies = g[1].map(function (it) {
					var copy = it.li.cloneNode(true);
					copy.style.display = '';
					list.appendChild(copy);
					return { li: copy, type: it.type };
				});
				wrap.appendChild(head);
				wrap.appendChild(list);
				selBox.appendChild(wrap);
				selGroups.push({ el: wrap, copies: copies });
			});
			sections[0].parentNode.insertBefore(selBox, sections[0]);
		}

		var input = box.querySelector('.pubsearch');
		var count = box.querySelector('.pubcount');
		var state = { q: '', type: 'all', sel: hasSel && !wantAll() };
		var details = document.querySelectorAll('div.pubs details');
		var wasOpen = [];
		for (var d = 0; d < details.length; d++) wasOpen.push(details[d].open);

		var tucked = [];   // things hidden together with an empty == heading (e.g. a book cover)
		function apply() {
			// Search text always looks through the full list.
			var selOnly = state.sel && !state.q;
			tucked.forEach(function (el) { el.style.display = ''; });
			tucked = [];
			if (selBox) selBox.style.display = selOnly ? '' : 'none';
			if (selOnly) {
				// Selected view: the topic list only (the Journals / Conferences / Books chips filter it)
				selGroups.forEach(function (g) {
					var any = false;
					g.copies.forEach(function (c) {
						var ok = state.type === 'all' || c.type === state.type;
						c.li.style.display = ok ? '' : 'none';
						if (ok) any = true;
					});
					g.el.style.display = any ? '' : 'none';
				});
				for (var s0 = 0; s0 < sections.length; s0++) sections[s0].style.display = 'none';
				count.textContent = '';
				syncView();
				return;
			}
			var active = state.q || state.type !== 'all';
			var words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
			var shown = 0;
			items.forEach(function (it) {
				var ok = (state.type === 'all' || it.type === state.type) &&
					words.every(function (w) { return it.text.indexOf(w) !== -1; });
				it.li.style.display = ok ? '' : 'none';
				if (ok && it.type !== 'other') shown++;
			});
			// Hide headings (== and ===) and sections that have nothing left to show.
			for (var s = 0; s < sections.length; s++) {
				var sec = sections[s];
				var seq = sec.querySelectorAll('h2, h3, ol > li');   // in page order
				for (var i = 0; i < seq.length; i++) {
					var rank = seq[i].tagName === 'H2' ? 2 : seq[i].tagName === 'H3' ? 3 : 0;
					if (!rank) continue;
					var vis = false;
					for (var j = i + 1; j < seq.length; j++) {
						var r = seq[j].tagName === 'H2' ? 2 : seq[j].tagName === 'H3' ? 3 : 0;
						if (r && r <= rank) break;
						if (!r && seq[j].style.display !== 'none') { vis = true; break; }
					}
					var hide = active && !vis;
					seq[i].style.display = hide ? 'none' : '';
					if (hide && rank === 2) {
						// also hide what sits under it until the next == heading (cover images, notes)
						for (var x = seq[i].nextElementSibling; x && x.tagName !== 'H2'; x = x.nextElementSibling) {
							if (x.style.display !== 'none') { x.style.display = 'none'; tucked.push(x); }
						}
					}
				}
				sec.style.display = !active || hasVisible(sec) ? '' : 'none';
			}
			// Open the "2023 and earlier" toggle while filtering, restore it after.
			for (var d = 0; d < details.length; d++) {
				details[d].open = active ? true : wasOpen[d];
				details[d].style.display = active && !hasVisible(details[d]) ? 'none' : '';
			}
			count.textContent = state.q ? shown + ' of ' + papers.length + ' papers' : '';   // only while there is search text
			syncView();
		}
		function syncView() {
			// Text for one view only: {{<div class="sel-only">}} ... {{</div>}} and {{<div class="full-only">}} ... {{</div>}}
			var selView = !!view && state.sel;
			var only = document.querySelectorAll('.sel-only, .full-only');
			for (var o = 0; o < only.length; o++) {
				var forSel = only[o].classList.contains('sel-only');
				only[o].style.display = forSel === selView ? '' : 'none';
			}
			if (view) {
				var bs = view.querySelectorAll('button');
				for (var b = 0; b < bs.length; b++) {
					var on = (bs[b].getAttribute('data-view') === 'sel') === state.sel;
					bs[b].className = on ? 'on' : '';
					bs[b].setAttribute('aria-pressed', on ? 'true' : 'false');
				}
				view.classList.toggle('searching', !!state.q);   // while searching, the full list is used
				if (jump) jump.style.display = state.sel ? 'none' : '';
			}
		}
		if (view) {
			view.addEventListener('click', function (e) {
				var b = e.target.closest('button');
				if (!b) return;
				state.sel = b.getAttribute('data-view') === 'sel';
				// keep the choice in the address, so the full list can be linked or bookmarked
				try { history.replaceState(null, '', state.sel ? window.location.pathname + window.location.search : '#all'); } catch (err) {}
				apply();
			});
			window.addEventListener('hashchange', function () {
				state.sel = !wantAll();
				apply();
				// the target may only now be visible, so scroll to it again
				var h = window.location.hash.slice(1), el = null;
				try { el = h && !/^all\b/i.test(h) && document.getElementById(decodeURIComponent(h)); } catch (err) {}
				if (el) el.scrollIntoView();
			});
		}
		function hasVisible(root) {
			var lis = root.querySelectorAll('ol > li');
			for (var i = 0; i < lis.length; i++) if (lis[i].style.display !== 'none') return true;
			return false;
		}

		var timer;
		input.addEventListener('input', function () {
			clearTimeout(timer);
			timer = setTimeout(function () { state.q = input.value.trim(); apply(); }, 120);
		});
		box.querySelector('.pubchips').addEventListener('click', function (e) {
			var b = e.target.closest('.chip');
			if (!b) return;
			state.type = b.getAttribute('data-type');
			var chips = this.querySelectorAll('.chip');
			for (var i = 0; i < chips.length; i++) chips[i].className = 'chip' + (chips[i] === b ? ' on' : '');
			apply();
		});
		// Show / hide the search bar. Hiding it also clears the search and filters.
		function setOpen(open) {
			box.hidden = !open;
			toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
			toggle.classList.toggle('on', open);
			if (open) { input.focus(); return; }
			input.value = '';
			state.q = '';
			state.type = 'all';
			var chips = box.querySelectorAll('.pubchips .chip');
			for (var i = 0; i < chips.length; i++) chips[i].className = 'chip' + (i === 0 ? ' on' : '');
			apply();
		}
		if (toggle) {
			toggle.addEventListener('click', function () { setOpen(box.hidden); });
			input.addEventListener('keydown', function (e) {
				if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); toggle.focus(); }
			});
		}

		apply();
		// A link such as publication.html#y2027: the id may have been added just now, so scroll to it.
		if (window.location.hash && !/^#all\b/i.test(window.location.hash)) {
			var startAt = null;
			try { startAt = document.getElementById(decodeURIComponent(window.location.hash.slice(1))); } catch (err) {}
			if (startAt) startAt.scrollIntoView();
		}
	})();

	// ---------- Site search, in the style of tcd.ie ----------
	// A magnifier button beside the menu opens a search bar
	// across the top of the page; results appear underneath it.
	// The first search reads the pages listed in the menu and searches their
	// text in the browser, so there is no index file to maintain.
	(function () {
		var menu = document.getElementById('layout-menu');
		if (!menu || !window.fetch || !window.DOMParser) return;

		var ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">' +
			'<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/>' +
			'<line x1="15.5" y1="15.5" x2="21" y2="21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

		// ----- The button -----
		var btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'ss-open-btn';
		btn.setAttribute('aria-expanded', 'false');
		btn.setAttribute('aria-controls', 'site-search');
		btn.title = 'Search this site (press /)';
		btn.setAttribute('aria-label', 'Search this site');
		btn.innerHTML = ICON;
		// The magnifier sits in the navigation bar (or at the top right if the bar has no slot)
		var slot = document.getElementById('ss-slot');
		(slot || document.body).appendChild(btn);

		// ----- The search bar (drops down from the top) -----
		var bar = document.createElement('div');
		bar.id = 'site-search';
		bar.className = 'ss-bar';
		bar.setAttribute('role', 'dialog');
		bar.setAttribute('aria-label', 'Search this site');
		bar.hidden = true;
		bar.innerHTML =
			'<div class="ss-inner">' +
			'<form class="ss-form" role="search">' +
			'<span class="ss-field">' +
			'<input type="search" id="site-search-input" placeholder="Search" aria-label="Search" autocomplete="off" ' +
			'role="combobox" aria-expanded="false" aria-controls="site-search-results">' +
			'<button type="submit" class="ss-go" aria-label="Search" title="Search">' + ICON + '</button></span>' +
			'<button type="button" class="ss-close" aria-label="Close search">×<span class="ss-close-label"> Close</span></button>' +
			'</form>' +
			'<div id="site-search-results" role="listbox"></div>' +
			'</div>';
		var shade = document.createElement('div');
		shade.className = 'ss-shade';
		shade.hidden = true;
		document.body.appendChild(shade);
		document.body.appendChild(bar);

		var input = bar.querySelector('input');
		var panel = bar.querySelector('#site-search-results');

		function openBar() {
			bar.hidden = false;
			shade.hidden = false;
			// next frame, so the slide-down animation runs
			requestAnimationFrame(function () { bar.classList.add('show'); shade.classList.add('show'); });
			btn.setAttribute('aria-expanded', 'true');
			input.focus();
			load();
			if (input.value.trim().length >= 2) search();
		}
		function closeBar() {
			bar.classList.remove('show');
			shade.classList.remove('show');
			btn.setAttribute('aria-expanded', 'false');
			setTimeout(function () { bar.hidden = true; shade.hidden = true; }, 200);
			btn.focus();
		}
		btn.addEventListener('click', function () { bar.hidden ? openBar() : closeBar(); });
		bar.querySelector('.ss-close').addEventListener('click', closeBar);
		shade.addEventListener('click', closeBar);
		bar.querySelector('.ss-form').addEventListener('submit', function (e) {
			e.preventDefault();
			var items = panel.querySelectorAll('.ss-item');
			var go = active >= 0 ? items[active] : null;   // Enter on a highlighted result opens it
			if (go) window.location.href = go.href; else search();
		});

		// ----- Pages to search = the pages in the menu -----
		// Works with relative links (publication.html) and full links
		// (https://www.scss.tcd.ie/viet.pham/publication.html). Full links are
		// read from the address the visitor is on, so http/https or www/no-www
		// differences don't block them.
		var pages = [], seen = {};
		var links = menu.querySelectorAll('a[href]');
		for (var i = 0; i < links.length; i++) {
			var raw = links[i].getAttribute('href') || '';
			if (/^(javascript|mailto|tel):/i.test(raw)) continue;
			var u;
			try { u = new URL(links[i].href, window.location.href); } catch (err) { continue; }
			if (!/^https?:$/.test(u.protocol) || !/\.html?$/i.test(u.pathname)) continue;
			if (u.hostname.replace(/^www\./, '') !== window.location.hostname.replace(/^www\./, '')) continue;
			// Pages in the same folder as this one are read from this folder, even if
			// the menu spells it differently (e.g. /viet.pham/ vs /Viet.Pham/).
			var here = window.location.pathname.replace(/[^\/]*$/, '');
			var dir = u.pathname.replace(/[^\/]*$/, '');
			var file = u.pathname.slice(dir.length);
			var url = window.location.origin + (dir.toLowerCase() === here.toLowerCase() ? here : dir) + file;
			if (seen[url]) continue;
			seen[url] = true;
			pages.push({ href: url, name: links[i].textContent.replace(/\s+/g, ' ').trim() });
		}

		var blocks = null, loading = null, failed = [];
		var thisUrl = window.location.origin + window.location.pathname;
		function index(root, page) {
			var drop = root.querySelectorAll('script, style, #footer, .pubtools, .pubview, .pubsel');
			for (var d = 0; d < drop.length; d++) drop[d].parentNode.removeChild(drop[d]);
			var heading = '';
			var els = root.querySelectorAll('h1, h2, h3, h4, p, li, td, dt, dd, summary');
			for (var e = 0; e < els.length; e++) {
				var el = els[e], isH = /^H\d$/.test(el.tagName);
				if (isH) heading = el.textContent.trim();
				if (el.tagName === 'P' && el.closest('li')) continue;   // the list item is indexed instead
				var text = el.textContent.replace(/\s+/g, ' ').trim();
				if (text.length < 3) continue;
				blocks.push({ page: page, heading: isH ? '' : heading, isHeading: isH, text: text, lower: text.toLowerCase() });
			}
		}
		function load() {
			if (loading) return loading;
			var others = pages.filter(function (pg) { return pg.href.toLowerCase() !== thisUrl.toLowerCase(); });
			var self = pages.filter(function (pg) { return pg.href.toLowerCase() === thisUrl.toLowerCase(); })[0] ||
				{ href: thisUrl, name: document.title };
			loading = Promise.all(others.map(function (pg) {
				return fetch(pg.href, { credentials: 'same-origin' })
					.then(function (r) {
						if (!r.ok) { failed.push(pg.name + ' (' + r.status + ')'); return ''; }
						return r.text();
					})
					.then(function (html) { return { page: pg, html: html }; })
					.catch(function (err) { failed.push(pg.name + ' (' + err.message + ')'); return { page: pg, html: '' }; });
			})).then(function (res) {
				blocks = [];
				// This page is read straight from the screen, so it is always searchable.
				var live = document.getElementById('layout-content');
				if (live) index(live.cloneNode(true), self);
				var parser = new DOMParser();
				res.forEach(function (r) {
					if (!r.html) return;
					var doc = parser.parseFromString(r.html, 'text/html');
					index(doc.getElementById('layout-content') || doc.body, r.page);
				});
				if (failed.length && window.console) console.warn('Site search could not read: ' + failed.join(', '));
			});
			return loading;
		}

		function esc(s) {
			return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
		}
		function snippet(text, words) {
			var at = text.toLowerCase().indexOf(words[0]);
			var start = Math.max(0, at - 60), end = Math.min(text.length, at + 140);
			var s = esc((start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : ''));
			words.forEach(function (w) {
				s = s.replace(new RegExp('(' + esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>');
			});
			return s;
		}
		function linkFor(b, words) {
			// Opens the page at the matching text (highlighted in Chrome, Edge and Safari).
			var at = b.lower.indexOf(words[0]);
			var piece = b.text.slice(at, at + Math.max(words[0].length, 40)).split(' ').slice(0, 6).join(' ').trim();
			return b.page.href + '#all:~:text=' + encodeURIComponent(piece).replace(/-/g, '%2D');   // #all: open the full publication list
		}

		var active = -1, PER_PAGE = 20, page = 0, found = [], foundWords = [], warnHtml = '';
		function search() {
			var q = input.value.trim().toLowerCase();
			if (q.length < 2) { panel.innerHTML = ''; input.setAttribute('aria-expanded', 'false'); return; }
			var words = q.split(/\s+/).filter(Boolean);
			if (!blocks) {
				panel.innerHTML = '<div class="ss-note">Searching\u2026</div>';
				load().then(search);
				return;
			}
			var results = [];
			blocks.forEach(function (b) {
				for (var w = 0; w < words.length; w++) if (b.lower.indexOf(words[w]) === -1) return;
				results.push({ b: b, score: (b.isHeading ? 5 : 0) + (b.lower.indexOf(q) !== -1 ? 3 : 0) - b.text.length / 2000 });
			});
			results.sort(function (a, c) { return c.score - a.score; });
			// Merge identical lines on the same page (e.g. the same note under several people).
			var merged = [], byKey = {};
			results.forEach(function (r) {
				var key = r.b.page.href + '|' + r.b.heading + '|' + r.b.text;
				if (byKey[key]) { byKey[key].times++; return; }
				r.times = 1;
				byKey[key] = r;
				merged.push(r);
			});
			found = merged;
			foundWords = words;
			page = 0;
			input.setAttribute('aria-expanded', 'true');
			warnHtml = '';
			if (window.location.protocol === 'file:') {
				warnHtml = '<div class="ss-note ss-warn">Only this page can be searched when the files are opened from your computer. The whole site is searched once it is on the web server.</div>';
			} else if (failed.length) {
				warnHtml = '<div class="ss-note ss-warn">Some pages could not be searched: ' + esc(failed.join(', ')) + '</div>';
			}
			if (!found.length) {
				panel.innerHTML = warnHtml + '<div class="ss-note">No results for \u201c' + esc(input.value.trim()) + '\u201d</div>';
				return;
			}
			render();
		}
		// Show one page of 20 results, with Prev / Next when there are more.
		function render() {
			var total = found.length, pages = Math.ceil(total / PER_PAGE);
			var from = page * PER_PAGE, to = Math.min(total, from + PER_PAGE);
			active = -1;
			input.removeAttribute('aria-activedescendant');
			var html = warnHtml + '<div class="ss-note">' +
				(pages > 1 ? 'Showing ' + (from + 1) + '\u2013' + to + ' of ' : '') +
				total + ' result' + (total === 1 ? '' : 's') + '</div>';
			found.slice(from, to).forEach(function (r, i) {
				var b = r.b;
				html += '<a class="ss-item" role="option" id="ss-opt-' + i + '" href="' + esc(linkFor(b, foundWords)) + '">' +
					'<span class="ss-page">' + esc(b.page.name) + (b.heading ? ' \u203a ' + esc(b.heading) : '') + '</span>' +
					'<span class="ss-text">' + snippet(b.text, foundWords) + '</span>' +
					(r.times > 1 ? '<span class="ss-times">appears ' + r.times + ' times on this page</span>' : '') + '</a>';
			});
			if (pages > 1) {
				html += '<div class="ss-pager">' +
					'<button type="button" class="ss-prev"' + (page === 0 ? ' disabled' : '') + '>\u2039 Prev</button>' +
					'<span class="ss-pageno">Page ' + (page + 1) + ' of ' + pages + '</span>' +
					'<button type="button" class="ss-next"' + (page >= pages - 1 ? ' disabled' : '') + '>Next \u203a</button></div>';
			}
			panel.innerHTML = html;
			panel.scrollTop = 0;
		}
		panel.addEventListener('click', function (e) {
			var b = e.target.closest('.ss-prev, .ss-next');
			if (!b || b.disabled) return;
			page += b.classList.contains('ss-next') ? 1 : -1;
			render();
			var again = panel.querySelector(b.classList.contains('ss-next') ? '.ss-next' : '.ss-prev');
			(again && !again.disabled ? again : input).focus();
		});
		function move(step) {
			var items = panel.querySelectorAll('.ss-item');
			if (!items.length) return;
			if (active >= 0) items[active].classList.remove('on');
			active = (active + step + items.length) % items.length;
			items[active].classList.add('on');
			items[active].scrollIntoView({ block: 'nearest' });
			input.setAttribute('aria-activedescendant', items[active].id);
		}

		var t;
		input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(search, 120); });
		input.addEventListener('keydown', function (e) {
			if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
			else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
			else if (e.key === 'PageDown' && (page + 1) * PER_PAGE < found.length) { e.preventDefault(); page++; render(); }
			else if (e.key === 'PageUp' && page > 0) { e.preventDefault(); page--; render(); }
		});
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && !bar.hidden) { closeBar(); return; }
			// Press "/" anywhere to open the search.
			if (e.key === '/' && bar.hidden && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
				e.preventDefault();
				openBar();
			}
		});
	})();
});