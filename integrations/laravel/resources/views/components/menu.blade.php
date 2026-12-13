@props(['id', 'label' => 'Actions'])
<div {{ $attributes->except(['data-fj-menu', 'data-fj-disclosure'])->class('fj-glass-dropdown') }}>
    <button type="button" class="fj-liquid" data-fj-menu="{{ $id }}" hidden>{{ $label }}<span class="fj-glass-chevron" aria-hidden="true"></span></button>
    <div id="{{ $id }}" class="fj-liquid fj-glass-menu">{{ $slot }}</div>
</div>
