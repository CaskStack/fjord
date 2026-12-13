@props(['label' => 'Actions'])
<details data-fj-disclosure {{ $attributes->class('fj-glass-dropdown') }}>
    <summary class="fj-liquid">{{ $label }}</summary>
    <div class="fj-liquid fj-glass-menu">{{ $slot }}</div>
</details>
