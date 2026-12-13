@props(['material' => null])
<span {{ $attributes->class('fj-liquid fj-liquid-badge')->merge(['data-fjord-material' => $material]) }}>{{ $slot }}</span>
