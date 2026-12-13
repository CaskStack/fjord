@props(['material' => null, 'theme' => null, 'background' => null, 'brandColor' => null])
@php
    if (is_string($brandColor) && preg_match('/^#[a-f0-9]{6}$/iD', $brandColor)) {
        $attributes = $attributes->style("--fj-brand: $brandColor");
    }
@endphp
<div {{ $attributes->merge([
    'data-fjord-material' => $material,
    'data-fjord-mode' => $theme,
    'data-fjord-background' => $background,
]) }}>
    {{ $slot }}
</div>
