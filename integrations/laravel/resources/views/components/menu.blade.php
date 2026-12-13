@props(['id', 'label' => 'Actions', 'material' => null])
<div {{ $attributes->except(['data-fj-menu', 'data-fj-disclosure'])->class('fj-glass-dropdown')->merge(['data-fjord-material' => $material]) }}>
    <button type="button" class="fj-liquid" data-fj-menu="{{ $id }}" hidden>{{ $label }}<span class="fj-glass-chevron" aria-hidden="true"></span></button>
    <div id="{{ $id }}" class="fj-liquid fj-glass-menu">{{ $slot }}</div>
</div>
