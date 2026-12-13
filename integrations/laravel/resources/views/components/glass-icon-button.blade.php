@props(['label' => null])
<button {{ $attributes->class('fj-liquid fj-liquid-icon')->merge(['type' => 'button', 'aria-label' => $label]) }}>
    {{ $slot }}
</button>
