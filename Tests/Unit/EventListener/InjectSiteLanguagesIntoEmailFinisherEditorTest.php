<?php

declare(strict_types=1);

/*
 * This file is part of the WapplerSystems/form fork of typo3/cms-form.
 *
 * It is free software; you can redistribute it and/or modify it under
 * the terms of the GNU General Public License, either version 2
 * of the License, or any later version.
 */

namespace TYPO3\CMS\Form\Tests\Unit\EventListener;

use PHPUnit\Framework\Attributes\Test;
use TYPO3\CMS\Core\Site\Entity\Site;
use TYPO3\CMS\Core\Site\SiteFinder;
use TYPO3\CMS\Form\Event\AfterYamlConfigurationLoadedEvent;
use TYPO3\CMS\Form\EventListener\InjectSiteLanguagesIntoEmailFinisherEditor;
use TYPO3\TestingFramework\Core\Unit\UnitTestCase;

final class InjectSiteLanguagesIntoEmailFinisherEditorTest extends UnitTestCase
{
    /**
     * Upstream stored "default" in every finisher whose language was left empty.
     * Without an option for it the editor showed such a finisher as "same as
     * frontend rendering" while the mails went out in the XLF source language.
     */
    #[Test]
    public function languageEditorOffersFrontendSourceLanguageAndSiteLanguages(): void
    {
        $site = new Site('main', 1, [
            'base' => 'https://example.com/',
            'languages' => [
                ['languageId' => 0, 'title' => 'Deutsch', 'locale' => 'de_DE.UTF-8', 'base' => '/'],
                ['languageId' => 1, 'title' => 'English', 'locale' => 'en_GB.UTF-8', 'base' => '/en/'],
            ],
        ]);
        $siteFinder = $this->createStub(SiteFinder::class);
        $siteFinder->method('getAllSites')->willReturn(['main' => $site]);

        $event = new AfterYamlConfigurationLoadedEvent([
            'prototypes' => [
                'standard' => [
                    'formElementsDefinition' => [
                        'Form' => [
                            'formEditor' => [
                                'propertyCollections' => [
                                    'finishers' => [
                                        10 => [
                                            'identifier' => 'EmailToReceiver',
                                            'editors' => [
                                                1200 => ['identifier' => 'language', 'selectOptions' => []],
                                            ],
                                        ],
                                    ],
                                ],
                            ],
                        ],
                    ],
                ],
            ],
        ]);

        (new InjectSiteLanguagesIntoEmailFinisherEditor($siteFinder))($event);

        $options = $event->yamlConfiguration['prototypes']['standard']['formElementsDefinition']['Form']
            ['formEditor']['propertyCollections']['finishers'][10]['editors'][1200]['selectOptions'];
        self::assertSame(['', 'default', 'de', 'en'], array_values(array_column($options, 'value')));
    }
}
