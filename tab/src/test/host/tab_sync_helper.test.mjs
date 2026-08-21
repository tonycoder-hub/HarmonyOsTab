/**
 * Host-runnable tests for TabSyncHelper (no Harmony device).
 *
 * Run: node tab/src/test/host/tab_sync_helper.test.mjs
 *
 * Mirrors tab/src/main/ets/TabSyncHelper.ets. Source assertions keep the
 * ArkTS helper and BaseTabLayout wiring from drifting.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../../..')
const helperSrc = readFileSync(join(root, 'tab/src/main/ets/TabSyncHelper.ets'), 'utf8')
const layoutSrc = readFileSync(join(root, 'tab/src/main/ets/BaseTabLayout.ets'), 'utf8')

/**
 * Whether a currentIndex update should call TabsController.changeIndex.
 * Same-index updates (user swipe/click echoing back through onChange) must not fire.
 */
function shouldChangeTabIndex(oldIndex, newIndex) {
  return oldIndex !== newIndex
}

/**
 * Comment-backed divider-width expression (BaseTabLayout.tabLayoutScroll):
 *   (Number(tabDividerWidth) < Number(tabItemWidth)) ?
 *     tabItemWidth :
 *     tabDividerWidth == undefined ? tabIndicatorWidth :
 *       tabDividerWidth
 *
 * A defined tabDividerWidth that is not smaller than tabItemWidth must be used.
 */
function resolveIndicatorColumnWidth(tabDividerWidth, tabItemWidth, tabIndicatorWidth = 0) {
  if (Number(tabDividerWidth) < Number(tabItemWidth)) {
    return tabItemWidth
  }
  if (tabDividerWidth == undefined) {
    return tabIndicatorWidth
  }
  return tabDividerWidth
}

function buggyResolveIndicatorColumnWidth(tabDividerWidth, tabItemWidth, tabIndicatorWidth) {
  return (Number(tabDividerWidth) < Number(tabItemWidth))
    ? tabItemWidth
    : tabDividerWidth == undefined ? tabIndicatorWidth : tabIndicatorWidth
}

// --- shouldChangeTabIndex: (oldIndex, newIndex) -> whether changeIndex should fire ---

assert.equal(shouldChangeTabIndex(0, 1), true, 'parent 0 -> 1 must call changeIndex')
assert.equal(shouldChangeTabIndex(2, 0), true, 'parent 2 -> 0 must call changeIndex')
assert.equal(shouldChangeTabIndex(1, 1), false, 'same index must not re-enter changeIndex')
assert.equal(shouldChangeTabIndex(0, 0), false, 'initial echo must not fire')

// --- resolveIndicatorColumnWidth: defined divider width is not ignored ---

assert.equal(resolveIndicatorColumnWidth(undefined, 100, 30), 30,
  'undefined divider width falls back to measured indicator width')
assert.equal(resolveIndicatorColumnWidth(20, 100, 30), 100,
  'divider narrower than item uses item width as the column')
assert.equal(resolveIndicatorColumnWidth(80, 50, 30), 80,
  'defined divider width >= item width must be used')
assert.equal(resolveIndicatorColumnWidth(100, 100, 30), 100,
  'defined divider width equal to item width must be used')
assert.notEqual(
  resolveIndicatorColumnWidth(80, 50, 30),
  buggyResolveIndicatorColumnWidth(80, 50, 30),
  'fixed expression must differ from the both-arms-tabIndicatorWidth bug'
)

// --- source: helper is the contract used by BaseTabLayout ---

assert.match(helperSrc, /export function shouldChangeTabIndex\(oldIndex: number, newIndex: number\)/)
assert.match(helperSrc, /return oldIndex !== newIndex/)
assert.match(helperSrc, /tabDividerWidth == undefined \? tabIndicatorWidth :/)
assert.match(helperSrc, /return tabDividerWidth/)
assert.doesNotMatch(
  helperSrc,
  /tabDividerWidth == undefined \? tabIndicatorWidth :\s*\n\s*tabIndicatorWidth/,
  'helper must not ignore a defined tabDividerWidth'
)

assert.match(layoutSrc, /@Prop @Watch\('onCurrentIndexUpdated'\) currentIndex/)
assert.match(layoutSrc, /shouldChangeTabIndex\(this\.lastSyncedIndex, this\.currentIndex\)/)
assert.match(layoutSrc, /this\.tabsController\.changeIndex\(this\.currentIndex\)/)
assert.match(layoutSrc, /resolveIndicatorColumnWidth\(/)
assert.doesNotMatch(
  layoutSrc,
  /tabDividerWidth == undefined \? _this\.tabIndicatorWidth :\s*\n\s*_this\.tabIndicatorWidth/,
  'BaseTabLayout must not keep the both-arms-tabIndicatorWidth ternary'
)

console.log('tab_sync_helper.test.mjs: all assertions passed')
