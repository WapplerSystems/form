<?php

declare(strict_types=1);

/*
 * This file is part of the TYPO3 CMS project.
 *
 * It is free software; you can redistribute it and/or modify it under
 * the terms of the GNU General Public License, either version 2
 * of the License, or any later version.
 *
 * For the full copyright and license information, please read the
 * LICENSE.txt file that was distributed with this source code.
 *
 * The TYPO3 project - inspiring people to share!
 */

namespace TYPO3\CMS\Form\Tests\Unit\Hooks;

use PHPUnit\Framework\Attributes\Test;
use TYPO3\CMS\Core\Site\Entity\Site;
use TYPO3\CMS\Form\Hooks\SiteSenderItemsProcFunc;
use TYPO3\TestingFramework\Core\Unit\UnitTestCase;

final class SiteSenderItemsProcFuncTest extends UnitTestCase
{
    #[Test]
    public function siteWithoutSendersAddsNoItems(): void
    {
        $config = ['site' => new Site('main', 1, []), 'items' => []];
        (new SiteSenderItemsProcFunc())->getSiteSenders($config);
        self::assertSame([], $config['items']);
    }

    #[Test]
    public function siteSendersBecomeItems(): void
    {
        $config = [
            'site' => new Site('main', 1, ['senders' => [
                ['name' => 'Office', 'email' => 'office@example.com'],
                ['name' => 'No address', 'email' => ''],
                ['email' => 'plain@example.com'],
            ]]),
            'items' => [],
        ];
        (new SiteSenderItemsProcFunc())->getSiteSenders($config);
        self::assertSame(
            [
                ['Office <office@example.com>', 'office@example.com'],
                ['plain@example.com', 'plain@example.com'],
            ],
            $config['items'],
        );
    }
}
