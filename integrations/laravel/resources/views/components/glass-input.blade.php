@props(['material' => null])
<input {{ $attributes->class('fj-liquid')->merge(['data-fjord-material' => $material, 'type' => 'text']) }}>
