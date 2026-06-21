<?php

declare(strict_types=1);

namespace OCA\JmapWebmail\Controller;

use OCA\JmapWebmail\AppInfo\Application;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IConfig;
use OCP\IRequest;

/**
 * Admin-only endpoint to persist the webmail URL. Admin is enforced because
 * the methods carry neither #[NoAdminRequired] nor #[PublicPage]; CSRF is
 * enforced for the same reason (the admin JS sends the request token).
 */
class ConfigController extends Controller {
	public function __construct(
		string $appName,
		IRequest $request,
		private IConfig $config,
	) {
		parent::__construct($appName, $request);
	}

	public function save(string $webmailUrl): JSONResponse {
		$trimmed = rtrim(trim($webmailUrl), '/');

		if ($trimmed !== '' && filter_var($trimmed, FILTER_VALIDATE_URL) === false) {
			return new JSONResponse(['message' => 'Invalid URL'], 400);
		}

		$this->config->setAppValue(Application::APP_ID, Application::CONFIG_URL, $trimmed);

		return new JSONResponse(['webmail_url' => $trimmed]);
	}
}
