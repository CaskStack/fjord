@props(['id', 'title', 'closeLabel' => 'Close'])
<dialog id="{{ $id }}" aria-labelledby="{{ $id }}-title" {{ $attributes->except(['aria-labelledby'])->class('fj-liquid fj-glass-dialog') }}>
    <div class="fj-glass-heading">
        <h2 id="{{ $id }}-title">{{ $title }}</h2>
        <button type="button" class="fj-liquid fj-liquid-icon" commandfor="{{ $id }}" command="close" aria-label="{{ $closeLabel }}">×</button>
    </div>
    {{ $slot }}
</dialog>
