<?php
/** @var \OCP\IL10N $l */
/** @var array $_ */
$url = $_['webmail_url'] ?? '';
?>
<div id="jmapwebmail-app">
	<?php if ($url === ''): ?>
		<div class="jmapwebmail-empty">
			<h2><?php p($l->t('Webmail is not configured yet')); ?></h2>
			<p>
				<?php p($l->t('An administrator can set the webmail URL under Settings → Administration → JMAP Webmail.')); ?>
			</p>
		</div>
	<?php else: ?>
		<iframe id="jmapwebmail-frame"
				src="<?php p($url); ?>"
				title="<?php p($l->t('JMAP Webmail')); ?>"
				allow="clipboard-read; clipboard-write"
				referrerpolicy="strict-origin-when-cross-origin"></iframe>
	<?php endif; ?>
</div>
