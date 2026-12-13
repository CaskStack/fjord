@props(['caption', 'material' => null])
<div {{ $attributes->class('fj-table-scroll fj-pane')->merge([
    'data-fjord-material' => $material,
    'role' => 'region',
    'tabindex' => '0',
    'aria-label' => $caption,
]) }}>
    <table class="fj-table">
        <caption>{{ $caption }}</caption>
        {{ $slot }}
    </table>
</div>
