@props(['variant' => 'primary'])
<button {{ $attributes->class('fj-button')->merge(['type' => 'button', 'data-variant' => $variant]) }}>
    {{ $slot }}
</button>
