<?php

declare(strict_types=1);

use TYPO3\CMS\Core\Imaging\IconProvider\SvgIconProvider;

// WapplerSystems fork: module icons for the second-level modules the fork adds.
// They follow the TYPO3 v14 module icon style (64px grid, outline, accent colour).
return [
    'module-form-submissions' => [
        'provider' => SvgIconProvider::class,
        'source' => 'EXT:form/Resources/Public/Icons/Module/module-form-submissions.svg',
    ],
    'module-form-log' => [
        'provider' => SvgIconProvider::class,
        'source' => 'EXT:form/Resources/Public/Icons/Module/module-form-log.svg',
    ],
];
