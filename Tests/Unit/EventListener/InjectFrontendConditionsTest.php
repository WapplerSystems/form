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
use TYPO3\CMS\Core\Page\AssetCollector;
use TYPO3\CMS\Form\Domain\Model\FormDefinition;
use TYPO3\CMS\Form\Domain\Model\FormElements\GenericFormElement;
use TYPO3\CMS\Form\Domain\Model\Renderable\RenderableVariant;
use TYPO3\CMS\Form\Domain\Runtime\FormRuntime;
use TYPO3\CMS\Form\Event\AfterFormRenderedEvent;
use TYPO3\CMS\Form\EventListener\InjectFrontendConditions;
use TYPO3\TestingFramework\Core\Unit\UnitTestCase;

final class InjectFrontendConditionsTest extends UnitTestCase
{
    /**
     * @param array<string, bool|null> $baseEnabled identifier => state before variants
     * @return array<string, mixed>|null decoded island, null if none was emitted
     */
    private function renderIsland(array $variantOptionsByElement, array $baseEnabled): ?array
    {
        $elements = [];
        foreach ($variantOptionsByElement as $identifier => $variantOptions) {
            $element = new GenericFormElement($identifier, 'Text');
            foreach ($variantOptions as $i => $options) {
                $element->addVariant(new RenderableVariant($identifier . '-' . $i, $options, $element));
            }
            $elements[] = $element;
        }

        $formDefinition = $this->createMock(FormDefinition::class);
        $formDefinition->method('getRenderablesRecursively')->willReturn($elements);
        $formRuntime = $this->createMock(FormRuntime::class);
        $formRuntime->method('getFormDefinition')->willReturn($formDefinition);
        $formRuntime->method('isRenderableEnabledWithoutVariants')
            ->willReturnCallback(static fn(string $identifier): ?bool => $baseEnabled[$identifier] ?? null);

        $event = new AfterFormRenderedEvent($formRuntime, '<form action="/x" method="post"></form>');
        (new InjectFrontendConditions(new AssetCollector()))($event);

        if (!preg_match('#<script type="application/json" data-form-conditions="1">(.*?)</script>#s', $event->renderedContent, $m)) {
            return null;
        }
        return json_decode($m[1], true, 512, JSON_THROW_ON_ERROR);
    }

    #[Test]
    public function fieldHiddenByDefinitionIsExportedAsInitiallyDisabled(): void
    {
        $island = $this->renderIsland(
            ['phone' => [[
                'condition' => 'traverse(formValues, "topic") == "callback"',
                'renderingOptions' => ['enabled' => true],
            ]]],
            ['phone' => false],
        );

        self::assertSame(['phone' => ['enabled' => false]], $island['initial'] ?? null);
        self::assertTrue($island['elements']['phone'][0]['enabled']);
    }

    #[Test]
    public function fieldVisibleByDefinitionGetsNoInitialState(): void
    {
        $island = $this->renderIsland(
            ['phone' => [[
                'condition' => 'traverse(formValues, "topic") != "callback"',
                'renderingOptions' => ['enabled' => false],
            ]]],
            ['phone' => true],
        );

        self::assertArrayNotHasKey('initial', $island);
    }

    #[Test]
    public function requiredOnlyVariantGetsNoInitialState(): void
    {
        // a hidden-by-definition field without any visibility rule is not
        // rendered at all; the client must not be told to manage it
        $island = $this->renderIsland(
            ['phone' => [[
                'condition' => 'traverse(formValues, "topic") == "callback"',
                'validators' => [['identifier' => 'NotEmpty']],
            ]]],
            ['phone' => false],
        );

        self::assertArrayNotHasKey('initial', $island);
        self::assertTrue($island['elements']['phone'][0]['required']);
    }
}
