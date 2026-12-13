@props(['material' => null])
<input type="checkbox" role="switch" {{ $attributes->except(['type', 'role'])->class('fj-liquid')->merge(['data-fjord-material' => $material]) }}>
