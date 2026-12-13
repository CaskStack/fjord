@props(['material' => null])
<select {{ $attributes->class('fj-liquid')->merge(['data-fjord-material' => $material]) }}>
    {{ $slot }}
</select>
