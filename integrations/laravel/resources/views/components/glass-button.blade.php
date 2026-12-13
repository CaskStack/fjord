@props(['material' => null])
<button {{ $attributes->class('fj-liquid')->merge(['data-fjord-material' => $material, 'type' => 'button']) }}>
    {{ $slot }}
</button>
