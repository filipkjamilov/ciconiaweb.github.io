(function () {
	'use strict';

	var AIRBNB_LISTING_URL = 'https://www.airbnb.com/rooms/1413014162952279906';
	var BOOKING_COM_URL = 'https://www.booking.com/hotel/mk/ciconia-apartments.en-gb.html';

	var MAP_EMBED_URL = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3426.313687143182!2d22.572664876474075!3d41.15871987132979!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x1356214a83e32ab7%3A0xa9b58277ae2d85eb!2sCiconia%20Apartments!5e1!3m2!1sen!2smk!4v1784642528988!5m2!1sen!2smk';
	// The embed's "!1s" segment is a CID (0x1356214a83e32ab7:0xa9b58277ae2d85eb), which the
	// Directions URL API's destination_place_id does NOT accept (it wants a Places API "ChIJ..." id).
	// Using the verified listing's exact name lets Google resolve it to the same pin instead.
	var MAP_DESTINATION = 'Ciconia Apartments, Stojakovo, North Macedonia';

	document.addEventListener('DOMContentLoaded', function () {
		initHeader();
		initMobileMenu();
		initScrollReveal();
		initGallery();
		initGuestPicker();
		initBooking();
		initFooterMap();
	});

	function initHeader() {
		var header = document.getElementById('site-header');
		if (!header) return;

		function onScroll() {
			if (window.scrollY > 40) header.classList.add('is-scrolled');
			else header.classList.remove('is-scrolled');
		}
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
	}

	function initMobileMenu() {
		var toggle = document.querySelector('.menu-toggle');
		var nav = document.getElementById('site-nav');
		if (!toggle || !nav) return;

		toggle.addEventListener('click', function () {
			nav.classList.toggle('is-open');
		});

		nav.querySelectorAll('a').forEach(function (link) {
			link.addEventListener('click', function () {
				nav.classList.remove('is-open');
			});
		});
	}

	function initScrollReveal() {
		var items = document.querySelectorAll('[data-reveal]');
		if (!items.length) return;

		if (!('IntersectionObserver' in window)) {
			items.forEach(function (el) { el.classList.add('in-view'); });
			return;
		}

		var observer = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (entry.isIntersecting) {
					entry.target.classList.add('in-view');
					observer.unobserve(entry.target);
				}
			});
		}, { threshold: 0.15 });

		items.forEach(function (el) { observer.observe(el); });
	}

	function initGallery() {
		var staticGrid = document.getElementById('gallery-grid');
		var folderGrids = Array.prototype.slice.call(document.querySelectorAll('[data-gallery-folder]'));

		if (!staticGrid && !folderGrids.length) return;

		var lightbox = createLightbox();

		if (staticGrid) wireGrid(staticGrid, lightbox);

		// Render every grid in one go once all folders are counted: if grids filled in one
		// by one, the still-empty page would put them all near the viewport and the browser
		// would download every "lazy" photo immediately.
		Promise.all(folderGrids.map(function (grid) {
			return findFolderPhotos(grid.getAttribute('data-gallery-folder'));
		})).then(function (photoSets) {
			folderGrids.forEach(function (grid, i) {
				renderFolderGrid(grid, photoSets[i]);
				wireGrid(grid, lightbox);
			});
		});
	}

	// There is no photo manifest, so each folder is probed for pic1.jpg, pic2.jpg, ...
	// in small batches until a whole batch is missing — new photos just need to follow
	// the same naming, no code change. HEAD requests check existence without downloading.
	function findFolderPhotos(folder) {
		var BATCH = 4;
		var found = [];

		function probeBatch(start) {
			var checks = [];
			for (var i = start; i < start + BATCH; i++) {
				checks.push(photoExists('images/galery/' + folder + '/pic' + i + '.jpg'));
			}
			return Promise.all(checks).then(function (results) {
				var hits = results.filter(Boolean);
				if (!hits.length) return found;
				found = found.concat(hits);
				return probeBatch(start + BATCH);
			});
		}

		return probeBatch(1);
	}

	// Resolves to the photo's path, or null if it doesn't exist.
	function photoExists(src) {
		return fetch(src, { method: 'HEAD' }).then(function (res) {
			return res.ok ? src : null;
		}, function () { return null; });
	}

	function renderFolderGrid(grid, photos) {
		photos.forEach(function (src, pos) {
			var item = document.createElement('div');
			item.className = 'gallery-item' + (pos % 5 === 4 ? ' g-tall' : '');

			var img = document.createElement('img');
			img.alt = '';
			img.loading = 'lazy'; // must be set before src to take effect
			img.src = src;

			item.appendChild(img);
			grid.appendChild(item);
		});
	}

	function wireGrid(grid, lightbox) {
		var items = Array.prototype.slice.call(grid.querySelectorAll('img'));
		items.forEach(function (el, index) {
			el.closest('.gallery-item').addEventListener('click', function () {
				lightbox.openSet(items, index);
			});
		});
	}

	function createLightbox() {
		var lightbox = document.createElement('div');
		lightbox.className = 'lightbox';
		lightbox.innerHTML =
			'<button type="button" class="lightbox-close" aria-label="Close">' +
				'<i class="fas fa-times"></i></button>' +
			'<button type="button" class="lightbox-prev" aria-label="Previous">' +
				'<i class="fas fa-chevron-left"></i></button>' +
			'<img alt="" />' +
			'<button type="button" class="lightbox-next" aria-label="Next">' +
				'<i class="fas fa-chevron-right"></i></button>';
		document.body.appendChild(lightbox);

		var imgEl = lightbox.querySelector('img');
		var activeItems = [];
		var current = 0;

		function render() {
			imgEl.src = activeItems[current].src;
			imgEl.alt = activeItems[current].alt || '';
		}
		function openSet(items, index) {
			activeItems = items;
			current = index;
			render();
			lightbox.classList.add('is-open');
		}
		function close() { lightbox.classList.remove('is-open'); }
		function step(delta) {
			if (!activeItems.length) return;
			current = (current + delta + activeItems.length) % activeItems.length;
			render();
		}

		lightbox.querySelector('.lightbox-close').addEventListener('click', close);
		lightbox.querySelector('.lightbox-prev').addEventListener('click', function () { step(-1); });
		lightbox.querySelector('.lightbox-next').addEventListener('click', function () { step(1); });
		lightbox.addEventListener('click', function (e) {
			if (e.target === lightbox) close();
		});
		document.addEventListener('keydown', function (e) {
			if (!lightbox.classList.contains('is-open')) return;
			if (e.key === 'Escape') close();
			if (e.key === 'ArrowLeft') step(-1);
			if (e.key === 'ArrowRight') step(1);
		});

		return { openSet: openSet };
	}

	function initGuestPicker() {
		var picker = document.getElementById('guest-picker');
		if (!picker) return;

		var toggle = document.getElementById('guestToggle');
		var panel = document.getElementById('guestPanel');
		var limits = { adults: [1, 16], children: [0, 10], infants: [0, 5] };
		var counts = {
			adults: parseInt(document.getElementById('adults').value, 10) || 1,
			children: parseInt(document.getElementById('children').value, 10) || 0,
			infants: parseInt(document.getElementById('infants').value, 10) || 0
		};

		function render() {
			Object.keys(counts).forEach(function (key) {
				var countEl = picker.querySelector('[data-row="' + key + '"] [data-count]');
				if (countEl) countEl.textContent = counts[key];

				var decBtn = picker.querySelector('[data-row="' + key + '"] [data-action="dec"]');
				var incBtn = picker.querySelector('[data-row="' + key + '"] [data-action="inc"]');
				if (decBtn) decBtn.disabled = counts[key] <= limits[key][0];
				if (incBtn) incBtn.disabled = counts[key] >= limits[key][1];

				document.getElementById(key).value = counts[key];
			});

			var guestCount = counts.adults + counts.children;
			var parts = [guestCount + (guestCount === 1 ? ' guest' : ' guests')];
			if (counts.infants) parts.push(counts.infants + (counts.infants === 1 ? ' infant' : ' infants'));
			toggle.textContent = parts.join(', ');

			document.dispatchEvent(new Event('booking:changed'));
		}

		picker.querySelectorAll('.stepper button').forEach(function (btn) {
			btn.addEventListener('click', function () {
				var key = btn.closest('[data-row]').getAttribute('data-row');
				var delta = btn.getAttribute('data-action') === 'inc' ? 1 : -1;
				var next = counts[key] + delta;
				if (next < limits[key][0] || next > limits[key][1]) return;
				counts[key] = next;
				render();
			});
		});

		toggle.addEventListener('click', function (e) {
			e.stopPropagation();
			var isOpen = panel.hasAttribute('hidden') === false;
			if (isOpen) {
				panel.setAttribute('hidden', '');
				toggle.setAttribute('aria-expanded', 'false');
			} else {
				panel.removeAttribute('hidden');
				toggle.setAttribute('aria-expanded', 'true');
			}
		});

		document.addEventListener('click', function (e) {
			if (!picker.contains(e.target)) {
				panel.setAttribute('hidden', '');
				toggle.setAttribute('aria-expanded', 'false');
			}
		});

		render();
	}

	function initBooking() {
		var form = document.getElementById('booking-form');
		if (!form) return;

		var checkin = document.getElementById('checkin');
		var checkout = document.getElementById('checkout');
		var note = document.getElementById('booking-note');
		var searchBtn = document.getElementById('search-btn');
		var resultsRow = document.getElementById('results-row');
		var airbnbLink = document.getElementById('airbnb-link');
		var bookingLink = document.getElementById('booking-link');

		var today = new Date();
		var todayStr = toISODate(today);
		checkin.min = todayStr;
		checkout.min = toISODate(addDays(today, 1));

		checkin.addEventListener('change', function () {
			if (!checkin.value) return;
			var nextDay = addDays(new Date(checkin.value + 'T00:00:00'), 1);
			checkout.min = toISODate(nextDay);
			if (checkout.value && checkout.value <= checkin.value) {
				checkout.value = toISODate(nextDay);
			}

			checkout.focus();
			if (typeof checkout.showPicker === 'function') {
				try { checkout.showPicker(); } catch (err) { /* ignored: requires user gesture / unsupported */ }
			}
		});

		checkin.addEventListener('input', resetToSearch);
		checkout.addEventListener('input', resetToSearch);
		document.addEventListener('booking:changed', resetToSearch);

		form.addEventListener('submit', function (e) {
			e.preventDefault();

			if (!checkin.value || !checkout.value) {
				setNote('Please choose both a check-in and check-out date.', true);
				return;
			}
			if (checkout.value <= checkin.value) {
				setNote('Check-out date must be after check-in date.', true);
				return;
			}

			var adults = document.getElementById('adults').value || '1';
			var children = document.getElementById('children').value || '0';
			var infants = document.getElementById('infants').value || '0';

			var airbnbUrl = new URL(AIRBNB_LISTING_URL);
			airbnbUrl.searchParams.set('check_in', checkin.value);
			airbnbUrl.searchParams.set('check_out', checkout.value);
			airbnbUrl.searchParams.set('adults', adults);
			airbnbUrl.searchParams.set('children', children);
			airbnbUrl.searchParams.set('infants', infants);
			airbnbUrl.searchParams.set('search_mode', 'regular_search');

			// Booking.com has no separate "infants" bucket — fold them into children
			// so the room occupancy count stays accurate (ages get asked on their site).
			var bookingChildren = String(parseInt(children, 10) + parseInt(infants, 10));

			var bookingUrl = new URL(BOOKING_COM_URL);
			bookingUrl.searchParams.set('checkin', checkin.value);
			bookingUrl.searchParams.set('checkout', checkout.value);
			bookingUrl.searchParams.set('group_adults', adults);
			bookingUrl.searchParams.set('group_children', bookingChildren);
			bookingUrl.searchParams.set('req_adults', adults);
			bookingUrl.searchParams.set('req_children', bookingChildren);
			bookingUrl.searchParams.set('no_rooms', '1');

			airbnbLink.href = airbnbUrl.toString();
			bookingLink.href = bookingUrl.toString();

			setNote('', false);
			searchBtn.setAttribute('hidden', '');
			resultsRow.removeAttribute('hidden');
		});

		function resetToSearch() {
			if (resultsRow.hasAttribute('hidden')) return;
			resultsRow.setAttribute('hidden', '');
			searchBtn.removeAttribute('hidden');
		}

		function setNote(message, isError) {
			if (!note) return;
			note.textContent = message;
			note.classList.toggle('is-error', !!isError);
		}
	}

	function initFooterMap() {
		var frame = document.getElementById('footer-map-frame');
		var directions = document.getElementById('footer-directions-link');
		if (!frame) return;

		frame.src = MAP_EMBED_URL;

		if (directions) {
			directions.href = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(MAP_DESTINATION);
		}
	}

	function toISODate(date) {
		var y = date.getFullYear();
		var m = String(date.getMonth() + 1).padStart(2, '0');
		var d = String(date.getDate()).padStart(2, '0');
		return y + '-' + m + '-' + d;
	}

	function addDays(date, days) {
		var result = new Date(date);
		result.setDate(result.getDate() + days);
		return result;
	}
})();
