<?php

declare(strict_types=1);

/*
 * This file is part of the WapplerSystems/form fork of typo3/cms-form.
 *
 * It is free software; you can redistribute it and/or modify it under
 * the terms of the GNU General Public License, either version 2
 * of the License, or any later version.
 */

namespace TYPO3\CMS\Form\Tests\Unit\Middleware;

use PHPUnit\Framework\Attributes\Test;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\RequestHandlerInterface;
use TYPO3\CMS\Core\Crypto\HashService;
use TYPO3\CMS\Core\Http\Response;
use TYPO3\CMS\Core\Http\ServerRequest;
use TYPO3\CMS\Form\Middleware\ChallengeEndpoint;
use TYPO3\CMS\Form\Security\FormChallengeService;
use TYPO3\TestingFramework\Core\Unit\UnitTestCase;

final class ChallengeEndpointTest extends UnitTestCase
{
    private FormChallengeService $challengeService;

    private ChallengeEndpoint $subject;

    protected function setUp(): void
    {
        parent::setUp();
        $GLOBALS['TYPO3_CONF_VARS']['SYS']['encryptionKey'] = str_repeat('a', 96);
        $this->challengeService = new FormChallengeService(new HashService());
        $this->subject = new ChallengeEndpoint($this->challengeService);
    }

    private function passThrough(): RequestHandlerInterface
    {
        return new class () implements RequestHandlerInterface {
            public function handle(ServerRequestInterface $request): ResponseInterface
            {
                return new Response('php://temp', 418);
            }
        };
    }

    #[Test]
    public function otherPathsArePassedOn(): void
    {
        $response = $this->subject->process(new ServerRequest('https://example.org/de/kontakt/', 'GET'), $this->passThrough());

        self::assertSame(418, $response->getStatusCode());
    }

    #[Test]
    public function aFreshTokenForTheRequestedFormIsIssued(): void
    {
        $request = (new ServerRequest('https://example.org/_form/challenge/', 'GET'))
            ->withQueryParams(['form' => 'newsletter-1501', 'method' => 'rot13reverse']);

        $before = time();
        $response = $this->subject->process($request, $this->passThrough());

        self::assertSame(200, $response->getStatusCode());
        self::assertStringContainsString('no-store', $response->getHeaderLine('Cache-Control'));
        $challenge = json_decode((string)$response->getBody(), true)['challenge'];
        $token = $this->challengeService->deobfuscate($challenge, 'rot13reverse');
        self::assertGreaterThanOrEqual($before, $this->challengeService->verifyToken($token, 'newsletter-1501'));
        self::assertNull($this->challengeService->verifyToken($token, 'contact-12'));
    }

    #[Test]
    public function twoFetchesGetTwoDifferentTokens(): void
    {
        $request = (new ServerRequest('https://example.org/_form/challenge/', 'GET'))
            ->withQueryParams(['form' => 'newsletter-1501']);

        self::assertNotSame(
            (string)$this->subject->process($request, $this->passThrough())->getBody(),
            (string)$this->subject->process($request, $this->passThrough())->getBody()
        );
    }

    #[Test]
    public function theEndpointAlsoAnswersBelowASiteBasePath(): void
    {
        $request = (new ServerRequest('https://example.org/site-a/_form/challenge/', 'GET'))
            ->withQueryParams(['form' => 'contact-12']);

        self::assertSame(200, $this->subject->process($request, $this->passThrough())->getStatusCode());
    }

    #[Test]
    public function anInvalidIdentifierIsRefused(): void
    {
        foreach ([[], ['form' => ''], ['form' => '<script>'], ['form' => str_repeat('a', 256)], ['form' => ['x']]] as $query) {
            $request = (new ServerRequest('https://example.org/_form/challenge/', 'GET'))->withQueryParams($query);

            self::assertSame(400, $this->subject->process($request, $this->passThrough())->getStatusCode());
        }
    }

    #[Test]
    public function onlyGetIsAnswered(): void
    {
        $request = (new ServerRequest('https://example.org/_form/challenge/', 'POST'))
            ->withQueryParams(['form' => 'contact-12']);

        self::assertSame(405, $this->subject->process($request, $this->passThrough())->getStatusCode());
    }
}
