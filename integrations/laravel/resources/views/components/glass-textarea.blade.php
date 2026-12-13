@props(['value' => null])
<textarea {{ $attributes->class('fj-liquid') }}>{{ $value ?? $slot }}</textarea>
