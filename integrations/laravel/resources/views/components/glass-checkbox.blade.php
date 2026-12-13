@props(['material' => null])
<input type="checkbox" {{ $attributes->except(['type', 'role'])->class('fj-liquid')->merge(['data-fjord-material' => $material]) }}>
