/**
 * AUTHOR:Tony Coder
 * DATE:2026/8/21
 * INTRODUCE:Pure helpers for BaseTabLayout currentIndex sync and indicator width.
 *
 * HarmonyOS Tabs uses `index` only as the constructor's initial value. Parent
 * @Prop currentIndex updates must call TabsController.changeIndex to move the
 * selected tab. These helpers are host-testable without a Harmony device.
 */

/**
 * Whether a currentIndex update should call TabsController.changeIndex.
 * Same-index updates (user swipe/click echoing back through onChange) must not
 * fire, or the controller is driven in a loop.
 */
export function shouldChangeTabIndex(oldIndex: number, newIndex: number): boolean {
  return oldIndex !== newIndex
}

/**
 * Width of the scroll-mode indicator Column in BaseTabLayout.tabLayoutScroll.
 *
 * Expression (comment-backed contract):
 *   (Number(tabDividerWidth) < Number(tabItemWidth)) ?
 *     tabItemWidth :
 *     tabDividerWidth == undefined ? tabIndicatorWidth :
 *       tabDividerWidth
 *
 * A defined tabDividerWidth that is not smaller than tabItemWidth must be used.
 * The previous compile-visible bug used tabIndicatorWidth in both ternary arms,
 * so a set tabDividerWidth was ignored (issues #6/#10 related).
 */
export function resolveIndicatorColumnWidth(
  tabDividerWidth?: Length,
  tabItemWidth?: Length,
  tabIndicatorWidth: number = 0
): Length {
  if (Number(tabDividerWidth) < Number(tabItemWidth)) {
    return tabItemWidth as Length
  }
  if (tabDividerWidth == undefined) {
    return tabIndicatorWidth
  }
  return tabDividerWidth
}
