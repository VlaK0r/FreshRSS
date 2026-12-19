// @license magnet:?xt=urn:btih:0b31508aeb0634b347b8270c7bee4d411b5d4109&dn=agpl-3.0.txt AGPL-3.0
'use strict';

(function initThreePaneLayout() {
	const root = document.documentElement;
	if (!root.classList.contains('logged_in')) {
		return;
	}

	const storageKey = 'FreshRSS_threePaneLayout_v1';
	const listWidthStorageKey = 'FreshRSS_threePaneListWidth_v1';
	let enabled = false;

	try {
		const saved = window.localStorage.getItem(storageKey);
		enabled = saved === null ? root.classList.contains('theme_ThreePane') : saved === '1';
	} catch (_) {
		enabled = root.classList.contains('theme_ThreePane');
	}

	if (enabled) {
		root.classList.add('three-pane');
	}

	function init() {
		const button = document.getElementById('toggle-three-pane');
		const global = document.getElementById('global');
		const stream = document.getElementById('stream');
		const aside = document.getElementById('aside_feed');
		if (!button || !global || !stream) {
			return;
		}

		const header = document.querySelector('.header');
		const navMenu = document.querySelector('#global > .nav_menu');
		const separator = document.createElement('div');
		separator.className = 'three-pane-resizer';
		separator.setAttribute('role', 'separator');
		separator.setAttribute('aria-orientation', 'vertical');
		separator.setAttribute('aria-label', 'Изменить ширину списка статей');
		separator.setAttribute('aria-valuemin', '280');
		separator.setAttribute('aria-valuenow', '320');
		separator.setAttribute('aria-valuemax', '720');
		separator.setAttribute('tabindex', '0');
		global.appendChild(separator);

		let resizeStart = null;

		function updateButton() {
			button.setAttribute('aria-pressed', enabled ? 'true' : 'false');
		}

		function getAsideWidth() {
			if (aside) {
				const width = aside.getBoundingClientRect().width;
				if (width > 0) {
					return width;
				}
			}
			const configuredWidth = Number.parseFloat(window.getComputedStyle(root).getPropertyValue('--width-aside'));
			return Number.isFinite(configuredWidth) ? configuredWidth : 300;
		}

		function getWidthLimits() {
			const min = 280;
			const minReadingPane = 320;
			const max = Math.max(min, Math.min(720, window.innerWidth - getAsideWidth() - minReadingPane));
			return { min: min, max: max };
		}

		function updateSeparatorValue(width) {
			const limits = getWidthLimits();
			separator.setAttribute('aria-valuemin', String(Math.round(limits.min)));
			separator.setAttribute('aria-valuemax', String(Math.round(limits.max)));
			separator.setAttribute('aria-valuenow', String(Math.round(width)));
			separator.setAttribute('aria-valuetext', 'Ширина списка: ' + Math.round(width) + ' пикселей');
		}

		function setListWidth(width, persist) {
			const limits = getWidthLimits();
			const clampedWidth = Math.max(limits.min, Math.min(limits.max, width));
			root.style.setProperty('--three-pane-list-width', clampedWidth + 'px');
			updateSeparatorValue(clampedWidth);
			if (persist) {
				try {
					window.localStorage.setItem(listWidthStorageKey, String(Math.round(clampedWidth)));
				} catch (_) {
					// Resizing remains available for the current page when storage is disabled.
				}
			}
			return clampedWidth;
		}

		function restoreListWidth() {
			try {
				const savedWidth = Number.parseFloat(window.localStorage.getItem(listWidthStorageKey));
				if (Number.isFinite(savedWidth)) {
					setListWidth(savedWidth, false);
				}
			} catch (_) {
				// Use the CSS default when storage is unavailable.
			}
			updateSeparatorValue(stream.getBoundingClientRect().width);
		}

		function updateMeasurements() {
			const headerHeight = header ? Math.ceil(header.getBoundingClientRect().height) : 0;
			const toolbarHeight = navMenu ? Math.ceil(navMenu.getBoundingClientRect().height) : 0;
			root.style.setProperty('--three-pane-header-height', headerHeight + 'px');
			root.style.setProperty('--three-pane-toolbar-height', toolbarHeight + 'px');

			const configuredWidth = root.style.getPropertyValue('--three-pane-list-width').trim();
			if (enabled && configuredWidth.endsWith('px')) {
				setListWidth(Number.parseFloat(configuredWidth), false);
			} else {
				updateSeparatorValue(stream.getBoundingClientRect().width);
			}
		}

		function finishResize(event) {
			if (!resizeStart || (event && event.pointerId !== resizeStart.pointerId)) {
				return;
			}
			setListWidth(stream.getBoundingClientRect().width, true);
			resizeStart = null;
			root.classList.remove('three-pane-resizing');
			if (separator.hasPointerCapture && separator.hasPointerCapture(event.pointerId)) {
				separator.releasePointerCapture(event.pointerId);
			}
		}

		separator.addEventListener('pointerdown', function (event) {
			if (!enabled || event.button !== 0) {
				return;
			}
			resizeStart = {
				pointerId: event.pointerId,
				startX: event.clientX,
				startWidth: stream.getBoundingClientRect().width,
				rightToLeft: window.getComputedStyle(root).direction === 'rtl'
			};
			separator.setPointerCapture(event.pointerId);
			root.classList.add('three-pane-resizing');
			event.preventDefault();
		});

		separator.addEventListener('pointermove', function (event) {
			if (!resizeStart || event.pointerId !== resizeStart.pointerId) {
				return;
			}
			const direction = resizeStart.rightToLeft ? -1 : 1;
			const delta = (event.clientX - resizeStart.startX) * direction;
			setListWidth(resizeStart.startWidth + delta, false);
		});

		separator.addEventListener('pointerup', finishResize);
		separator.addEventListener('pointercancel', finishResize);
		separator.addEventListener('lostpointercapture', function () {
			if (resizeStart) {
				setListWidth(stream.getBoundingClientRect().width, true);
				resizeStart = null;
				root.classList.remove('three-pane-resizing');
			}
		});

		separator.addEventListener('keydown', function (event) {
			const limits = getWidthLimits();
			const currentWidth = stream.getBoundingClientRect().width;
			const rightToLeft = window.getComputedStyle(root).direction === 'rtl';
			let nextWidth = currentWidth;
			if (event.key === 'ArrowRight') {
				nextWidth += rightToLeft ? -20 : 20;
			} else if (event.key === 'ArrowLeft') {
				nextWidth += rightToLeft ? 20 : -20;
			} else if (event.key === 'Home') {
				nextWidth = limits.min;
			} else if (event.key === 'End') {
				nextWidth = limits.max;
			} else {
				return;
			}
			event.preventDefault();
			setListWidth(nextWidth, true);
		});

		button.addEventListener('click', function () {
			enabled = !enabled;
			if (enabled) {
				root.classList.add('three-pane');
				restoreListWidth();
			} else {
				root.classList.remove('three-pane');
			}
			try {
				window.localStorage.setItem(storageKey, enabled ? '1' : '0');
			} catch (_) {
				// The layout remains available for the current page when storage is disabled.
			}
			updateButton();
			updateMeasurements();
		});

		updateButton();
		if (enabled) {
			restoreListWidth();
		}
		updateMeasurements();
		window.addEventListener('resize', updateMeasurements);

		if (typeof ResizeObserver !== 'undefined') {
			const observer = new ResizeObserver(updateMeasurements);
			if (header) {
				observer.observe(header);
			}
			if (navMenu) {
				observer.observe(navMenu);
			}
		}
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();
