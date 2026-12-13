@props(['label' => null, 'material' => null])
<button {{ $attributes->class('fj-liquid fj-liquid-icon')->merge(['data-fjord-material' => $material, 'type' => 'button', 'aria-label' => $label]) }}>
    {{ $slot }}
</button>
