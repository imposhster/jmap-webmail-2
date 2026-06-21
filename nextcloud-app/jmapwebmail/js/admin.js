/* global OC, t */
(function () {
	'use strict';

	document.addEventListener('DOMContentLoaded', function () {
		var form = document.getElementById('jmapwebmail-admin-form');
		if (!form) {
			return;
		}

		var input = document.getElementById('jmapwebmail-url');
		var status = document.getElementById('jmapwebmail-admin-status');

		form.addEventListener('submit', function (event) {
			event.preventDefault();
			status.textContent = '';

			fetch(OC.generateUrl('/apps/jmapwebmail/config'), {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					requesttoken: OC.requestToken,
				},
				body: JSON.stringify({ webmailUrl: input.value }),
			})
				.then(function (response) {
					if (!response.ok) {
						throw new Error('save failed');
					}
					return response.json();
				})
				.then(function () {
					status.textContent = t('jmapwebmail', 'Saved');
				})
				.catch(function () {
					status.textContent = t('jmapwebmail', 'Could not save the webmail URL');
				});
		});
	});
})();
