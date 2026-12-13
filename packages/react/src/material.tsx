import { useEffect, useRef, useImperativeHandle } from 'react';
import { observeHighlights } from '../../glass/dist/highlights.js';
import type { ComponentPropsWithRef, CSSProperties } from 'react';

export type FjordMaterial = 'crystal' | 'glass' | 'frosted' | 'elevated' | 'solid';
export type FjordBackground = 'aurora' | 'glacier' | 'midnight' | 'arctic' | 'fjord' | 'sunset' | 'brand';
export type MaterialProps = { material?: FjordMaterial };

export type FjordProviderProps = ComponentPropsWithRef<'div'> & MaterialProps & {
  theme?: 'light' | 'dark';
  background?: FjordBackground;
  brandColor?: string;
};

/** A CSS scope shared by native markup and React components, including during SSR. */
export function FjordProvider({
  material, theme, background, brandColor, style, ref, ...props
}: FjordProviderProps) {
  const node = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => node.current!, []);
  useEffect(() => {
    const root = node.current;
    if (root) return observeHighlights(root).destroy;
  }, []);
  const scopedStyle: (CSSProperties & { '--fj-brand'?: string }) | undefined =
    brandColor === undefined ? style : { ...style, '--fj-brand': brandColor };
  return <div ref={node} data-fjord-material={material} data-fjord-mode={theme}
    data-fjord-background={background} {...props} style={scopedStyle} />;
}
