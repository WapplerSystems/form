<?php

declare(strict_types=1);

use TYPO3\CMS\Core\Utility\ExtensionManagementUtility;
use TYPO3\CMS\Extbase\Utility\ExtensionUtility;
use TYPO3\CMS\Form\Controller\FormFrontendController;
use TYPO3\CMS\Form\Evaluation\EmailOrFormElementIdentifier;
use TYPO3\CMS\Form\Hooks\FormDefinitionDataHandlerHook;
use TYPO3\CMS\Form\Hooks\ImportExportHook;
use TYPO3\CMS\Form\Mvc\Property\PropertyMappingConfiguration;

defined('TYPO3') or die();

if (ExtensionManagementUtility::isLoaded('impexp')) {
    $GLOBALS['TYPO3_CONF_VARS']['SC_OPTIONS']['ext/impexp/class.tx_impexp.php']['before_addSysFileRecord'][1530637161]
        = ImportExportHook::class . '->beforeAddSysFileRecordOnImport';
}

// Register RTE presets for form extension
// form-label: Simple formatting for labels (bold, italic, link)
if (empty($GLOBALS['TYPO3_CONF_VARS']['RTE']['Presets']['form-label'])) {
    $GLOBALS['TYPO3_CONF_VARS']['RTE']['Presets']['form-label'] = 'EXT:form/Configuration/RTE/FormLabel.yaml';
}
// form-content: Extended formatting for content fields (includes lists)
if (empty($GLOBALS['TYPO3_CONF_VARS']['RTE']['Presets']['form-content'])) {
    $GLOBALS['TYPO3_CONF_VARS']['RTE']['Presets']['form-content'] = 'EXT:form/Configuration/RTE/FormContent.yaml';
}

// Deny direct DataHandler write access to form_definition: only DatabaseStorageAdapter may persist form definitions
$GLOBALS['TYPO3_CONF_VARS']['SC_OPTIONS']['t3lib/class.t3lib_tcemain.php']['processDatamapClass']['form'] = FormDefinitionDataHandlerHook::class;
$GLOBALS['TYPO3_CONF_VARS']['SC_OPTIONS']['t3lib/class.t3lib_tcemain.php']['processCmdmapClass']['form'] = FormDefinitionDataHandlerHook::class;

// Fork: the RedirectFinisher appends form_conversion=<tag> (ConversionTagResolver).
// Only conversion.js reads it; without this exclusion a target page with
// enforced cHash validation would answer 404.
if (!in_array('form_conversion', $GLOBALS['TYPO3_CONF_VARS']['FE']['cacheHash']['excludedParameters'] ?? [], true)) {
    $GLOBALS['TYPO3_CONF_VARS']['FE']['cacheHash']['excludedParameters'][] = 'form_conversion';
}

// FE file upload processing
$GLOBALS['TYPO3_CONF_VARS']['SC_OPTIONS']['ext/form']['afterFormStateInitialized'][1613296803] = PropertyMappingConfiguration::class;

// Add validation call for input which contains email or form element identifier
$GLOBALS['TYPO3_CONF_VARS']['SC_OPTIONS']['tce']['formevals'][EmailOrFormElementIdentifier::class] = '';

// Fork: remembers consumed spam-shield challenge tokens, so each token is
// accepted once (FormChallengeService::consumeToken()). File backend on purpose:
// it needs no schema update on deploy. Entries expire with the token (at most a
// day); the scheduler's caching-framework garbage collection removes the files.
$GLOBALS['TYPO3_CONF_VARS']['SYS']['caching']['cacheConfigurations']['form_challenge'] ??= [
    'frontend' => \TYPO3\CMS\Core\Cache\Frontend\VariableFrontend::class,
    'backend' => \TYPO3\CMS\Core\Cache\Backend\FileBackend::class,
    'options' => ['defaultLifetime' => 86400],
    'groups' => ['system'],
];

// Register FE plugin
ExtensionUtility::configurePlugin('Form', 'Formframework', [FormFrontendController::class => ['render', 'perform']], [FormFrontendController::class => ['perform']]);

// WapplerSystems fork: ship the fork's own German labels as an override so they
// win even when a downloaded "form" language pack (var/labels/de/form/...) is
// present — the pack would otherwise win and the fork's added/changed labels
// would fall back to English. Same pattern for all label files the fork extends.
$GLOBALS['TYPO3_CONF_VARS']['LANG']['resourceOverrides']['de']['EXT:form/Resources/Private/Language/Database.xlf'][]
    = 'EXT:form/Resources/Private/Language/de.Database.xlf';
$GLOBALS['TYPO3_CONF_VARS']['LANG']['resourceOverrides']['de']['EXT:form/Resources/Private/Language/locallang.xlf'][]
    = 'EXT:form/Resources/Private/Language/de.locallang.xlf';
$GLOBALS['TYPO3_CONF_VARS']['LANG']['resourceOverrides']['de']['EXT:form/Resources/Private/Language/locallang_module.xlf'][]
    = 'EXT:form/Resources/Private/Language/de.locallang_module.xlf';
$GLOBALS['TYPO3_CONF_VARS']['LANG']['resourceOverrides']['de']['EXT:form/Resources/Private/Language/locallang_formManager_javascript.xlf'][]
    = 'EXT:form/Resources/Private/Language/de.locallang_formManager_javascript.xlf';
$GLOBALS['TYPO3_CONF_VARS']['LANG']['resourceOverrides']['de']['EXT:form/Resources/Private/Language/locallang_formEditor_failSafeErrorHandling_javascript.xlf'][]
    = 'EXT:form/Resources/Private/Language/de.locallang_formEditor_failSafeErrorHandling_javascript.xlf';
// The v14 per-module label files had no override registered at all, so German
// module titles could not be overridden even where a de.* file existed.
$GLOBALS['TYPO3_CONF_VARS']['LANG']['resourceOverrides']['de']['EXT:form/Resources/Private/Language/Modules/form_log.xlf'][]
    = 'EXT:form/Resources/Private/Language/Modules/de.form_log.xlf';
