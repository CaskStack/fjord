export type FjordDom = {
  /** Immediately process new markup. A MutationObserver also handles dynamic updates. */
  refresh(): void
  /** Release one mount. The final release restores the original attributes. */
  destroy(): void
}
export declare function mountFjord(root?: Document | HTMLElement | ShadowRoot): FjordDom
