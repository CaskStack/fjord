@props(['material' => null])
<div {{ $attributes->class('fj-liquid fj-liquid-group')->merge(['data-fjord-material' => $material, 'role' => 'group']) }}>
    {{ $slot }}
</div>
