@props(['value' => null, 'material' => null])
<textarea {{ $attributes->class('fj-liquid')->merge(['data-fjord-material' => $material]) }}>{{ $value ?? $slot }}</textarea>
