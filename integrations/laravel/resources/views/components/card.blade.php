@props(['glass' => false, 'material' => null])
<div {{ $attributes->class(['fj-card', 'fj-glass' => $glass])->merge(['data-fjord-material' => $material]) }}>
    {{ $slot }}
</div>
