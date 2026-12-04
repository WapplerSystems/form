<?php

declare(strict_types=1);

/*
 * This file is part of the WapplerSystems/form fork of typo3/cms-form.
 *
 * It is free software; you can redistribute it and/or modify it under
 * the terms of the GNU General Public License, either version 2
 * of the License, or any later version.
 */

namespace TYPO3\CMS\Form\Middleware;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\MiddlewareInterface;
use Psr\Http\Server\RequestHandlerInterface;
use TYPO3\CMS\Core\Http\JsonResponse;
use TYPO3\CMS\Form\Security\FormChallengeService;

/**
 * Hands out a fresh challenge token per page view, so the token never has to
 * live in the page cache.
 *
 * Path: /_form/challenge/?form=<form identifier>&method=<obfuscation method>
 *
 * Response: {"challenge": "<obfuscated token>"}
 *
 * The form markup stays fully cacheable: InjectFormChallenge writes only this
 * endpoint's path and the form identifier into the island, and challenge.js
 * fetches the token when the page is shown. A token served from the page cache
 * was shared by every visitor for the cache lifetime and could be replayed
 * without limit; one fetched here is single use (FormChallengeService::
 * consumeToken()) and its issue time is the moment the visitor opened the page.
 *
 * Nothing is looked up for the identifier: the token is merely bound to it, and
 * a token for an identifier that does not exist verifies for no form. The
 * response must never be cached — not by the browser, not by a proxy, not by a
 * static file cache.
 */
final class ChallengeEndpoint implements MiddlewareInterface
{
    public const PATH = '/_form/challenge/';

    /**
     * Form identifiers are the YAML identifier plus `-<content uid>`; anything
     * outside this set is not a form this fork renders.
     */
    private const IDENTIFIER_PATTERN = '/^[A-Za-z0-9_.:-]{1,255}$/';

    public function __construct(
        private readonly FormChallengeService $challengeService,
    ) {}

    public function process(ServerRequestInterface $request, RequestHandlerInterface $handler): ResponseInterface
    {
        // Suffix match like PasswordPolicyEndpoint: the path is built below the
        // site's base path, which may carry a prefix.
        if (!str_ends_with($request->getUri()->getPath(), self::PATH)) {
            return $handler->handle($request);
        }

        $headers = [
            'Cache-Control' => 'no-store, no-cache, must-revalidate, private',
            'Pragma' => 'no-cache',
            'X-Robots-Tag' => 'noindex, nofollow',
        ];

        if ($request->getMethod() !== 'GET') {
            return new JsonResponse(['error' => 'method not allowed'], 405, $headers + ['Allow' => 'GET']);
        }

        $query = $request->getQueryParams();
        $formIdentifier = is_string($query['form'] ?? null) ? $query['form'] : '';
        if (preg_match(self::IDENTIFIER_PATTERN, $formIdentifier) !== 1) {
            return new JsonResponse(['error' => 'invalid form identifier'], 400, $headers);
        }
        $method = $this->challengeService->normalizeMethod(is_string($query['method'] ?? null) ? $query['method'] : '');

        $token = $this->challengeService->createToken($formIdentifier);

        return new JsonResponse(
            ['challenge' => $this->challengeService->obfuscate($token, $method)],
            200,
            $headers
        );
    }
}
