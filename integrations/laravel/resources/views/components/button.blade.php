@props(['variant' => 'primary', 'material' => null])
<button {{ $attributes->class('fj-button')->merge(['data-fjord-material' => $material, 'type' => 'button', 'data-variant' => $variant]) }}>
    {{ $slot }}
</button>
