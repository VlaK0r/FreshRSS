// @license magnet:?xt=urn:btih:0b31508aeb0634b347b8270c7bee4d411b5d4109&dn=agpl-3.0.txt AGPL-3.0
'use strict';

(function initThreePaneLayout() {
	const root = document.documentElement;
	if (!root.classList.contains('logged_in')) {
		return;
	}

	const storageKey = 'FreshRSS_threePaneLayout_v1';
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
		if (!button) {
			return;
		}

		const header = document.querySelector('.header');
		const navMenu = document.querySelector('#global > .nav_menu');

		function updateButton() {
			button.setAttribute('aria-pressed', enabled ? 'true' : 'false');
		}

		function updateMeasurements() {
			const headerHeight = header ? Math.ceil(header.getBoundingClientRect().height) : 0;
			const toolbarHeight = navMenu ? Math.ceil(navMenu.getBoundingClientRect().height) : 0;
			root.style.setProperty('--three-pane-header-height', headerHeight + 'px');
			root.style.setProperty('--three-pane-toolbar-height', toolbarHeight + 'px');
		}

		button.addEventListener('click', function () {
			enabled = !enabled;
			if (enabled) {
				root.classList.add('three-pane');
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
