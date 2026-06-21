<?php

declare(strict_types=1);

namespace OCA\JmapWebmail\Controller;

use OCA\JmapWebmail\AppInfo\Application;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\ContentSecurityPolicy;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\IConfig;
use OCP\IRequest;
use OCP\Util;

class PageController extends Controller {
	public function __construct(
		string $appName,
		IRequest $request,
		private IConfig $config,
	) {
		parent::__construct($appName, $request);
	}

	#[NoCSRFRequired]
	#[NoAdminRequired]
	public function index(): TemplateResponse {
		$url = trim($this->config->getAppValue(Application::APP_ID, Application::CONFIG_URL, ''));

		Util::addStyle(Application::APP_ID, 'style');

		$response = new TemplateResponse(Application::APP_ID, 'index', [
			'webmail_url' => $url,
		]);

		// Nextcloud's default CSP forbids framing third-party origins. Allow
		// the configured webmail origin so the iframe can load.
		if ($url !== '') {
			$origin = $this->originFromUrl($url);
			if ($origin !== null) {
				$csp = new ContentSecurityPolicy();
				$csp->addAllowedFrameDomain($origin);
				$response->setContentSecurityPolicy($csp);
			}
		}

		return $response;
	}

	private function originFromUrl(string $url): ?string {
		$parts = parse_url($url);
		if ($parts === false || empty($parts['scheme']) || empty($parts['host'])) {
			return null;
		}
		$origin = $parts['scheme'] . '://' . $parts['host'];
		if (!empty($parts['port'])) {
			$origin .= ':' . $parts['port'];
		}
		return $origin;
	}
}
