@props(['label' => 'Actions', 'material' => null])
<details data-fj-disclosure {{ $attributes->class('fj-glass-dropdown')->merge(['data-fjord-material' => $material]) }}>
    <summary class="fj-liquid">{{ $label }}</summary>
    <div class="fj-liquid fj-glass-menu">{{ $slot }}</div>
</details>
