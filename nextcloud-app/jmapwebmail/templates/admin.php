<?php
/** @var \OCP\IL10N $l */
/** @var array $_ */
$url = $_['webmail_url'] ?? '';
$baseUrl = $_['base_url'] ?? '';
?>
<div id="jmapwebmail-settings" class="section">
	<h2><?php p($l->t('JMAP Webmail')); ?></h2>
	<p class="settings-hint">
		<?php p($l->t('Base URL of your deployed JMAP webmail. It is embedded in the Webmail navigation entry.')); ?>
	</p>

	<form id="jmapwebmail-admin-form">
		<p>
			<label for="jmapwebmail-url"><?php p($l->t('Webmail URL')); ?></label><br>
			<input type="url" id="jmapwebmail-url" name="webmailUrl"
				   value="<?php p($url); ?>"
				   placeholder="https://webmail.example.com"
				   autocomplete="off">
		</p>
		<p>
			<button type="submit" class="button primary"><?php p($l->t('Save')); ?></button>
			<span id="jmapwebmail-admin-status" class="jmapwebmail-admin-status" role="status"></span>
		</p>
	</form>

	<p class="settings-hint">
		<?php p($l->t('On the webmail deployment, set FRAME_ANCESTORS to this Nextcloud origin so it allows being embedded, e.g.')); ?>
		<code><?php p($baseUrl); ?></code>
	</p>
</div>
