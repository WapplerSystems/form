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
<<<<<<< HEAD
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
/* eslint-disable @typescript-eslint/member-ordering */
// Member ordering disabled: override methods are grouped by functionality for better readability
import { customElement } from 'lit/decorators.js';
import { Tree } from '@typo3/backend/tree/tree.js';
import { TreeNodePositionEnum } from '@typo3/backend/tree/tree-node.js';
import { DataTransferTypes } from '@typo3/backend/enum/data-transfer-types.js';
import Severity from '@typo3/backend/severity.js';
import { FORM_EDITOR_TREE_EVENTS } from './form-editor-tree-events.js';
import labels from '~labels/form.form_editor_javascript';
const ROOT_DEPTH = 0;
const TOP_LEVEL_DEPTH = 1;
/**
 * FormEditor Tree Component
 *
 * Custom tree implementation for the TYPO3 Form Editor that handles
 * form element hierarchy with drag & drop support and FormEditor-specific
 * validation rules.
 */
let FormEditorTree = class FormEditorTree extends Tree {
    /**
     * Constructor - Initialize tree settings
     */
    constructor() {
        super();
        this.nodeMetadata = new Map();
        this.validationErrors = new Set();
        this.childValidationErrors = new Set();
        this.settings.showIcons = true;
        this.settings.defaultProperties = {
            hasChildren: false,
            nameSourceField: 'label',
            type: 'form_element',
            prefix: '',
            suffix: '',
            locked: false,
            loaded: true,
            overlayIcon: '',
            selectable: true,
            expanded: false,
            checked: false,
        };
        this.settings.dataUrl = '';
        this.settings.filterUrl = '';
        this.allowNodeEdit = false;
        this.allowNodeDrag = true;
        this.allowNodeSorting = true;
    }
    /**
     * Set tree nodes from FormEditor data structure
     *
     * @param nodes - Array of FormEditorTreeNode objects
     */
    setNodes(nodes) {
        this.syncExpandedStates();
        this.nodeMetadata.clear();
        // Convert FormEditor nodes to basic TreeNodeInterface format
        const basicNodes = this.convertToTreeNodes(nodes);
        // Let the base Tree class enhance nodes with internal __ properties
        // Cast is safe because enhanceNodes() adds all missing properties
        this.nodes = this.enhanceNodes(basicNodes);
        // Re-apply validation state from persistent sets onto the new nodes
        this.applyValidationState();
        this.requestUpdate();
    }
    /**
     * Set the currently selected node
     *
     * @param identifierPath - Full identifier path of the node to select
     */
    setSelectedNode(identifierPath) {
        const node = this.nodes.find(n => n.identifier === identifierPath);
        if (node) {
            this.selectNode(node, false);
        }
    }
    /**
     * Set validation error state for a node
     *
     * Adds a statusInformation entry with error severity to highlight the node.
     *
     * @param identifierPath - Full identifier path of the node
     * @param hasError - Whether the node has a direct validation error
     */
    setNodeValidationError(identifierPath, hasError = true) {
        if (hasError) {
            this.validationErrors.add(identifierPath);
        }
        else {
            this.validationErrors.delete(identifierPath);
        }
        this.applyValidationState();
        this.requestUpdate();
    }
    /**
     * Set child-has-error state for a node
     *
     * @param identifierPath - Full identifier path of the node
     * @param childHasError - Whether a child node has a validation error
     */
    setNodeChildHasError(identifierPath, childHasError = true) {
        if (childHasError) {
            this.childValidationErrors.add(identifierPath);
        }
        else {
            this.childValidationErrors.delete(identifierPath);
        }
        this.applyValidationState();
        this.requestUpdate();
    }
    /**
     * Clear all validation error states
     *
     * Typically called before re-validating the form.
     */
    clearAllValidationErrors() {
        this.validationErrors.clear();
        this.childValidationErrors.clear();
        this.applyValidationState();
        this.requestUpdate();
    }
    /**
     * Apply persistent validation state onto the current nodes' statusInformation.
     * Called after setNodes() rebuilds nodes and after any validation state change.
     */
    applyValidationState() {
        for (const node of this.nodes) {
            node.statusInformation = [];
            node.overlayIcon = node.overlayIcon === 'overlay-missing' ? '' : node.overlayIcon;
            if (this.validationErrors.has(node.identifier)) {
                node.overlayIcon = 'overlay-missing';
                node.statusInformation.push({
                    label: labels.get('formEditor.validation.hasError') || 'Has validation errors',
                    icon: 'actions-exclamation-circle',
                    overlayIcon: '',
                    severity: Severity.error,
                    priority: 2,
                });
            }
            else if (this.childValidationErrors.has(node.identifier)) {
                node.statusInformation.push({
                    label: labels.get('formEditor.validation.childHasError') || 'Contains elements with validation errors',
                    icon: 'actions-dot',
                    overlayIcon: '',
                    severity: Severity.warning,
                    priority: 1,
                });
            }
        }
    }
    /**
     * Search/filter tree nodes
     *
     * @param term - Search term to filter nodes by
     */
    search(term) {
        this.filter(term);
    }
    /**
     * Override filter to implement client-side filtering for FormEditor
     *
     * @param searchTerm - Optional search term to filter by
     */
    filter(searchTerm) {
        if (typeof searchTerm === 'string') {
            this.searchTerm = searchTerm;
        }
        if (this.searchTerm) {
            const term = this.searchTerm.toLowerCase();
            this.nodes.forEach(node => {
                const matches = this.nodeMatchesSearchTerm(node, term);
                if (matches) {
                    node.__hidden = false;
                    this.showParentNodes(node);
                }
                else {
                    node.__hidden = true;
                }
            });
        }
        else {
            // Clear filter - show all nodes
            this.nodes.forEach(node => {
                node.__hidden = false;
            });
        }
        this.requestUpdate();
    }
    /**
     * Check if a node matches the search term
     *
     * @param node - Tree node to check
     * @param term - Normalized (lowercase) search term
     * @returns True if node matches the search term
     */
    nodeMatchesSearchTerm(node, term) {
        return node.name.toLowerCase().includes(term)
            || node.identifier.toLowerCase().includes(term)
            || (node.note && node.note.toLowerCase().includes(term));
    }
    async loadData() {
        this.loading = false;
    }
    async fetchData() {
        return [];
    }
    async loadChildren(node) {
        node.loaded = true;
    }
    hideChildren(node) {
        node.__expanded = false;
        this.saveNodeStatus(node);
        this.dispatchEvent(new CustomEvent('typo3:tree:expand-toggle', { detail: { node } }));
        this.requestUpdate();
    }
    async showChildren(node) {
        node.__expanded = true;
        await this.loadChildren(node);
        this.saveNodeStatus(node);
        this.dispatchEvent(new CustomEvent('typo3:tree:expand-toggle', { detail: { node } }));
        this.requestUpdate();
    }
    selectNode(node, propagate = true) {
        // Call parent implementation to handle selection (sets node.checked, adds .node-selected class)
        super.selectNode(node, propagate);
        // Trigger re-render so the .node-selected class is applied immediately
        this.requestUpdate();
        // Then dispatch our custom event for form editor integration
        this.dispatchEvent(new CustomEvent('typo3:form-editor-tree:node-clicked', {
            detail: { identifierPath: node.identifier },
            bubbles: true,
            composed: true
        }));
    }
    /**
     * Move a node to a new position in the tree
     *
     * Handles the physical movement of nodes in the tree array and updates
     * all related metadata (parent, depth, hasChildren). Dispatches appropriate
     * events based on whether the parent changed or just the position within
     * the same parent.
     *
     * @param node - The node to move
     * @param target - The target node (reference point for the move)
     * @param position - Position relative to target (BEFORE, AFTER, or INSIDE)
     */
    async moveNode(node, target, position) {
        // Store original identifiers and parent before move
        const movedIdentifier = node.identifier;
        const targetIdentifier = target.identifier;
        const oldParentIdentifier = node.parentIdentifier;
        const oldParentNode = this.getParentNode(node);
        // Determine new parent after move
        let newParentIdentifier;
        let newParentNode;
        if (position === TreeNodePositionEnum.INSIDE) {
            newParentIdentifier = targetIdentifier;
            newParentNode = target;
        }
        else {
            // For before/after, parent is the same as target's parent
            newParentIdentifier = target.parentIdentifier;
            newParentNode = this.getParentNode(target);
        }
        // Calculate previous/next identifiers BEFORE the move (while nodes are still in old positions)
        const allNodesBeforeMove = Array.from(this.nodes);
        const targetIndex = allNodesBeforeMove.indexOf(target);
        let previousIdentifierPath = '';
        let nextIdentifierPath = '';
        if (position === TreeNodePositionEnum.BEFORE) {
            if (targetIndex > 0) {
                previousIdentifierPath = allNodesBeforeMove[targetIndex - 1].identifier;
            }
            nextIdentifierPath = targetIdentifier;
        }
        else if (position === TreeNodePositionEnum.AFTER) {
            previousIdentifierPath = targetIdentifier;
            if (targetIndex < allNodesBeforeMove.length - 1) {
                nextIdentifierPath = allNodesBeforeMove[targetIndex + 1].identifier;
            }
        }
        // Check if parent changed
        const parentChanged = oldParentIdentifier !== newParentIdentifier;
        // IMPORTANT: Physically move the node in the nodes array
        // Remove from old position
        const oldIndex = this.nodes.indexOf(node);
        if (oldIndex > -1) {
            this.nodeMap.splice(oldIndex, 1);
        }
        // Update node's parent and depth
        node.parentIdentifier = newParentIdentifier;
        if (newParentNode) {
            node.depth = newParentNode.depth + 1;
        }
        else {
            node.depth = 0;
        }
        // Update old parent's hasChildren if it has no more children
        if (oldParentNode) {
            const oldParentChildren = this.getNodeChildren(oldParentNode);
            if (oldParentChildren.length === 0) {
                oldParentNode.hasChildren = false;
                oldParentNode.__expanded = false;
            }
        }
        // Update new parent's hasChildren
        if (newParentNode) {
            if (!newParentNode.hasChildren) {
                newParentNode.hasChildren = true;
                newParentNode.__expanded = true;
            }
            // Expand parent if not already expanded
            if (!newParentNode.__expanded) {
                await this.showChildren(newParentNode);
            }
        }
        // Insert at new position
        let insertIndex = this.nodes.indexOf(target);
        if (position === TreeNodePositionEnum.INSIDE) {
            // Insert as first child
            insertIndex++;
        }
        else if (position === TreeNodePositionEnum.AFTER) {
            insertIndex++;
        }
        // BEFORE position uses the target index directly
        this.nodeMap.splice(insertIndex, 0, node);
        // Trigger re-render
        this.requestUpdate();
        // Dispatch appropriate event
        if (parentChanged) {
            // Parent changed - use dnd-change event
            // Include position information so the element can be placed correctly
            this.dispatchEvent(new CustomEvent('typo3:form-editor-tree:dnd-change', {
                detail: {
                    itemIdentifierPath: movedIdentifier,
                    parentIdentifierPath: newParentIdentifier,
                    position: position,
                    previousIdentifierPath: previousIdentifierPath,
                    nextIdentifierPath: nextIdentifierPath
                },
                bubbles: true,
                composed: true
            }));
        }
        else {
            // Same parent, just reordering - use dnd-update event
            this.dispatchEvent(new CustomEvent('typo3:form-editor-tree:dnd-update', {
                detail: {
                    movedIdentifierPath: movedIdentifier,
                    previousIdentifierPath,
                    nextIdentifierPath
                },
                bubbles: true,
                composed: true
            }));
        }
    }
    /**
     * First update lifecycle - call parent implementation
     */
    async firstUpdated() {
        // Base class handles localStorage state restoration via getNodeStatus()
        await super.firstUpdated();
    }
    /**
     * Override handleNodeDrop to ensure drag tooltip is properly cleaned up
     *
     * The base class handleNodeDrop is called after the drag operation completes.
     * We need to ensure the drag tooltip is hidden and drag state is cleaned up.
     *
     * The drag tooltip listens to the native 'dragend' event to hide itself.
     * Since our DnD happens via custom events, we need to manually trigger this.
     */
    handleNodeDrop(event) {
        // Call parent implementation first
        const result = super.handleNodeDrop(event);
        // Ensure drag tooltip is hidden after drop
        // This is needed because the async event dispatching might interfere with cleanup
        this.cleanDrag();
        // Force tooltip update to hide it
        if (result) {
            // Reset drag mode and position
            this.nodeDragMode = null;
            this.nodeDragPosition = null;
            this.refreshDragToolTip();
            // Manually trigger dragend event to hide the drag tooltip immediately
            // The tooltip component listens to 'dragend' to set active=false
            // Without this, the tooltip would remain visible until the next drag operation
            window.dispatchEvent(new DragEvent('dragend', {
                bubbles: true,
                cancelable: false
            }));
        }
        return result;
    }
    handleNodeDoubleClick(event, node) {
        event.preventDefault();
        event.stopPropagation();
        this.dispatchFormEditorEvent(FORM_EDITOR_TREE_EVENTS.NODE_EDIT, {
            identifierPath: node.identifier,
            currentLabel: node.name
        });
    }
    handleNodeDelete(node) {
        this.dispatchFormEditorEvent(FORM_EDITOR_TREE_EVENTS.NODE_DELETE, {
            identifierPath: node.identifier
        });
    }
    handleNodeMove() {
        // Don't dispatch event here - it's handled in moveNode override
        // This is called after the physical move, when identifierPaths are already changed
    }
    handleNodeDragStart(event, node) {
        // Don't allow dragging the root node (depth 0)
        if (node.depth === 0) {
            event.preventDefault();
            return;
        }
        // Call parent implementation
        super.handleNodeDragStart(event, node);
    }
    createDataTransferItemsFromNode(node) {
        return [
            {
                type: DataTransferTypes.treenode,
                data: this.getNodeTreeIdentifier(node),
            },
        ];
    }
    handleNodeDragOver(event) {
        // First, let parent set up the basic drag over state (including nodeDragPosition)
        const handled = super.handleNodeDragOver(event);
        if (!handled) {
            return false;
        }
        // Now validate with FormEditor-specific rules
        const targetNode = this.getNodeFromDragEvent(event);
        if (!targetNode || !this.draggingNode) {
            return false;
        }
        // Check if drop is allowed according to FormEditor rules
        if (!this.isDropAllowedForFormEditor(this.draggingNode, targetNode, this.nodeDragPosition)) {
            // Not allowed - reset drag state completely
            this.nodeDragMode = null;
            this.nodeDragPosition = null;
            this.refreshDragToolTip();
            // Clean up visual indicators
            this.cleanDrag();
            return false;
        }
        return true;
    }
    /**
     * Check if dropping a node is allowed according to FormEditor rules
     *
     * @param draggingNode - The node being dragged
     * @param targetNode - The target node where the drop would occur
     * @param position - The drop position relative to target
     * @returns True if the drop is allowed
     */
    isDropAllowedForFormEditor(draggingNode, targetNode, position) {
        // Can't drop on itself
        if (draggingNode === targetNode) {
            return false;
        }
        // Can't drop root node
        if (draggingNode.depth === ROOT_DEPTH) {
            return false;
        }
        // Get metadata for dragging element
        const draggingFormElement = this.getFormElementByNode(draggingNode);
        // Rule: Top-level elements (Pages) can't be dragged inside other elements
        if (draggingFormElement?.isTopLevel && position === TreeNodePositionEnum.INSIDE) {
            return false;
        }
        // Determine the target depth after drop
        const targetDepth = this.getTargetDepthAfterDrop(targetNode, position);
        // Rule: Top-level elements (Pages) must always be at depth 1
        if (draggingFormElement?.isTopLevel && targetDepth !== TOP_LEVEL_DEPTH) {
            return false;
        }
        // Rule: On depth 1 (directly under form/root), only Pages/SummaryPages allowed
        if (targetDepth === TOP_LEVEL_DEPTH) {
            const formElement = this.getFormElementByNode(draggingNode);
            if (formElement && !formElement.isTopLevel) {
                return false;
            }
        }
        // Rule: Can only drop inside composite elements
        if (position === TreeNodePositionEnum.INSIDE) {
            const targetFormElement = this.getFormElementByNode(targetNode);
            if (targetFormElement && !targetFormElement.isComposite) {
                return false;
            }
            // Rule: Can't drop top-level elements (Pages) inside other top-level elements (Pages)
            if (targetFormElement?.isTopLevel && draggingFormElement?.isTopLevel) {
                return false;
            }
        }
        // Can't drop a parent into its own child
        return !this.isNodeDescendantOf(targetNode, draggingNode);
    }
    /**
     * Helper: Calculate target depth after a drop operation
     *
     * @param targetNode - Node where drop would occur
     * @param position - Position relative to target (before, after, inside)
     * @returns Depth level after the drop
     */
    getTargetDepthAfterDrop(targetNode, position) {
        if (position === TreeNodePositionEnum.INSIDE) {
            return targetNode.depth + 1;
        }
        return targetNode.depth;
    }
    /**
     * Get FormElement metadata for a tree node
     *
     * @param node - Tree node to get metadata for
     * @returns FormEditor node metadata or null if not found
     */
    getFormElementByNode(node) {
        const metadata = this.nodeMetadata.get(node.identifier);
        if (!metadata) {
            return null;
        }
        return {
            identifier: node.identifier,
            identifierPath: node.identifier,
            label: node.name,
            type: node.recordType,
            iconIdentifier: node.icon,
            isComposite: metadata.isComposite,
            isTopLevel: metadata.isTopLevel,
            enabled: !node.overlayIcon?.includes('hidden'),
        };
    }
    /**
     * Check if a node is a descendant of another node
     *
     * @param node - Node to check
     * @param potentialAncestor - Potential ancestor node
     * @returns True if node is a descendant of potentialAncestor
     */
    isNodeDescendantOf(node, potentialAncestor) {
        return node.__treeParents.includes(potentialAncestor.__treeIdentifier);
    }
    /**
     * Helper to dispatch FormEditor-specific CustomEvents
     *
     * Event details are type-defined in form-editor-tree-events.ts
     *
     * @param eventName - Name of the event to dispatch
     * @param detail - Event detail payload
     */
    dispatchFormEditorEvent(eventName, detail) {
        this.dispatchEvent(new CustomEvent(eventName, {
            detail,
            bubbles: true,
            composed: true
        }));
    }
    /**
     * Sync expanded states to localStorage before rebuilding tree
     *
     * This ensures that when enhanceNodes() is called, it can read the correct
     * expanded state from localStorage via getNodeStatus().
     */
    syncExpandedStates() {
        if (this.nodes && this.nodes.length > 0) {
            this.nodes.forEach(node => {
                // Save the current expanded state to localStorage
                // This way, enhanceNodes() will restore it via getNodeStatus()
                this.saveNodeStatus(node);
            });
        }
    }
    /**
     * Make all parent nodes visible for a given node
     *
     * @param node - Node whose parents should be shown
     */
    showParentNodes(node) {
        if (node.__treeParents && node.__treeParents.length > 0) {
            node.__treeParents.forEach(parentTreeId => {
                const parentNode = this.getNodeByTreeIdentifier(parentTreeId);
                if (parentNode) {
                    parentNode.__hidden = false;
                    parentNode.__expanded = true;
                }
            });
        }
    }
    /**
     * Convert FormEditor tree nodes to internal TreeNodeInterface format
     *
     * Recursively converts the FormEditor's node structure to the basic format
     * expected by the base Tree component. The base Tree's enhanceNodes() method
     * will add internal properties like __treeIdentifier, __treeParents, __expanded, etc.
     *
     * @param nodes - FormEditor nodes to convert
     * @param parentIdentifier - Identifier of the parent node (empty for root)
     * @param depth - Current depth in the tree (0 for root)
     * @returns Flat array of partial TreeNodeInterface objects (will be enhanced by enhanceNodes())
     */
    convertToTreeNodes(nodes, parentIdentifier = '', depth = 0) {
        const result = [];
        nodes.forEach((node) => {
            // Store FormEditor-specific metadata (needed for drag & drop validation)
            this.nodeMetadata.set(node.identifierPath, {
                isComposite: node.isComposite,
                isTopLevel: node.isTopLevel,
            });
            // Create basic tree node with only essential properties
            // The base Tree class will add internal properties (__treeIdentifier, etc.) via enhanceNodes()
            const treeNode = {
                type: 'form_element',
                identifier: node.identifierPath,
                parentIdentifier: parentIdentifier,
                recordType: node.type,
                name: node.label,
                note: node.type ? node.type : '',
                prefix: '',
                suffix: '',
                tooltip: `identifier=${node.identifier}`,
                depth: depth,
                hasChildren: node.isComposite && !!node.children && node.children.length > 0,
                loaded: true,
                editable: false,
                deletable: false,
                icon: node.iconIdentifier,
                overlayIcon: node.enabled === false ? 'overlay-hidden' : '',
                statusInformation: [],
                labels: [],
                nameSourceField: 'label',
                locked: false,
                selectable: true,
            };
            result.push(treeNode);
            // Recursively convert children
            if (node.children && node.children.length > 0) {
                const childNodes = this.convertToTreeNodes(node.children, node.identifierPath, depth + 1);
                result.push(...childNodes);
            }
        });
        return result;
    }
};
FormEditorTree = __decorate([
    customElement('typo3-backend-navigation-component-formeditor-tree')
], FormEditorTree);
export { FormEditorTree };
=======
import{customElement as T}from"lit/decorators.js";import{Tree as _}from"@typo3/backend/tree/tree.js";import{TreeNodePositionEnum as d}from"@typo3/backend/tree/tree-node.js";import{DataTransferTypes as b}from"@typo3/backend/enum/data-transfer-types.js";import g from"@typo3/backend/severity.js";import{FORM_EDITOR_TREE_EVENTS as y}from"@typo3/form/backend/form-editor-tree-events.js";import N from"~labels/form.form_editor_javascript";var P=function(f,e,t,r){var s=arguments.length,i=s<3?e:r===null?r=Object.getOwnPropertyDescriptor(e,t):r,a;if(typeof Reflect=="object"&&typeof Reflect.decorate=="function")i=Reflect.decorate(f,e,t,r);else for(var n=f.length-1;n>=0;n--)(a=f[n])&&(i=(s<3?a(i):s>3?a(e,t,i):a(e,t))||i);return s>3&&i&&Object.defineProperty(e,t,i),i};const w=0,D=1;let u=class extends _{constructor(){super(),this.nodeMetadata=new Map,this.validationErrors=new Set,this.childValidationErrors=new Set,this.settings.showIcons=!0,this.settings.defaultProperties={hasChildren:!1,nameSourceField:"label",type:"form_element",prefix:"",suffix:"",locked:!1,loaded:!0,overlayIcon:"",selectable:!0,expanded:!1,checked:!1},this.settings.dataUrl="",this.settings.filterUrl="",this.allowNodeEdit=!1,this.allowNodeDrag=!0,this.allowNodeSorting=!0}setNodes(e){this.syncExpandedStates(),this.nodeMetadata.clear();const t=this.convertToTreeNodes(e);this.nodes=this.enhanceNodes(t),this.applyValidationState(),this.requestUpdate()}setSelectedNode(e){const t=this.nodes.find(r=>r.identifier===e);t&&this.selectNode(t,!1)}setNodeValidationError(e,t=!0){t?this.validationErrors.add(e):this.validationErrors.delete(e),this.applyValidationState(),this.requestUpdate()}setNodeChildHasError(e,t=!0){t?this.childValidationErrors.add(e):this.childValidationErrors.delete(e),this.applyValidationState(),this.requestUpdate()}clearAllValidationErrors(){this.validationErrors.clear(),this.childValidationErrors.clear(),this.applyValidationState(),this.requestUpdate()}applyValidationState(){for(const e of this.nodes)e.statusInformation=[],e.overlayIcon=e.overlayIcon==="overlay-missing"?"":e.overlayIcon,this.validationErrors.has(e.identifier)?(e.overlayIcon="overlay-missing",e.statusInformation.push({label:N.get("formEditor.validation.hasError")||"Has validation errors",icon:"actions-exclamation-circle",overlayIcon:"",severity:g.error,priority:2})):this.childValidationErrors.has(e.identifier)&&e.statusInformation.push({label:N.get("formEditor.validation.childHasError")||"Contains elements with validation errors",icon:"actions-dot",overlayIcon:"",severity:g.warning,priority:1})}search(e){this.filter(e)}filter(e){if(typeof e=="string"&&(this.searchTerm=e),this.searchTerm){const t=this.searchTerm.toLowerCase();this.nodes.forEach(r=>{this.nodeMatchesSearchTerm(r,t)?(r.__hidden=!1,this.showParentNodes(r)):r.__hidden=!0})}else this.nodes.forEach(t=>{t.__hidden=!1});this.requestUpdate()}nodeMatchesSearchTerm(e,t){return e.name.toLowerCase().includes(t)||e.identifier.toLowerCase().includes(t)||e.note!==void 0&&e.note.toLowerCase().includes(t)}async loadData(){this.loading=!1}async fetchData(){return[]}async loadChildren(e){e.loaded=!0}hideChildren(e){e.__expanded=!1,this.saveNodeStatus(e),this.dispatchEvent(new CustomEvent("typo3:tree:expand-toggle",{detail:{node:e}})),this.requestUpdate()}async showChildren(e){e.__expanded=!0,await this.loadChildren(e),this.saveNodeStatus(e),this.dispatchEvent(new CustomEvent("typo3:tree:expand-toggle",{detail:{node:e}})),this.requestUpdate()}selectNode(e,t=!0){super.selectNode(e,t),this.requestUpdate(),this.dispatchEvent(new CustomEvent("typo3:form-editor-tree:node-clicked",{detail:{identifierPath:e.identifier},bubbles:!0,composed:!0}))}async moveNode(e,t,r){const s=e.identifier,i=t.identifier,a=e.parentIdentifier,n=this.getParentNode(e);let h,o;r===d.INSIDE?(h=i,o=t):(h=t.parentIdentifier,o=this.getParentNode(t));const m=Array.from(this.nodes),E=m.indexOf(t);let c="",p="";r===d.BEFORE?(E>0&&(c=m[E-1].identifier),p=i):r===d.AFTER&&(c=i);const I=a!==h,v=this.nodes.indexOf(e);v>-1&&this.nodeMap.splice(v,1),e.parentIdentifier=h,o?e.depth=o.depth+1:e.depth=0,n&&this.getNodeChildren(n).length===0&&(n.hasChildren=!1,n.__expanded=!1),o&&(o.hasChildren||(o.hasChildren=!0,o.__expanded=!0),o.__expanded||await this.showChildren(o));let l=this.nodes.indexOf(t);if(r===d.INSIDE)l++;else if(r===d.AFTER)for(l++;l<this.nodes.length&&this.nodes[l].depth>t.depth;)l++;this.nodeMap.splice(l,0,e),this.requestUpdate(),I?this.dispatchEvent(new CustomEvent("typo3:form-editor-tree:dnd-change",{detail:{itemIdentifierPath:s,parentIdentifierPath:h,position:r,previousIdentifierPath:c,nextIdentifierPath:p},bubbles:!0,composed:!0})):this.dispatchEvent(new CustomEvent("typo3:form-editor-tree:dnd-update",{detail:{movedIdentifierPath:s,previousIdentifierPath:c,nextIdentifierPath:p},bubbles:!0,composed:!0}))}async firstUpdated(){await super.firstUpdated()}handleNodeDrop(e){const t=super.handleNodeDrop(e);return this.cleanDrag(),t&&(this.nodeDragMode=null,this.nodeDragPosition=null,this.refreshDragToolTip(),window.dispatchEvent(new DragEvent("dragend",{bubbles:!0,cancelable:!1}))),t}handleNodeDoubleClick(e,t){e.preventDefault(),e.stopPropagation(),this.dispatchFormEditorEvent(y.NODE_EDIT,{identifierPath:t.identifier,currentLabel:t.name})}handleNodeDelete(e){this.dispatchFormEditorEvent(y.NODE_DELETE,{identifierPath:e.identifier})}handleNodeMove(){}handleNodeDragStart(e,t){if(t.depth===0){e.preventDefault();return}super.handleNodeDragStart(e,t)}createDataTransferItemsFromNode(e){return[{type:b.treenode,data:this.getNodeTreeIdentifier(e)}]}handleNodeDragOver(e){if(!super.handleNodeDragOver(e))return!1;const r=this.nodeDragTarget??this.getNodeFromDragEvent(e);return!r||!this.draggingNode?!1:this.isDropAllowedForFormEditor(this.draggingNode,r,this.nodeDragPosition)?!0:(this.nodeDragMode=null,this.nodeDragPosition=null,this.nodeDragTarget=null,this.refreshDragToolTip(),this.cleanDrag(),!1)}isDropAllowedForFormEditor(e,t,r){if(e===t||e.depth===w)return!1;const s=this.getFormElementByNode(e);if(s?.isTopLevel&&r===d.INSIDE)return!1;const i=this.getTargetDepthAfterDrop(t,r);if(s?.isTopLevel&&i!==D)return!1;if(i===D){const a=this.getFormElementByNode(e);if(a&&!a.isTopLevel)return!1}if(r===d.INSIDE){const a=this.getFormElementByNode(t);if(a&&!a.isComposite||a?.isTopLevel&&s?.isTopLevel)return!1}return!this.isNodeDescendantOf(t,e)}getTargetDepthAfterDrop(e,t){return t===d.INSIDE?e.depth+1:e.depth}getFormElementByNode(e){const t=this.nodeMetadata.get(e.identifier);return t?{identifier:e.identifier,identifierPath:e.identifier,label:e.name,type:e.recordType,iconIdentifier:e.icon,isComposite:t.isComposite,isTopLevel:t.isTopLevel,enabled:!e.overlayIcon?.includes("hidden")}:null}isNodeDescendantOf(e,t){return e.__treeParents.includes(t.__treeIdentifier)}dispatchFormEditorEvent(e,t){this.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0}))}syncExpandedStates(){this.nodes&&this.nodes.length>0&&this.nodes.forEach(e=>{this.saveNodeStatus(e)})}showParentNodes(e){e.__treeParents&&e.__treeParents.length>0&&e.__treeParents.forEach(t=>{const r=this.getNodeByTreeIdentifier(t);r&&(r.__hidden=!1,r.__expanded=!0)})}convertToTreeNodes(e,t="",r=0){const s=[];return e.forEach(i=>{this.nodeMetadata.set(i.identifierPath,{isComposite:i.isComposite,isTopLevel:i.isTopLevel});const a={type:"form_element",identifier:i.identifierPath,parentIdentifier:t,recordType:i.type,name:i.label,note:i.type?i.type:"",prefix:"",suffix:"",tooltip:`identifier=${i.identifier}`,depth:r,hasChildren:i.isComposite&&!!i.children&&i.children.length>0,loaded:!0,editable:!1,deletable:!1,icon:i.iconIdentifier,overlayIcon:i.enabled===!1?"overlay-hidden":"",statusInformation:[],labels:[],nameSourceField:"label",locked:!1,selectable:!0};if(s.push(a),i.children&&i.children.length>0){const n=this.convertToTreeNodes(i.children,i.identifierPath,r+1);s.push(...n)}}),s}};u=P([T("typo3-backend-navigation-component-formeditor-tree")],u);export{u as FormEditorTree};
>>>>>>> 56903069 ([BUGFIX] Allow dropping tree nodes after ancestors)
