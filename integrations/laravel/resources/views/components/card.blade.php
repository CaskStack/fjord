@props(['glass' => false])
<div {{ $attributes->class(['fj-card', 'fj-glass' => $glass]) }}>
    {{ $slot }}
</div>
