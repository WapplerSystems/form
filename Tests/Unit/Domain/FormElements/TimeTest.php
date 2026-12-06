<?php

declare(strict_types=1);

/*
 * This file is part of the WapplerSystems/form fork of typo3/cms-form.
 *
 * It is free software; you can redistribute it and/or modify it under
 * the terms of the GNU General Public License, either version 2
 * of the License, or any later version.
 */

namespace TYPO3\CMS\Form\Tests\Unit\Domain\FormElements;

use PHPUnit\Framework\Attributes\Test;
use TYPO3\CMS\Extbase\Property\PropertyMappingConfiguration;
use TYPO3\CMS\Extbase\Property\TypeConverter\DateTimeConverter;
use TYPO3\CMS\Form\Domain\Model\FormDefinition;
use TYPO3\CMS\Form\Domain\Model\FormElements\Time;
use TYPO3\CMS\Form\Mvc\ProcessingRule;
use TYPO3\TestingFramework\Core\Unit\UnitTestCase;

final class TimeTest extends UnitTestCase
{
    /**
     * The data type must be one Extbase's DateTimeConverter can target.
     * \DateTimeImmutable is not a \DateTime, so the property mapper picked the
     * EnumConverter instead and every submitted time threw.
     */
    #[Test]
    public function initializeFormElementConfiguresDateTimeConversionWithTimeFormat(): void
    {
        $propertyMappingConfiguration = $this->createMock(PropertyMappingConfiguration::class);
        $propertyMappingConfiguration
            ->expects($this->once())
            ->method('setTypeConverterOption')
            ->with(DateTimeConverter::class, DateTimeConverter::CONFIGURATION_DATE_FORMAT, 'H:i');

        $processingRule = $this->createMock(ProcessingRule::class);
        $processingRule
            ->expects($this->once())
            ->method('setDataType')
            ->with(\DateTime::class);
        $processingRule
            ->expects($this->once())
            ->method('getPropertyMappingConfiguration')
            ->willReturn($propertyMappingConfiguration);

        $rootForm = $this->createMock(FormDefinition::class);
        $rootForm
            ->method('getProcessingRule')
            ->with('callbackTime')
            ->willReturn($processingRule);

        $subject = $this->getMockBuilder(Time::class)
            ->onlyMethods(['getRootForm'])
            ->setConstructorArgs(['callbackTime', 'Time'])
            ->getMock();
        $subject->method('getRootForm')->willReturn($rootForm);

        $subject->initializeFormElement();
    }

    #[Test]
    public function submittedTimeConvertsToTheDataType(): void
    {
        $configuration = new PropertyMappingConfiguration();
        $configuration->setTypeConverterOption(DateTimeConverter::class, DateTimeConverter::CONFIGURATION_DATE_FORMAT, 'H:i');

        $result = (new DateTimeConverter())->convertFrom('14:30', \DateTime::class, [], $configuration);

        self::assertInstanceOf(\DateTime::class, $result);
        self::assertSame('14:30', $result->format('H:i'));
    }

    #[Test]
    public function valueToStringFormatsTime(): void
    {
        $subject = new Time('callbackTime', 'Time');

        self::assertSame('09:15', $subject->valueToString(new \DateTime('2026-01-01 09:15:00')));
        self::assertSame('', $subject->valueToString(''));
    }
}
