@props(['label' => 'Navigation', 'material' => null])
<nav {{ $attributes->class('fj-liquid fj-glass-dock')->merge(['data-fjord-material' => $material, 'aria-label' => $label]) }}>
    {{ $slot }}
</nav>
