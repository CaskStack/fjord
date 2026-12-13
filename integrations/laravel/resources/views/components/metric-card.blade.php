@props(['label', 'value', 'material' => null])
<dl {{ $attributes->class('fj-card fj-metric')->merge(['data-fjord-material' => $material]) }}>
    <dt>{{ $label }}</dt>
    <dd>{{ $value }}</dd>
    @if ($slot->isNotEmpty())
        <dd class="fj-metric-comparison">{{ $slot }}</dd>
    @endif
</dl>
