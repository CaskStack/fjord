@props(['material' => null])
<input type="range" {{ $attributes->except('type')->class('fj-liquid')->merge(['data-fjord-material' => $material]) }}>
