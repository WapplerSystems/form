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
use TYPO3\CMS\Core\Crypto\HashService;
use TYPO3\CMS\Core\Http\Uri;
use TYPO3\CMS\Core\Page\AssetCollector;
use TYPO3\CMS\Core\Site\Entity\Site;
use TYPO3\CMS\Extbase\Mvc\RequestInterface;
use TYPO3\CMS\Form\Domain\Model\FormDefinition;
use TYPO3\CMS\Form\Domain\Runtime\FormRuntime;
use TYPO3\CMS\Form\Event\AfterFormRenderedEvent;
use TYPO3\CMS\Form\EventListener\InjectFormChallenge;
use TYPO3\CMS\Form\Mvc\ProcessingRule;
use TYPO3\CMS\Form\Security\FormChallengeService;
use TYPO3\TestingFramework\Core\Unit\UnitTestCase;

final class InjectFormChallengeTest extends UnitTestCase
{
    private FormChallengeService $challengeService;

    protected function setUp(): void
    {
        parent::setUp();
        $GLOBALS['TYPO3_CONF_VARS']['SYS']['encryptionKey'] = str_repeat('a', 96);
        $this->challengeService = new FormChallengeService(new HashService());
    }

    /**
     * @param array<string, mixed> $parsedBody
     * @return array<string, mixed> The decoded island
     */
    private function render(string $method, array $parsedBody = [], ?Site $site = null): array
    {
        $processingRule = $this->createStub(ProcessingRule::class);
        $processingRule->method('getValidators')->willReturn(new \SplObjectStorage());

        $formDefinition = $this->createStub(FormDefinition::class);
        $formDefinition->method('getIdentifier')->willReturn('newsletter-1501');
        $formDefinition->method('getProcessingRule')->willReturn($processingRule);
        $formDefinition->method('getRenderingOptions')->willReturn([
            'formLevelValidators' => [['identifier' => 'Challenge', 'options' => ['delay' => 3]]],
        ]);
        $formDefinition->method('getValidatorsDefinition')->willReturn([
            'Challenge' => ['options' => ['obfuscationMethod' => 'rot13reverse']],
        ]);

        $request = $this->createStub(RequestInterface::class);
        $request->method('getMethod')->willReturn($method);
        $request->method('getParsedBody')->willReturn($parsedBody);
        $request->method('getAttribute')->willReturnCallback(
            static fn (string $name) => $name === 'site' ? $site : null
        );

        $formRuntime = $this->createStub(FormRuntime::class);
        $formRuntime->method('getFormDefinition')->willReturn($formDefinition);
        $formRuntime->method('getRequest')->willReturn($request);

        $event = new AfterFormRenderedEvent($formRuntime, '<form action="/x" method="post"><input name="email"></form>');
        (new InjectFormChallenge($this->challengeService, new AssetCollector()))($event);

        self::assertSame(1, preg_match('#<script type="application/json" data-form-challenge="1">(.*?)</script>#', $event->renderedContent, $matches));
        return json_decode($matches[1], true);
    }

    #[Test]
    public function aCacheableRenderCarriesNoTokenButTheEndpoint(): void
    {
        // The markup of the initial GET render lands in the page cache; a token
        // in it would be shared by every visitor until the cache expires.
        $island = $this->render('GET');

        self::assertArrayNotHasKey('challenge', $island);
        self::assertSame('/_form/challenge/', $island['endpoint']);
        self::assertSame('newsletter-1501', $island['form']);
        self::assertSame('rot13reverse', $island['method']);
        self::assertSame(3000, $island['delay']);
    }

    #[Test]
    public function theEndpointSitsBelowTheSiteBasePath(): void
    {
        $site = $this->createStub(Site::class);
        $site->method('getBase')->willReturn(new Uri('https://example.org/site-a/'));

        self::assertSame('/site-a/_form/challenge/', $this->render('GET', [], $site)['endpoint']);
    }

    #[Test]
    public function aReRenderAfterASubmissionInlinesAFreshToken(): void
    {
        // The POST re-render runs through the uncached perform action, so the
        // token may be in the markup - and must keep the original issue time.
        $issuedAt = time() - 60;
        $previous = $this->challengeService->createToken('newsletter-1501', $issuedAt);

        $island = $this->render('POST', [FormChallengeService::RESPONSE_FIELD => $previous]);

        self::assertArrayNotHasKey('endpoint', $island);
        $token = $this->challengeService->deobfuscate($island['challenge'], 'rot13reverse');
        self::assertNotSame($previous, $token);
        self::assertSame($issuedAt, $this->challengeService->verifyToken($token, 'newsletter-1501'));
    }
}
