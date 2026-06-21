<?php

declare(strict_types=1);

return [
    'routes' => [
        ['name' => 'page#index', 'url' => '/', 'verb' => 'GET'],
        ['name' => 'config#save', 'url' => '/config', 'verb' => 'POST'],
    ],
];
